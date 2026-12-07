"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Item = {
  id: string; seller_id: string; title: string; condition: string;
  description: string | null; image_url: string | null; status: string;
};

export default function Exchange() {
  const router = useRouter();
  const [me, setMe] = useState("");
  const [offers, setOffers] = useState<Item[]>([]);
  const [mine, setMine] = useState<Item[]>([]);
  const [target, setTarget] = useState<Item | null>(null);
  const [mineId, setMineId] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      setMe(u.user.id);
      const { data: o } = await supabase.from("resources").select("*")
        .eq("type", "exchange").eq("status", "available").neq("seller_id", u.user.id)
        .order("created_at", { ascending: false });
      setOffers(o ?? []);
      const { data: m } = await supabase.from("resources").select("*")
        .eq("seller_id", u.user.id).eq("status", "available");
      setMine(m ?? []);
      setLoading(false);
    }
    load();
  }, [router]);

  async function propose() {
    setErr("");
    if (!target) return;
    if (!mineId) return setErr("Please select one of your resources to offer.");
    setBusy(true);
    const { error } = await supabase.from("exchange_offers").insert({
      target_resource_id: target.id, offered_resource_id: mineId, proposer_id: me, message: msg,
    });
    setBusy(false);
    if (error) return setErr(error.message);
    alert("Exchange proposed! Both students confirm before handover.");
    setTarget(null); setMineId(""); setMsg("");
  }

  const input = "w-full rounded-xl border border-soft bg-white p-3";

  if (loading) return <div className="p-5"><div className="h-60 animate-pulse rounded-2xl bg-soft" /></div>;

  if (target) {
    return (
      <div className="space-y-3 p-5">
        <button onClick={() => setTarget(null)} className="font-bold">← Resource Exchange</button>
        <p className="text-sm text-muted">Trade what you have for what you need.</p>

        <div className="rounded-2xl border border-soft bg-white p-3">
          <p className="text-sm font-semibold">Available exchange offer</p>
          <p className="text-lg font-bold">{target.title}</p>
          <p className="text-xs text-muted">{target.condition}</p>
          <div className="mt-2 rounded-xl bg-soft p-2 text-sm text-primary">⇄ {target.description || "Open to offers"}</div>
        </div>

        <p className="font-bold">Select your resource</p>
        {mine.length === 0 ? (
          <p className="rounded-xl bg-soft p-3 text-sm text-muted">You have no available listings. Create one from the Sell tab first.</p>
        ) : (
          mine.map((m) => (
            <button key={m.id} onClick={() => setMineId(m.id)}
              className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left ${mineId === m.id ? "border-primary bg-soft" : "border-soft bg-white"}`}>
              <span><span className="block font-semibold">{m.title}</span><span className="text-xs text-muted">{m.condition} · Your listing</span></span>
              {mineId === m.id && <span className="text-primary">✓</span>}
            </button>
          ))
        )}

        <textarea className={input} rows={3} placeholder="Add a message" value={msg} onChange={(e) => setMsg(e.target.value)} />
        {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}
        <button onClick={propose} disabled={busy}
          className="w-full rounded-2xl bg-primary p-4 font-semibold text-white disabled:opacity-60">
          {busy ? "Sending..." : "Propose an exchange →"}
        </button>
        <p className="text-center text-xs text-muted">Both students confirm before a handover.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-5">
      <h1 className="text-2xl font-extrabold">Resource Exchange</h1>
      <p className="text-sm text-muted">Trade what you have for what you need.</p>
      {offers.length === 0 ? (
        <div className="rounded-2xl bg-soft p-6 text-center">
          <p className="font-semibold text-primary">No exchange offers yet</p>
          <p className="text-sm text-muted">List an item with "Exchange" on the Sell tab.</p>
        </div>
      ) : (
        offers.map((o) => (
          <button key={o.id} onClick={() => setTarget(o)} className="block w-full rounded-2xl border border-soft bg-white p-3 text-left">
            <span className="block font-semibold">{o.title}</span>
            <span className="block text-xs text-muted">{o.condition}</span>
            <span className="mt-2 block rounded-xl bg-soft p-2 text-sm text-primary">⇄ {o.description || "Open to offers"}</span>
          </button>
        ))
      )}
    </div>
  );
}