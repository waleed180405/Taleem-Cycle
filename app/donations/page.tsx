"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Item = {
  id: string; title: string; category: string; condition: string;
  image_url: string | null; pickup_location: string | null;
};

export default function Donations() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [cat, setCat] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      setLoading(true);
      let q = supabase.from("resources").select("*").eq("type", "donation").eq("status", "available")
        .order("created_at", { ascending: false });
      if (cat !== "All") q = q.eq("category", cat);
      const { data } = await q;
      setItems(data ?? []);
      setLoading(false);
    }
    load();
  }, [cat, router]);

  return (
    <div className="space-y-4 p-5">
      <h1 className="text-2xl font-extrabold">Donation Centre</h1>

      <div className="rounded-2xl bg-primary p-5 text-white">
        <p className="text-xl font-bold">Pass it on.<br />Power a possibility.</p>
        <p className="mt-1 text-sm">Every resource can change a semester.</p>
      </div>

      <div className="flex gap-2">
        {["All", "Books", "Notes", "Equipment"].map((c) => (
          <button key={c} onClick={() => setCat(c)}
            className={`rounded-full px-4 py-2 text-sm font-medium ${cat === c ? "bg-primary text-white" : "bg-soft text-primary"}`}>
            {c}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <h3 className="font-bold">Available to request</h3>
        {!loading && <span className="text-sm text-muted">{items.length} resources</span>}
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-soft" />)}</div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-soft p-6 text-center">
          <p className="font-semibold text-primary">No donations available yet</p>
          <p className="text-sm text-muted">Be the first to pass something on.</p>
        </div>
      ) : (
        items.map((r) => (
          <div key={r.id} className="flex items-center gap-3 rounded-2xl border border-soft bg-white p-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-soft text-2xl">
              {r.image_url ? <img src={r.image_url} alt={r.title} className="h-full w-full rounded-xl object-cover" /> : "📘"}
            </div>
            <div className="flex-1">
              <p className="font-semibold">{r.title}</p>
              <p className="text-xs text-muted">{r.category} · {r.condition}</p>
              <p className="font-bold text-primary">Free</p>
            </div>
            <Link href={"/donations/request/" + r.id} className="text-sm font-semibold text-primary">Request →</Link>
          </div>
        ))
      )}

      <Link href="/sell" className="block rounded-2xl border border-soft bg-white p-4 text-center font-semibold text-primary">
        Donate a resource →
      </Link>
    </div>
  );
}