"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ProfileSetup() {
  const router = useRouter();
  const [uid, setUid] = useState("");
  const [f, setF] = useState({ uni: "", dept: "", degree: "", sem: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return router.push("/login");
      setUid(data.user.id);
      setF((p) => ({ ...p, uni: data.user.user_metadata?.university ?? "" }));
    });
  }, [router]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function submit() {
    setErr("");
    if (!f.uni || !f.dept || !f.degree || !f.sem) return setErr("Please fill in all fields.");
    setLoading(true);
    const { error } = await supabase
      .from("profiles")
      .update({ university: f.uni, department: f.dept, degree: f.degree, semester: f.sem })
      .eq("id", uid);
    setLoading(false);
    if (error) return setErr(error.message);
    router.push("/home");
  }

  const input = "w-full rounded-xl border border-soft bg-white p-3";
  return (
    <div className="space-y-3 p-6">
      <p className="text-xs font-semibold tracking-widest text-primary">MAKE IT YOURS</p>
      <h1 className="text-3xl font-extrabold">Your campus profile</h1>
      <p className="text-muted">Find resources that fit your next semester.</p>

      <label className="text-sm font-medium">University</label>
      <select className={input} value={f.uni} onChange={set("uni")}>
        <option value="">Select university</option>
        <option>NUST, Islamabad</option>
        <option>FAST-NUCES, Peshawar</option>
        <option>UET Peshawar</option>
        <option>University of Peshawar</option>
      </select>

      <label className="text-sm font-medium">Department</label>
      <select className={input} value={f.dept} onChange={set("dept")}>
        <option value="">Select department</option>
        <option>Computer Science</option>
        <option>Electrical Engineering</option>
        <option>Management Sciences</option>
        <option>Civil Engineering</option>
      </select>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-sm font-medium">Degree</label>
          <select className={input} value={f.degree} onChange={set("degree")}>
            <option value="">Select</option>
            <option>BS Computer Science</option>
            <option>BS Electrical Eng.</option>
            <option>BBA</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Semester</label>
          <select className={input} value={f.sem} onChange={set("sem")}>
            <option value="">Select</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-xl bg-soft p-3 text-sm">
        <p className="font-semibold text-primary">Personalised for your studies</p>
        <p className="text-muted">We'll match books and equipment to your courses. You can edit this later.</p>
      </div>

      {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}
      <button
        onClick={submit}
        disabled={loading}
        className="w-full rounded-2xl bg-primary p-4 font-semibold text-white disabled:opacity-60"
      >
        {loading ? "Saving..." : "Complete profile →"}
      </button>
      <p className="text-center text-xs text-muted">Step 2 of 2 · Academic details</p>
    </div>
  );
}