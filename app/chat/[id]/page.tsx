"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Msg = { id: string; sender_id: string; receiver_id: string; body: string; created_at: string };

function renderBody(body: string) {
  return body.split(/(https?:\/\/\S+)/g).map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a key={i} href={part} target="_blank" rel="noreferrer" className="underline">
        Open map
      </a>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

function ChatInner() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const withParam = params.get("with") ?? "";

  const [me, setMe] = useState("");
  const [other, setOther] = useState(withParam);
  const [otherName, setOtherName] = useState("");
  const [title, setTitle] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (cancelled) return;
      if (!u.user) return router.push("/login");
      const myId = u.user.id;
      setMe(myId);

      const { data: r } = await supabase.from("resources").select("title, seller_id").eq("id", id).single();
      if (cancelled) return;
      setTitle(r?.title ?? "");

      let o = withParam;
      if (!o && r) o = r.seller_id;
      setOther(o);

      const { data: p } = await supabase.from("profiles").select("full_name").eq("id", o).single();
      if (cancelled) return;
      setOtherName(p?.full_name ?? "Student");

      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("resource_id", id)
        .or(`and(sender_id.eq.${myId},receiver_id.eq.${o}),and(sender_id.eq.${o},receiver_id.eq.${myId})`)
        .order("created_at");
      if (cancelled) return;
      setMsgs(data ?? []);

      channel = supabase
        .channel("chat-" + id + "-" + myId + "-" + Math.random().toString(36).slice(2))
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: "resource_id=eq." + id },
          (payload) => {
            const m = payload.new as Msg;
            const mine =
              (m.sender_id === myId && m.receiver_id === o) ||
              (m.sender_id === o && m.receiver_id === myId);
            if (mine) setMsgs((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
          }
        )
        .subscribe();
    }

    load();
    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [id, router, withParam]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  async function send() {
    const body = text.trim();
    if (!body || !other) return;
    setErr("");
    setText("");
    const { data, error } = await supabase
      .from("messages")
      .insert({ resource_id: id, sender_id: me, receiver_id: other, body })
      .select()
      .single();
    if (error) return setErr(error.message);
    if (data) setMsgs((prev) => (prev.some((x) => x.id === data.id) ? prev : [...prev, data]));
  }

  return (
    <div className="flex h-screen flex-col">
      <div className="border-b border-soft bg-white p-4">
        <button onClick={() => router.back()} className="font-bold">← {otherName}</button>
        <p className="text-xs text-muted">About: {title}</p>
        <button
          onClick={() => router.push("/meetup/" + id + (other ? "?with=" + other : ""))}
          className="mt-1 text-xs font-semibold text-primary"
        >
          📍 Plan meetup location
        </button>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-4 pb-40">
        {msgs.length === 0 && <p className="text-center text-sm text-muted">No messages yet. Say hello!</p>}
        {msgs.map((m) => (
          <div key={m.id} className={`flex ${m.sender_id === me ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${m.sender_id === me ? "bg-primary text-white" : "bg-soft"}`}>
              {renderBody(m.body)}
              <span className="mt-1 block text-[10px] opacity-70">
                {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          </div>
        ))}
        <div ref={bottom} />
      </div>

      <div className="fixed bottom-16 left-1/2 w-full max-w-md -translate-x-1/2 border-t border-soft bg-white p-3">
        {err && <p className="mb-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">{err}</p>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex gap-2"
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a message"
            className="flex-1 rounded-xl border border-soft p-3"
          />
          <button className="rounded-xl bg-primary px-5 font-semibold text-white">Send</button>
        </form>
      </div>
    </div>
  );
}

export default function Chat() {
  return (
    <Suspense fallback={<p className="p-5 text-muted">Loading...</p>}>
      <ChatInner />
    </Suspense>
  );
}