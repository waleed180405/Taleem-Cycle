"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Profile = {
  full_name: string | null; university: string | null; department: string | null;
  degree: string | null; semester: string | null; rating: number | null; created_at: string;
};

export default function ProfilePage() {
  const router = useRouter();
  const [p, setP] = useState<Profile | null>(null);
  const [handovers, setHandovers] = useState(0);
  const [donations, setDonations] = useState(0);
  const [notif, setNotif] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      const uid = u.user.id;
      const { data } = await supabase.from("profiles").select("*").eq("id", uid).single();
      setP(data);
      const { count: h } = await supabase.from("reservations").select("*", { count: "exact", head: true })
        .eq("buyer_id", uid).eq("status", "completed");
      setHandovers(h ?? 0);
      const { count: d } = await supabase.from("resources").select("*", { count: "exact", head: true })
        .eq("seller_id", uid).eq("type", "donation");
      setDonations(d ?? 0);
      setLoading(false);
    }
    load();
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  if (loading) return <div className="p-5"><div className="h-60 animate-pulse rounded-2xl bg-soft" /></div>;

  const row = "flex items-center justify-between border-b border-soft p-4 last:border-0";

  return (
    <div className="space-y-4 p-5">
      <h1 className="text-2xl font-extrabold">My profile</h1>

      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl font-bold text-white">
          {(p?.full_name ?? "?")[0]}
        </div>
        <div>
          <p className="text-xl font-bold">{p?.full_name}</p>
          <p className="text-sm font-semibold text-primary">Verified student</p>
          <p className="text-xs text-muted">Member since {new Date(p?.created_at ?? "").toLocaleDateString()}</p>
        </div>
      </div>

      <div className="flex rounded-2xl bg-soft p-4 text-center">
        <div className="flex-1"><p className="text-2xl font-extrabold text-primary">{handovers}</p><p className="text-xs text-muted">Handovers</p></div>
        <div className="flex-1"><p className="text-2xl font-extrabold text-primary">{p?.rating ?? 4.9}</p><p className="text-xs text-muted">Rating</p></div>
        <div className="flex-1"><p className="text-2xl font-extrabold text-primary">{donations}</p><p className="text-xs text-muted">Donations</p></div>
      </div>

      <div className="rounded-2xl border border-soft bg-white p-4">
        <p className="font-bold">Academic details</p>
        <p className="text-sm text-muted">{p?.university} · {p?.department}</p>
        <p className="text-sm text-muted">{p?.degree} · Semester {p?.semester}</p>
      </div>

      <div className="rounded-2xl border border-soft bg-white">
        <Link href="/inbox" className={row}><span>💬 Messages</span><span>›</span></Link>
        <Link href="/listings" className={row}><span>📦 My listings</span><span>›</span></Link>
        <Link href="/transactions" className={row}><span>🕒 Transaction history</span><span>›</span></Link>
        <Link href="/impact" className={row}><span>🌿 My impact</span><span>›</span></Link>
        <Link href="/notifications" className={row}><span>🔔 Notifications</span><span>›</span></Link>
        <div className={row}>
          <span>📣 Push alerts</span>
          <button onClick={() => setNotif(!notif)}
            className={`h-6 w-11 rounded-full p-0.5 transition ${notif ? "bg-primary" : "bg-gray-300"}`}>
            <span className={`block h-5 w-5 rounded-full bg-white transition ${notif ? "translate-x-5" : ""}`} />
          </button>
        </div>
        <button onClick={() => alert("Help: email support@taleemcycle.app")} className={row + " w-full text-left"}>
          <span>❓ Help &amp; support</span><span>›</span>
        </button>
      </div>

      <button onClick={logout} className="w-full text-center font-semibold text-primary">Log out</button>
    </div>
  );
}