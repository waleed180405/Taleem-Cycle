"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Resource = {
  id: string; title: string; price: number; condition: string;
  category: string; image_url: string | null; pickup_location: string | null;
};

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [uni, setUni] = useState("");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      const { data: p } = await supabase.from("profiles").select("full_name, university").eq("id", u.user.id).single();
      setName((p?.full_name ?? "").split(" ")[0]);
      setUni(p?.university ?? "");
      const { data } = await supabase.from("resources").select("*").eq("status", "available").order("created_at", { ascending: false }).limit(6);
      setItems(data ?? []);
      setLoading(false);
    }
    load();
  }, [router]);

  const chip = "rounded-full bg-soft px-4 py-2 text-sm font-medium text-primary";
  const action = "flex flex-col items-center gap-1 rounded-2xl bg-soft p-4 text-sm font-medium text-primary";

  return (
    <div className="space-y-4 p-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-primary">TaleemCycle</h1>
        <Link href="/notifications" className="text-xl">🔔</Link>
      </div>

      <div>
        <h2 className="text-2xl font-extrabold">Hi, {name || "there"}. Find your next chapter.</h2>
        <p className="text-sm text-muted">{uni}</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); router.push("/explore?q=" + encodeURIComponent(q)); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search books, notes & equipment"
          className="w-full rounded-xl border border-soft bg-white p-3" />
      </form>

      <Link href="/explore" className="block rounded-2xl bg-primary p-5 text-white">
        <p className="text-lg font-bold">Good for your degree.<br />Better for the planet.</p>
        <p className="mt-1 text-sm">Explore student finds →</p>
      </Link>

      <div className="flex gap-2">
        <Link href="/explore?cat=Books" className={chip}>Books</Link>
        <Link href="/explore?cat=Equipment" className={chip}>Equipment</Link>
        <Link href="/explore?cat=Notes" className={chip}>Notes</Link>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Link href="/donations" className={action}><span className="text-xl">🎁</span>Donate</Link>
        <Link href="/exchange" className={action}><span className="text-xl">⇄</span>Exchange</Link>
        <Link href="/matching" className={action}><span className="text-xl">✦</span>Matches</Link>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="font-bold">Picked for your semester</h3>
        <Link href="/explore" className="text-sm font-semibold text-primary">See all</Link>
      </div>

      {loading ? (
        <p className="text-center text-muted">Loading resources...</p>
      ) : items.length === 0 ? (
        <p className="rounded-xl bg-soft p-4 text-center text-muted">No resources yet. Be the first to list one!</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((r) => (
            <Link key={r.id} href={"/resource/" + r.id} className="rounded-2xl border border-soft bg-white p-2">
              <div className="flex h-24 items-center justify-center rounded-xl bg-soft text-3xl">
                {r.image_url ? <img src={r.image_url} alt={r.title} className="h-full w-full rounded-xl object-cover" /> : "📘"}
              </div>
              <p className="mt-2 text-sm font-semibold">{r.title}</p>
              <p className="font-bold text-primary">Rs {r.price}</p>
              <p className="text-xs text-muted">{r.condition}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}