"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Item = {
  id: string; title: string; price: number; status: string; type: string;
  category: string; image_url: string | null;
};

export default function MyListings() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  async function load() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return router.push("/login");
    const { data } = await supabase.from("resources").select("*")
      .eq("seller_id", u.user.id).order("created_at", { ascending: false });
    setItems(data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function setStatus(id: string, status: string) {
    setErr("");
    const { error } = await supabase.from("resources").update({ status }).eq("id", id);
    if (error) return setErr(error.message);
    setItems(items.map((i) => (i.id === id ? { ...i, status } : i)));
  }

  async function remove(id: string) {
    if (!confirm("Delete this listing? This cannot be undone.")) return;
    const { error } = await supabase.from("resources").delete().eq("id", id);
    if (error) return setErr(error.message);
    setItems(items.filter((i) => i.id !== id));
  }

  const badge = (s: string) =>
    s === "available" ? "bg-soft text-primary"
    : s === "reserved" ? "bg-amber-100 text-amber-700"
    : "bg-gray-200 text-gray-600";

  return (
    <div className="space-y-4 p-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">My listings</h1>
        <Link href="/sell" className="text-sm font-semibold text-primary">+ New</Link>
      </div>

      {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}

      {loading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-soft" />)}</div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-soft p-6 text-center">
          <p className="font-semibold text-primary">You have no listings yet</p>
          <Link href="/sell" className="mt-2 inline-block text-sm font-semibold text-primary">Create your first listing →</Link>
        </div>
      ) : (
        items.map((r) => (
          <div key={r.id} className="space-y-2 rounded-2xl border border-soft bg-white p-3">
            <Link href={"/resource/" + r.id} className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-soft text-2xl">
                {r.image_url ? <img src={r.image_url} alt={r.title} className="h-full w-full rounded-xl object-cover" /> : "📘"}
              </div>
              <div className="flex-1">
                <p className="font-semibold">{r.title}</p>
                <p className="text-sm font-bold text-primary">{r.price > 0 ? "Rs " + r.price : "Free"} <span className="text-xs font-normal text-muted">· {r.type}</span></p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${badge(r.status)}`}>{r.status}</span>
            </Link>
            <div className="flex gap-2 text-sm">
              {r.status !== "completed" && (
                <button onClick={() => setStatus(r.id, "completed")}
                  className="flex-1 rounded-xl bg-primary p-2 font-semibold text-white">Mark as sold</button>
              )}
              {r.status === "reserved" && (
                <button onClick={() => setStatus(r.id, "available")}
                  className="flex-1 rounded-xl border border-soft p-2 font-semibold">Relist</button>
              )}
              {r.status === "completed" && (
                <button onClick={() => setStatus(r.id, "available")}
                  className="flex-1 rounded-xl border border-soft p-2 font-semibold">Relist</button>
              )}
              <button onClick={() => remove(r.id)}
                className="rounded-xl border border-red-200 px-4 p-2 font-semibold text-red-600">Delete</button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}