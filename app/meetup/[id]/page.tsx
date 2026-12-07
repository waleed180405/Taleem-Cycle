"use client";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import "leaflet/dist/leaflet.css";
import { supabase } from "@/lib/supabase";

// Approximate campus coordinates [lat, lon]
const UNIS: Record<string, [number, number]> = {
  "NUST, Islamabad": [33.6425, 72.993],
  "FAST-NUCES, Peshawar": [33.983, 71.437],
  "UET Peshawar": [34.0029, 71.4856],
  "University of Peshawar": [34.0057, 71.4888],
};

type Spot = { id: number; name: string; lat: number; lon: number; kind: string; dA: number; dB: number };
type Leg = { km: number; min: number; coords: [number, number][] };

function km(a: [number, number], b: [number, number]) {
  const R = 6371, rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]), dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function route(from: [number, number], to: [number, number]): Promise<Leg | null> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`;
    const r = await fetch(url);
    const j = await r.json();
    const rt = j.routes?.[0];
    if (!rt) return null;
    return {
      km: rt.distance / 1000,
      min: rt.duration / 60,
      coords: rt.geometry.coordinates.map((c: [number, number]) => [c[1], c[0]] as [number, number]),
    };
  } catch {
    return null;
  }
}

export default function Meetup() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const mapEl = useRef<HTMLDivElement>(null);

  const [me, setMe] = useState("");
  const [otherId, setOtherId] = useState("");
  const [title, setTitle] = useState("");
  const [names, setNames] = useState({ a: "", b: "" });
  const [A, setA] = useState<[number, number] | null>(null);
  const [B, setB] = useState<[number, number] | null>(null);
  const [spots, setSpots] = useState<Spot[]>([]);
  const [sel, setSel] = useState<Spot | null>(null);
  const [legs, setLegs] = useState<{ a: Leg | null; b: Leg | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);

  // 1) load users, universities and nearby spots
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      setMe(u.user.id);
      const { data: r } = await supabase.from("resources").select("title, seller_id").eq("id", id).single();
      if (!r) { setErr("Resource not found."); setLoading(false); return; }
      setTitle(r.title);
      const withParam = new URLSearchParams(window.location.search).get("with");
      const other = withParam || r.seller_id;
      setOtherId(other);

      const { data: pm } = await supabase.from("profiles").select("university").eq("id", u.user.id).single();
      const { data: po } = await supabase.from("profiles").select("university").eq("id", other).single();
      const ua = pm?.university ?? "", ub = po?.university ?? "";
      const ca = UNIS[ua], cb = UNIS[ub];
      if (cancelled) return;
      if (!ca || !cb) { setErr("A university location is missing from the profiles."); setLoading(false); return; }
      setNames({ a: ua, b: ub });
      setA(ca); setB(cb);

      const mid: [number, number] = [(ca[0] + cb[0]) / 2, (ca[1] + cb[1]) / 2];
      const query = `[out:json][timeout:20];(node["amenity"~"cafe|library|restaurant|fast_food"]["name"](around:6000,${mid[0]},${mid[1]});node["shop"="mall"]["name"](around:6000,${mid[0]},${mid[1]}););out 25;`;
      try {
        const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(query) });
        const j = await res.json();
        const list: Spot[] = (j.elements ?? []).map((e: any) => {
          const p: [number, number] = [e.lat, e.lon];
          return {
            id: e.id, name: e.tags.name, lat: e.lat, lon: e.lon,
            kind: e.tags.amenity ?? e.tags.shop ?? "place",
            dA: km(ca, p), dB: km(cb, p),
          };
        });
        // fairest first: smallest difference in distance between the two students
        list.sort((x, y) => Math.abs(x.dA - x.dB) - Math.abs(y.dA - y.dB));
        if (!cancelled) setSpots(list.slice(0, 6));
      } catch {
        if (!cancelled) setErr("Could not load nearby places. Check your internet and try again.");
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, [id, router]);

  // 2) when a spot is chosen, fetch routes from both campuses
  useEffect(() => {
    if (!sel || !A || !B) { setLegs(null); return; }
    let cancelled = false;
    Promise.all([route(A, [sel.lat, sel.lon]), route(B, [sel.lat, sel.lon])]).then(([a, b]) => {
      if (!cancelled) setLegs({ a, b });
    });
    return () => { cancelled = true; };
  }, [sel, A, B]);

  // 3) draw the map
  useEffect(() => {
    if (!A || !B || !mapEl.current) return;
    let map: any;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !mapEl.current) return;
      map = L.map(mapEl.current);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors", maxZoom: 19,
      }).addTo(map);
      const dot = (p: [number, number], color: string, label: string, r = 9) =>
        L.circleMarker(p, { radius: r, color: "#fff", weight: 2, fillColor: color, fillOpacity: 1 }).addTo(map).bindTooltip(label);
      dot(A, "#145a45", "You: " + names.a);
      dot(B, "#c2410c", "Other student: " + names.b);
      const pts: [number, number][] = [A, B];
      spots.forEach((s) => { dot([s.lat, s.lon], "#6b7772", s.name, 6); pts.push([s.lat, s.lon]); });
      if (sel) {
        dot([sel.lat, sel.lon], "#f2c265", "Meetup: " + sel.name, 11);
        if (legs?.a) L.polyline(legs.a.coords, { color: "#145a45", weight: 4 }).addTo(map);
        if (legs?.b) L.polyline(legs.b.coords, { color: "#c2410c", weight: 4 }).addTo(map);
      }
      map.fitBounds(L.latLngBounds(pts), { padding: [30, 30] });
    })();
    return () => { cancelled = true; if (map) map.remove(); };
  }, [A, B, spots, sel, legs, names]);

  async function sendToChat() {
    if (!sel || !otherId) return;
    setSending(true);
    const link = `https://www.openstreetmap.org/?mlat=${sel.lat}&mlon=${sel.lon}#map=17/${sel.lat}/${sel.lon}`;
    const { error } = await supabase.from("messages").insert({
      resource_id: id, sender_id: me, receiver_id: otherId,
      body: `📍 Suggested meetup: ${sel.name}. ${link}`,
    });
    setSending(false);
    if (error) return setErr(error.message);
    router.push(`/chat/${id}?with=${otherId}`);
  }

  const mins = (l: Leg | null) => (l ? `${Math.round(l.min)} min · ${l.km.toFixed(1)} km` : "—");
  const same = names.a && names.a === names.b;

  return (
    <div className="space-y-3 p-5">
      <button onClick={() => router.back()} className="font-bold">← Meetup planner</button>
      <p className="text-sm text-muted">
        {title && <>For: <b>{title}</b>. </>}
        {names.a && (same ? `Both students are at ${names.a}.` : `${names.a} ↔ ${names.b}. We suggest public places near the midpoint.`)}
      </p>

      {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}

      <div ref={mapEl} className="relative z-0 h-72 w-full overflow-hidden rounded-2xl border border-soft bg-soft" />
      <p className="text-xs text-muted">🟢 You · 🟠 Other student · ⚪ Suggested places · 🟡 Chosen spot</p>

      {loading ? (
        <div className="h-24 animate-pulse rounded-2xl bg-soft" />
      ) : spots.length === 0 && !err ? (
        <div className="rounded-2xl bg-soft p-4 text-center text-sm text-muted">
          No public places found near the midpoint. Agree on a spot in the chat instead.
        </div>
      ) : (
        <>
          <p className="font-bold">Fairest public places</p>
          {spots.map((s) => (
            <button key={s.id} onClick={() => setSel(s)}
              className={`w-full rounded-2xl border p-3 text-left ${sel?.id === s.id ? "border-primary bg-soft" : "border-soft bg-white"}`}>
              <span className="block font-semibold">{s.name}</span>
              <span className="block text-xs capitalize text-muted">
                {s.kind.replace("_", " ")} · you {s.dA.toFixed(1)} km · them {s.dB.toFixed(1)} km (straight line)
              </span>
            </button>
          ))}
        </>
      )}

      {sel && (
        <div className="space-y-2 rounded-2xl bg-soft p-4">
          <p className="font-bold text-primary">📍 {sel.name}</p>
          <p className="text-sm">You: {mins(legs?.a ?? null)}</p>
          <p className="text-sm">Other student: {mins(legs?.b ?? null)}</p>
          <button onClick={sendToChat} disabled={sending}
            className="w-full rounded-2xl bg-primary p-3 font-semibold text-white disabled:opacity-60">
            {sending ? "Sending..." : "Send this spot in chat →"}
          </button>
        </div>
      )}
      <p className="text-center text-xs text-muted">Always meet in a public place. Map data © OpenStreetMap.</p>
    </div>
  );
}