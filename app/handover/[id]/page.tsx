"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Res = {
  id: string; handover_code: string; status: string; meetup_time: string | null;
  resources: { title: string; price: number; pickup_location: string | null; image_url: string | null; seller_id: string } | null;
};

export default function Handover() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [res, setRes] = useState<Res | null>(null);
  const [seller, setSeller] = useState("");
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      const { data } = await supabase
        .from("reservations")
        .select("id, handover_code, status, meetup_time, resources(title, price, pickup_location, image_url, seller_id)")
        .eq("id", id)
        .single();
      const row = data as unknown as Res | null;
      setRes(row);
      if (row?.resources) {
        const { data: s } = await supabase.from("profiles").select("full_name").eq("id", row.resources.seller_id).single();
        setSeller(s?.full_name ?? "");
      }
      setLoading(false);
    }
    load();
  }, [id, router]);

  async function confirm() {
    setErr(""); setBusy(true);
    const { error } = await supabase.rpc("confirm_handover", { p_res: id });
    setBusy(false);
    if (error) return setErr(error.message);
    router.push("/transactions");
  }

  if (loading) return <div className="p-5"><div className="h-60 animate-pulse rounded-2xl bg-soft" /></div>;
  if (!res || !res.resources) return <p className="p-5 text-center text-muted">Reservation not found.</p>;

  const done = res.status === "completed";

  return (
    <div className="space-y-4 p-5">
      <button onClick={() => router.back()} className="font-bold">← Confirm handover</button>

      <div className="rounded-2xl bg-soft p-5 text-center">
        <p className="text-3xl">🛡️</p>
        <h1 className="text-xl font-extrabold text-primary">{done ? "Handover completed" : "Ready for your handover?"}</h1>
        <p className="text-sm text-muted">Confirm only after you receive and check the resource.</p>
      </div>

      <div className="rounded-2xl border border-soft bg-white p-3">
        <p className="font-semibold">{res.resources.title}</p>
        <p className="text-sm font-semibold text-primary">Rs {res.resources.price} · {seller}</p>
        <p className="text-xs text-muted">Reservation #{res.id.slice(0, 6).toUpperCase()}</p>
      </div>

      <div className="rounded-2xl border border-soft bg-white p-3 text-sm">
        <p className="font-semibold">📍 {res.resources.pickup_location}</p>
        <p className="text-muted">Public campus space</p>
        <p className="mt-2 font-semibold">🕒 {res.meetup_time}</p>
      </div>

      <div className="rounded-2xl bg-soft p-4 text-center">
        <p className="text-xs font-semibold tracking-widest text-muted">YOUR HANDOVER CODE</p>
        <p className="text-4xl font-extrabold tracking-[0.4em] text-primary">{res.handover_code}</p>
        <p className="text-xs text-muted">Share this only when you meet in person.</p>
      </div>

      {!done && (
        <>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-1" />
            I have received the resource and checked its condition.
          </label>
          <button onClick={() => alert("Issue reporting is coming soon.")} className="text-sm font-semibold text-primary">
            Need help? Report an issue before confirming.
          </button>
          {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}
          <button onClick={confirm} disabled={!checked || busy}
            className="w-full rounded-2xl bg-primary p-4 font-semibold text-white disabled:opacity-40">
            {busy ? "Confirming..." : "Confirm handover ✓"}
          </button>
        </>
      )}
      {done && (
        <button onClick={() => router.push("/transactions")} className="w-full rounded-2xl bg-primary p-4 font-semibold text-white">
          View transaction history
        </button>
      )}
    </div>
  );
}