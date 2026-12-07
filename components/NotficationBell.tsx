"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const noBell = ["/", "/login", "/register", "/verify", "/profile-setup", "/notifications"];

type Toast = { title: string; body: string };

export default function NotificationBell() {
  const path = usePathname();
  const router = useRouter();
  const [uid, setUid] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [toast, setToast] = useState<Toast | null>(null);

  // track who is logged in
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUid(data.user?.id ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) =>
      setUid(session?.user?.id ?? null)
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  // unread count + live updates
  useEffect(() => {
    if (!uid) {
      setCount(0);
      return;
    }
    const id = uid;
    async function refresh() {
      const { count: c } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", id)
        .eq("read", false);
      setCount(c ?? 0);
    }
    refresh();

    const channel = supabase
      .channel("notif-" + id)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: "user_id=eq." + id },
        (payload) => {
          const n = payload.new as { title: string; body: string };
          setToast({ title: n.title, body: n.body });
          refresh();
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "notifications", filter: "user_id=eq." + id },
        () => refresh()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [uid]);

  // auto-hide the popup after 6 seconds
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!uid || noBell.includes(path)) return null;

  const showBell = !path.startsWith("/resource");

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 mx-auto max-w-md">
      {toast && (
        <button
          onClick={() => {
            setToast(null);
            router.push("/notifications");
          }}
          className="pointer-events-auto m-3 block w-[calc(100%-1.5rem)] rounded-2xl bg-primary p-3 text-left text-white shadow-lg"
        >
          <span className="block text-sm font-bold">🔔 {toast.title}</span>
          <span className="block text-xs opacity-90">{toast.body}</span>
        </button>
      )}
      {showBell && (
        <Link
          href="/notifications"
          aria-label="Notifications"
          className="pointer-events-auto absolute right-4 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-lg shadow"
        >
          🔔
          {count > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
              {count > 9 ? "9+" : count}
            </span>
          )}
        </Link>
      )}
    </div>
  );
}