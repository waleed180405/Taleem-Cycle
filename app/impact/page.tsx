"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type R = { price: number; type: string; created_at: string };

export default function Impact() {
  const router = useRouter();
  const [recirc, setRecirc] = useState(0);
  const [donated, setDonated] = useState(0);
  const [exchanges, setExchanges] = useState(0);
  const [savings, setSavings] = useState(0);
  const [months, setMonths] = useState<{ label: string; n: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      const uid = u.user.id;

      const { data: buys } = await supabase
        .from("reservations").select("created_at, resources(price, type)")
        .eq("buyer_id", uid).eq("status", "completed");
      const { data: sells } = await supabase
        .from("resources").select("price, type, created_at")
        .eq("seller_id", uid).eq("status", "completed");
      const { count: ex } = await supabase
        .from("exchange_offers").select("*", { count: "exact", head: true })
        .eq("proposer_id", uid).eq("status", "accepted");

      const all: R[] = [
        ...((buys ?? []) as any[]).map((b) => ({ price: b.resources?.price ?? 0, type: b.resources?.type ?? "sale", created_at: b.created_at })),
        ...((sells ?? []) as R[]),
      ];

      setRecirc(all.length);
      setDonated(all.filter((a) => a.type === "donation").length);
      setExchanges(ex ?? 0);
      // estimated savings: assume new price is about double the used price
      setSavings(all.reduce((s, a) => s + a.price, 0));

      const now = new Date();
      const buckets = Array.from({ length: 6 }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
        return { key: d.getFullYear() + "-" + d.getMonth(), label: d.toLocaleString("en", { month: "short" }), n: 0 };
      });
      all.forEach((a) => {
        const d = new Date(a.created_at);
        const b = buckets.find((x) => x.key === d.getFullYear() + "-" + d.getMonth());
        if (b) b.n++;
      });
      setMonths(buckets.map((b) => ({ label: b.label, n: b.n })));
      setLoading(false);
    }
    load();
  }, [router]);

  if (loading) return <div className="p-5"><div className="h-60 animate-pulse rounded-2xl bg-soft" /></div>;

  const co2 = (recirc * 1.3).toFixed(1);
  const max = Math.max(1, ...months.map((m) => m.n));
  const card = "rounded-2xl border border-soft bg-white p-4";

  return (
    <div className="space-y-4 p-5">
      <button onClick={() => router.back()} className="font-bold">← Impact Dashboard</button>

      <div className="rounded-2xl bg-primary p-5 text-white">
        <p className="text-xs font-semibold tracking-widest">SMALLER FOOTPRINTS</p>
        <p className="text-4xl font-extrabold">{co2} kg</p>
        <p className="text-sm">Estimated CO₂ emissions avoided</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className={card}><p className="text-2xl font-extrabold text-primary">{recirc}</p><p className="text-xs text-muted">Resources recirculated</p></div>
        <div className={card}><p className="text-2xl font-extrabold text-primary">{donated}</p><p className="text-xs text-muted">Resources donated</p></div>
        <div className={card}><p className="text-2xl font-extrabold text-primary">{exchanges}</p><p className="text-xs text-muted">Exchanges completed</p></div>
        <div className={card}><p className="text-2xl font-extrabold text-primary">Rs {savings}</p><p className="text-xs text-muted">Estimated savings</p></div>
      </div>

      <div className={card}>
        <div className="flex justify-between"><p className="font-bold">Your impact over time</p><span className="text-xs text-muted">6 months</span></div>
        <div className="mt-4 flex h-32 items-end gap-2">
          {months.map((m) => (
            <div key={m.label} className="flex flex-1 flex-col items-center justify-end">
              <span className="text-xs">{m.n}</span>
              <div className="w-full rounded-md bg-primary" style={{ height: Math.max(6, (m.n / max) * 90) + "px", opacity: m.n ? 1 : 0.25 }} />
              <span className="mt-1 text-xs text-muted">{m.label}</span>
            </div>
          ))}
        </div>
      </div>

      <p className="text-center text-xs text-muted">Environmental estimates are based on resource reuse (about 1.3 kg CO₂ per item).</p>
    </div>
  );
}