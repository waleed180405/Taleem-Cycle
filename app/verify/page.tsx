"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Verify() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [seconds, setSeconds] = useState(300);
  const [err, setErr] = useState("");

  useEffect(() => {
    setEmail(new URLSearchParams(window.location.search).get("email") ?? "");
  }, []);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  function change(i: number, v: string) {
    if (!/^\d?$/.test(v)) return;
    const next = [...digits];
    next[i] = v;
    setDigits(next);
    if (v && i < 5) document.getElementById("d" + (i + 1))?.focus();
  }

  function submit() {
    if (digits.some((d) => d === "")) return setErr("Please enter all 6 digits.");
    router.push("/profile-setup");
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="space-y-4 p-6">
      <p className="text-xs font-semibold tracking-widest text-primary">ONE STEP CLOSER</p>
      <h1 className="text-3xl font-extrabold">Verify your email</h1>
      <p className="text-muted">We sent a 6-digit code to your university email.</p>
      <p className="font-medium text-primary">{email}</p>

      <div className="flex gap-2">
        {digits.map((d, i) => (
          <input
            key={i}
            id={"d" + i}
            value={d}
            inputMode="numeric"
            maxLength={1}
            onChange={(e) => change(i, e.target.value)}
            className="h-12 w-full rounded-xl border border-soft bg-white text-center text-xl font-semibold focus:border-primary focus:outline-none"
          />
        ))}
      </div>

      <p className="text-sm text-muted">
        {seconds > 0 ? `Code expires in ${mm}:${ss}` : "Code expired"}
      </p>
      <button onClick={() => setSeconds(300)} className="text-sm font-semibold text-primary">
        Resend code
      </button>

      <div className="rounded-xl bg-soft p-3 text-sm">
        <p className="font-semibold text-primary">A trusted campus community</p>
        <p className="text-muted">Check your spam folder, or confirm that your university email is correct.</p>
      </div>
      <a href="/register" className="block text-sm font-semibold text-primary">Change email address</a>

      {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}
      <button onClick={submit} className="w-full rounded-2xl bg-primary p-4 font-semibold text-white">
        Continue →
      </button>
    </div>
  );
}