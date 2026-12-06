"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Register() {
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", pw: "", pw2: "", uni: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!f.name || !f.email || !f.uni) return setErr("Please fill in all fields.");
    if (f.pw.length < 6) return setErr("Password must be at least 6 characters.");
    if (f.pw !== f.pw2) return setErr("Passwords do not match.");
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: f.email,
      password: f.pw,
      options: { data: { full_name: f.name, university: f.uni } },
    });
    setLoading(false);
    if (error) return setErr(error.message);
    router.push("/verify?email=" + encodeURIComponent(f.email));
  }

  const input = "w-full rounded-xl border border-soft bg-white p-3";
  return (
    <form onSubmit={submit} className="space-y-3 p-6">
      <p className="text-xs font-semibold tracking-widest text-primary">YOUR CAMPUS. YOUR COMMUNITY.</p>
      <h1 className="text-3xl font-extrabold">Create Your Account</h1>
      <input className={input} placeholder="Full name" value={f.name} onChange={set("name")} />
      <input className={input} type="email" placeholder="you@university.edu" value={f.email} onChange={set("email")} />
      <input className={input} type="password" placeholder="Create a password" value={f.pw} onChange={set("pw")} />
      <input className={input} type="password" placeholder="Re-enter your password" value={f.pw2} onChange={set("pw2")} />
      <select className={input} value={f.uni} onChange={set("uni")}>
        <option value="">Select your university</option>
        <option>NUST, Islamabad</option>
        <option>FAST-NUCES, Peshawar</option>
        <option>UET Peshawar</option>
        <option>University of Peshawar</option>
      </select>
      {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}
      <button disabled={loading} className="w-full rounded-2xl bg-primary p-4 font-semibold text-white disabled:opacity-60">
        {loading ? "Creating account..." : "Create account →"}
      </button>
      <p className="text-center text-sm text-muted">
        Have an account? <a href="/login" className="font-semibold text-primary">Log in</a>
      </p>
    </form>
  );
}