"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Msg = {
  id: string; resource_id: string; sender_id: string; receiver_id: string;
  body: string; created_at: string;
};
type Convo = { key: string; resource_id: string; other: string; last: Msg; title: string; name: string };

export default function Inbox() {
  const router = useRouter();
  const [convos, setConvos] = useState<Convo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      const me = u.user.id;

      const { data } = await supabase.from("messages").select("*")
        .or(`sender_id.eq.${me},receiver_id.eq.${me}`)
        .order("created_at", { ascending: false });

      const map = new Map<string, Msg>();
      (data ?? []).forEach((m: Msg) => {
        const other = m.sender_id === me ? m.receiver_id : m.sender_id;
        const key = m.resource_id + "|" + other;
        if (!map.has(key)) map.set(key, m);
      });

      const list: Convo[] = [];
      for (const [key, last] of map) {
        const other = last.sender_id === me ? last.receiver_id : last.sender_id;
        const { data: r } = await supabase.from("resources").select("title").eq("id", last.resource_id).single();
        const { data: p } = await supabase.from("profiles").select("full_name").eq("id", other).single();
        list.push({ key, resource_id: last.resource_id, other, last, title: r?.title ?? "Resource", name: p?.full_name ?? "Student" });
      }
      setConvos(list);
      setLoading(false);
    }
    load();
  }, [router]);

  return (
    <div className="space-y-4 p-5">
      <h1 className="text-2xl font-extrabold">Messages</h1>
      {loading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-soft" />)}</div>
      ) : convos.length === 0 ? (
        <div className="rounded-2xl bg-soft p-6 text-center">
          <p className="font-semibold text-primary">No conversations yet</p>
          <p className="text-sm text-muted">Tap Message on any resource to start one.</p>
        </div>
      ) : (
        convos.map((c) => (
          <Link key={c.key} href={`/chat/${c.resource_id}?with=${c.other}`}
            className="block rounded-2xl border border-soft bg-white p-3">
            <p className="font-semibold">{c.name} <span className="text-xs font-normal text-muted">· {c.title}</span></p>
            <p className="truncate text-sm text-muted">{c.last.body}</p>
          </Link>
        ))
      )}
    </div>
  );
}