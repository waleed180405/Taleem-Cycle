"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Resource = {
  id: string; seller_id: string; title: string; price: number; condition: string;
  category: string; description: string | null; pickup_location: string | null;
  image_url: string | null; status: string;
};
type Seller = { full_name: string | null; university: string | null; rating: number | null };

export default function Details() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [r, setR] = useState<Resource | null>(null);
  const [seller, setSeller] = useState<Seller | null>(null);
  const [me, setMe] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      setMe(u.user.id);
      const { data } = await supabase.from("resources").select("*").eq("id", id).single();
      setR(data);
      if (data) {
        const { data: s } = await supabase.from("profiles").select("full_name, university, rating").eq("id", data.seller_id).single();
        setSeller(s);
        const { data: w } = await supabase.from("wishlist").select("resource_id").eq("user_id", u.user.id).eq("resource_id", id);
        setSaved((w ?? []).length > 0);
      }
      setLoading(false);
    }
    load();
  }, [id, router]);

  async function toggleSave() {
    if (saved) await supabase.from("wishlist").delete().eq("user_id", me).eq("resource_id", id);
    else await supabase.from("wishlist").insert({ user_id: me, resource_id: id });
    setSaved(!saved);
  }

  async function reserve() {
    setErr(""); setBusy(true);
    const { data, error } = await supabase.rpc("reserve_resource", { p_resource: id });
    setBusy(false);
    if (error) return setErr(error.message);
    router.push("/handover/" + data.id);
  }

  async function removeListing() {
    if (!confirm("Delete this listing? This cannot be undone.")) return;
    const { error } = await supabase.from("resources").delete().eq("id", id);
    if (error) return setErr(error.message);
    router.push("/explore");
  }

  if (loading) return <div className="p-5"><div className="h-60 animate-pulse rounded-2xl bg-soft" /></div>;
  if (!r) return <p className="p-5 text-center text-muted">Resource not found.</p>;

  const own = r.seller_id === me;
  const available = r.status === "available";

  return (
    <div className="space-y-4 p-5">
      <div className="flex items-center justify-between">
        <button onClick={() => router.back()} className="font-bold">← Resource Details</button>
        <button onClick={toggleSave} className="text-2xl text-primary">{saved ? "♥" : "♡"}</button>
      </div>

      <div className="flex h-48 items-center justify-center rounded-2xl bg-soft text-6xl">
        {r.image_url ? <img src={r.image_url} alt={r.title} className="h-full w-full rounded-2xl object-cover" /> : "📘"}
      </div>

      <div className="flex gap-2 text-xs">
        <span className="rounded-full bg-soft px-3 py-1 text-primary">{r.category}</span>
        <span className="rounded-full bg-soft px-3 py-1 text-primary">{r.condition}</span>
      </div>

      <h1 className="text-2xl font-extrabold">{r.title}</h1>
      <p className="text-2xl font-bold text-primary">{r.price > 0 ? "Rs " + r.price : "Free"}</p>

      <div className="flex items-center gap-3 rounded-2xl border border-soft bg-white p-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-soft font-bold text-primary">
          {(seller?.full_name ?? "?")[0]}
        </div>
        <div>
          <p className="font-semibold">{seller?.full_name} · <span className="text-primary">Verified student</span></p>
          <p className="text-xs text-muted">{seller?.university} · {seller?.rating ?? 4.9} rating</p>
        </div>
      </div>

      <div>
        <h3 className="font-bold">About this resource</h3>
        <p className="text-sm text-muted">{r.description}</p>
      </div>

      <div className="rounded-xl bg-soft p-3 text-sm">
        <p className="font-semibold text-primary">Meet on campus</p>
        <p className="text-muted">{r.pickup_location}</p>
      </div>

      {!own && (
        <button onClick={() => router.push("/meetup/" + r.id)}
          className="w-full rounded-2xl border border-primary p-3 font-semibold text-primary">
          📍 Find a fair meetup spot
        </button>
      )}

      {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}

      {own ? (
        <div className="space-y-2">
          <p className="rounded-xl bg-soft p-3 text-center text-sm text-muted">This is your own listing.</p>
          <button onClick={removeListing}
            className="w-full rounded-2xl border border-red-200 bg-white p-4 font-semibold text-red-600">
            Delete this listing
          </button>
        </div>
      ) : !available ? (
        <p className="rounded-xl bg-soft p-3 text-center text-sm text-muted">This resource is no longer available.</p>
      ) : (
        <div className="flex gap-3">
          <button onClick={() => router.push("/chat/" + r.id)}
            className="flex-1 rounded-2xl border border-soft bg-white p-4 font-semibold">Message</button>
          <button onClick={reserve} disabled={busy}
            className="flex-1 rounded-2xl bg-primary p-4 font-semibold text-white disabled:opacity-60">
            {busy ? "Reserving..." : "Reserve now →"}
          </button>
        </div>
      )}
    </div>
  );
}