"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Row = {
  id: string; kind: "Bought" | "Buying" | "Sold" | "Selling" | "Donated";
  title: string; price: number; status: string; date: string; link: string;
};

export default function Transactions() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      const uid = u.user.id;
      const out: Row[] = [];

      // Purchases (I am the buyer)
      const { data: buys } = await supabase
        .from("reservations")
        .select("id, status, created_at, resources(title, price, type)")
        .eq("buyer_id", uid);
      (buys as any[] ?? []).forEach((b) => {
        const done = b.status === "completed";
        out.push({
          id: b.id,
          kind: b.resources?.type === "donation" ? "Donated" : done ? "Bought" : "Buying",
          title: b.resources?.title ?? "",
          price: b.resources?.price ?? 0,
          status: done ? "Completed" : "Awaiting handover",
          date: b.created_at,
          link: "/handover/" + b.id,
        });
      });

      // Sales (my listings that have been reserved or completed)
      const { data: sells } = await supabase
        .from("resources")
        .select("id, title, price, status, created_at")
        .eq("seller_id", uid)
        .in("status", ["reserved", "completed"]);
      (sells ?? []).forEach((s) => {
        const done = s.status === "completed";
        out.push({
          id: "s" + s.id, kind: done ? "Sold" : "Selling", title: s.title, price: s.price,
          status: done ? "Completed" : "Awaiting handover", date: s.created_at, link: "/resource/" + s.id,
        });
      });

      out.sort((a, b) => (a.date < b.date ? 1 : -1));
      setRows(out);
      setLoading(false);
    }
    load();
  }, [router]);

  const completed = rows.filter((r) => r.status === "Completed").length;
  const active = rows.length - completed;
  const shown = rows.filter((r) =>
    filter === "All" ? true :
    filter === "Bought" ? r.kind === "Bought" || r.kind === "Buying" :
    filter === "Sold" ? r.kind === "Sold" || r.kind === "Selling" :
    r.kind === "Donated"
  );

  return (
    <div className="space-y-4 p-5">
      <h1 className="text-2xl font-extrabold">Transaction History</h1>

      <div className="flex rounded-2xl bg-primary p-5 text-white">
        <div className="flex-1"><p className="text-3xl font-extrabold">{completed}</p><p className="text-sm">Completed</p></div>
        <div className="flex-1"><p className="text-3xl font-extrabold">{active}</p><p className="text-sm">Active</p></div>
      </div>

      <div className="flex gap-2">
        {["All", "Bought", "Sold", "Donated"].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-2 text-sm font-medium ${filter === f ? "bg-primary text-white" : "bg-soft text-primary"}`}>
            {f}
          </button>
        ))}
      </div>

      <p className="text-xs font-semibold tracking-widest text-muted">YOUR RECENT ACTIVITY</p>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-soft" />)}</div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl bg-soft p-6 text-center">
          <p className="font-semibold text-primary">No transactions yet</p>
          <p className="text-sm text-muted">Reserve a resource to get started.</p>
          <Link href="/explore" className="mt-2 inline-block text-sm font-semibold text-primary">Browse resources →</Link>
        </div>
      ) : (
        shown.map((r) => (
          <Link key={r.id} href={r.link} className="flex items-center justify-between rounded-2xl border border-soft bg-white p-3">
            <div>
              <p className="font-semibold">{r.title}</p>
              <p className="text-xs text-muted">{r.kind} · {new Date(r.date).toLocaleDateString()}</p>
              <p className="font-bold text-primary">{r.price > 0 ? "Rs " + r.price : "Free"}</p>
            </div>
            <span className={`text-xs font-semibold ${r.status === "Completed" ? "text-primary" : "text-amber-600"}`}>{r.status}</span>
          </Link>
        ))
      )}
    </div>
  );
}