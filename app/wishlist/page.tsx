"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Item = {
  id: string; title: string; price: number; condition: string; category: string;
  image_url: string | null; pickup_location: string | null; status: string;
};

export default function Wishlist() {
  const router = useRouter();
  const [uid, setUid] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [cat, setCat] = useState("All saved");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      setUid(u.user.id);
      const { data } = await supabase
        .from("wishlist")
        .select("resources(id, title, price, condition, category, image_url, pickup_location, status)")
        .eq("user_id", u.user.id);
      const list = ((data ?? []) as any[]).map((d) => d.resources).filter(Boolean) as Item[];
      setItems(list);
      setLoading(false);
    }
    load();
  }, [router]);

  async function remove(id: string) {
    await supabase.from("wishlist").delete().eq("user_id", uid).eq("resource_id", id);
    setItems(items.filter((i) => i.id !== id));
  }

  const shown = items.filter((i) => cat === "All saved" || i.category === cat);

  return (
    <div className="space-y-4 p-5">
      <h1 className="text-2xl font-extrabold">Wishlist</h1>
      <div>
        <h2 className="text-xl font-extrabold">Saved for your next chapter.</h2>
        <p className="text-sm text-muted">{items.length} resources you're keeping an eye on.</p>
      </div>

      <div className="flex gap-2">
        {["All saved", "Books", "Equipment", "Notes"].map((c) => (
          <button key={c} onClick={() => setCat(c)}
            className={`rounded-full px-4 py-2 text-sm font-medium ${cat === c ? "bg-primary text-white" : "bg-soft text-primary"}`}>
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-soft" />)}</div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl bg-soft p-6 text-center">
          <p className="font-semibold text-primary">Nothing saved yet</p>
          <p className="text-sm text-muted">Tap the heart on any resource to save it here.</p>
          <Link href="/explore" className="mt-2 inline-block text-sm font-semibold text-primary">Browse resources →</Link>
        </div>
      ) : (
        shown.map((r) => (
          <div key={r.id} className="flex items-center gap-3 rounded-2xl border border-soft bg-white p-3">
            <Link href={"/resource/" + r.id} className="flex flex-1 items-center gap-3">
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-soft text-2xl">
                {r.image_url ? <img src={r.image_url} alt={r.title} className="h-full w-full rounded-xl object-cover" /> : "📘"}
              </div>
              <div>
                <p className="font-semibold">{r.title}</p>
                <p className="font-bold text-primary">{r.price > 0 ? "Rs " + r.price : "Free"}</p>
                <p className="text-xs text-muted">{r.condition} · {r.pickup_location ?? "Campus"}{r.status !== "available" ? " · No longer available" : ""}</p>
              </div>
            </Link>
            <button onClick={() => remove(r.id)} className="text-2xl text-primary" aria-label="Remove from wishlist">♥</button>
          </div>
        ))
      )}

      <div className="rounded-xl bg-soft p-3 text-sm text-muted">🔔 We'll notify you about price drops and availability.</div>
    </div>
  );
}