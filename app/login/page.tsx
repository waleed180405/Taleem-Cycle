"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(""); setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
    setLoading(false);
    if (error) return setErr("Incorrect email or password.");
    router.push("/home");
  }

  const input = "w-full rounded-xl border border-soft bg-white p-3";
  return (
    <form onSubmit={submit} className="space-y-3 p-6">
      <p className="text-xs font-semibold tracking-widest text-primary">GOOD TO HAVE YOU BACK</p>
      <h1 className="text-3xl font-extrabold">Welcome back.</h1>
      <p className="text-muted">Your next great find is waiting on campus.</p>
      <input className={input} type="email" placeholder="University email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className={input} type="password" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} />
      {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}
      <button disabled={loading} className="w-full rounded-2xl bg-primary p-4 font-semibold text-white disabled:opacity-60">
        {loading ? "Logging in..." : "Log in →"}
      </button>
      <p className="text-center text-sm text-muted">New to TaleemCycle? <a href="/register" className="font-semibold text-primary">Create an account</a></p>
    </form>
  );
}