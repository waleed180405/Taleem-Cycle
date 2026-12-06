"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Item = {
  id: string; seller_id: string; title: string;
  image_url: string | null; status: string;
};

export default function RequestDonation() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<Item | null>(null);
  const [me, setMe] = useState("");
  const [name, setName] = useState("");
  const [sem, setSem] = useState("");
  const [dept, setDept] = useState("");
  const [reason, setReason] = useState("");
  const [point, setPoint] = useState("SEECS Library");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      setMe(u.user.id);
      const { data: p } = await supabase.from("profiles").select("full_name, department, semester").eq("id", u.user.id).single();
      setName(p?.full_name ?? ""); setDept(p?.department ?? ""); setSem(p?.semester ?? "");
      const { data } = await supabase.from("resources").select("id, seller_id, title, image_url, status").eq("id", id).single();
      setItem(data);
      setLoading(false);
    }
    load();
  }, [id, router]);

  async function submit() {
    setErr("");
    if (reason.trim().length < 10) return setErr("Please tell the donor why you need this (at least 10 characters).");
    if (!item) return;
    if (item.seller_id === me) return setErr("You cannot request your own donation.");
    setBusy(true);
    const { error } = await supabase.from("donation_requests").insert({
      resource_id: item.id, requester_id: me, reason: reason.trim(), collection_point: point,
    });
    if (error) { setBusy(false); return setErr(error.message); }
    // notify the requester (own row is allowed by policy only for select/update, so notify via donor-side later)
    setBusy(false);
    alert("Request sent! The donor will review it.");
    router.push("/donations");
  }

  if (loading) return <div className="p-5"><div className="h-60 animate-pulse rounded-2xl bg-soft" /></div>;
  if (!item) return <p className="p-5 text-center text-muted">Resource not found.</p>;

  const input = "w-full rounded-xl border border-soft bg-white p-3";
  return (
    <div className="space-y-3 p-5">
      <button onClick={() => router.back()} className="font-bold">← Request a donation</button>
      <p className="text-sm text-muted">A little support. A big step forward.</p>

      <div className="flex items-center gap-3 rounded-2xl border border-soft bg-white p-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-soft text-2xl">
          {item.image_url ? <img src={item.image_url} alt={item.title} className="h-full w-full rounded-xl object-cover" /> : "📘"}
        </div>
        <div className="flex-1"><p className="font-semibold">{item.title}</p><p className="font-bold text-primary">Free</p></div>
        <span className="text-xs font-semibold text-primary">Selected</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
        <input className={input} value={sem} onChange={(e) => setSem(e.target.value)} placeholder="Semester" />
      </div>
      <input className={input} value={dept} onChange={(e) => setDept(e.target.value)} placeholder="Department" />

      <label className="text-sm font-medium">Why do you need this resource?</label>
      <textarea className={input} rows={4} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)}
        placeholder="e.g. I'm taking this course and it would help me manage my study expenses." />
      <p className="text-right text-xs text-muted">{reason.length} / 500 characters</p>

      <select className={input} value={point} onChange={(e) => setPoint(e.target.value)}>
        <option>SEECS Library</option><option>Main Cafeteria</option>
        <option>Library</option><option>Science Block</option>
      </select>

      <div className="rounded-xl bg-soft p-3 text-sm">
        <p className="font-semibold text-primary">Your request stays private</p>
        <p className="text-muted">Only the donor can see your reason.</p>
      </div>

      {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}
      <button onClick={submit} disabled={busy}
        className="w-full rounded-2xl bg-primary p-4 font-semibold text-white disabled:opacity-60">
        {busy ? "Sending..." : "Submit request →"}
      </button>
    </div>
  );
}