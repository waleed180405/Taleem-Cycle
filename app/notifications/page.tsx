"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type N = { id: string; type: string | null; title: string | null; body: string | null; read: boolean; created_at: string };

const icons: Record<string, string> = {
  reservation: "✓", price: "♡", exchange: "⇄", donation: "🎁", match: "🔔",
};

function ago(d: string) {
  const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return m + " min ago";
  if (m < 1440) return Math.floor(m / 60) + " hour ago";
  return Math.floor(m / 1440) + " day ago";
}

export default function Notifications() {
  const router = useRouter();
  const [uid, setUid] = useState("");
  const [list, setList] = useState<N[]>([]);
  const [tab, setTab] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      setUid(u.user.id);
      const { data } = await supabase.from("notifications").select("*")
        .eq("user_id", u.user.id).order("created_at", { ascending: false });
      setList(data ?? []);
      setLoading(false);
    }
    load();
  }, [router]);

  const unread = list.filter((n) => !n.read).length;
  const shown = tab === "All" ? list : list.filter((n) => !n.read);

  async function markAll() {
    await supabase.from("notifications").update({ read: true }).eq("user_id", uid);
    setList(list.map((n) => ({ ...n, read: true })));
  }

  async function markOne(id: string) {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    setList(list.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }

  return (
    <div className="space-y-4 p-5">
      <h1 className="text-2xl font-extrabold">Notifications</h1>

      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {["All", "Unread"].map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`rounded-full px-4 py-2 text-sm font-medium ${tab === t ? "bg-primary text-white" : "bg-soft text-primary"}`}>
              {t === "Unread" ? "Unread · " + unread : t}
            </button>
          ))}
        </div>
        <button onClick={markAll} className="text-sm font-semibold text-primary">Mark all read</button>
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-soft" />)}</div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl bg-soft p-6 text-center">
          <p className="font-semibold text-primary">You're all caught up</p>
          <p className="text-sm text-muted">New updates will show up here.</p>
        </div>
      ) : (
        shown.map((n) => (
          <button key={n.id} onClick={() => markOne(n.id)}
            className={`flex w-full items-start gap-3 rounded-2xl p-3 text-left ${n.read ? "border border-soft bg-white" : "bg-soft"}`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-primary">
              {icons[n.type ?? ""] ?? "🔔"}
            </span>
            <span className="flex-1">
              <span className="block font-semibold">{n.title}</span>
              <span className="block text-sm text-muted">{n.body}</span>
              <span className="block text-xs font-medium text-primary">{ago(n.created_at)}</span>
            </span>
            {!n.read && <span className="mt-1 h-2 w-2 rounded-full bg-primary" />}
          </button>
        ))
      )}
    </div>
  );
}