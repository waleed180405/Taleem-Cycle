"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Item = {
  id: string; title: string; price: number; category: string; condition: string;
  course_tag: string | null; image_url: string | null;
};

const courses = [
  "Circuit Analysis II", "Maths II", "DLD", "DSA",
  "Engineering Drawing", "Chemistry",
];

export default function Matching() {
  const router = useRouter();
  const [course, setCourse] = useState(courses[0]);
  const [cat, setCat] = useState("All matches");
  const [profile, setProfile] = useState({ uni: "", dept: "", degree: "", sem: "" });
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return router.push("/login");
      const { data: p } = await supabase.from("profiles").select("*").eq("id", u.user.id).single();
      setProfile({ uni: p?.university ?? "", dept: p?.department ?? "", degree: p?.degree ?? "", sem: p?.semester ?? "" });
    }
    loadProfile();
  }, [router]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      let q = supabase.from("resources").select("*").eq("status", "available").ilike("course_tag", "%" + course + "%");
      if (cat !== "All matches") q = q.eq("category", cat);
      const { data } = await q;
      setItems(data ?? []);
      setLoading(false);
    }
    load();
  }, [course, cat]);

  return (
    <div className="space-y-4 p-5">
      <h1 className="text-2xl font-extrabold">Academic Matching</h1>
      <div>
        <h2 className="text-xl font-extrabold">Built around your semester.</h2>
        <p className="text-sm text-muted">The right resources, without the searching.</p>
      </div>

      <div className="rounded-2xl bg-soft p-4">
        <p className="font-semibold text-primary">✦ Your academic profile</p>
        <p className="font-bold">{profile.uni}</p>
        <p className="text-sm text-muted">{profile.dept} · {profile.degree} · Semester {profile.sem}</p>
        <select value={course} onChange={(e) => setCourse(e.target.value)}
          className="mt-2 w-full rounded-xl border border-soft bg-white p-3">
          {courses.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      <div className="flex gap-2">
        {["All matches", "Books", "Equipment", "Notes"].map((c) => (
          <button key={c} onClick={() => setCat(c)}
            className={`rounded-full px-3 py-2 text-sm font-medium ${cat === c ? "bg-primary text-white" : "bg-soft text-primary"}`}>
            {c}
          </button>
        ))}
      </div>

      <h3 className="font-bold">Recommended for your courses</h3>

      {loading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-soft" />)}</div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-soft p-6 text-center">
          <p className="font-semibold text-primary">No matches for this course yet</p>
          <p className="text-sm text-muted">Try another course or check back soon.</p>
        </div>
      ) : (
        items.map((r) => (
          <Link key={r.id} href={"/resource/" + r.id}
            className="flex items-center gap-3 rounded-2xl border border-soft bg-white p-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-soft text-2xl">
              {r.image_url ? <img src={r.image_url} alt={r.title} className="h-full w-full rounded-xl object-cover" /> : "📘"}
            </div>
            <div className="flex-1">
              <p className="font-semibold">{r.title}</p>
              <p className="font-bold text-primary">{r.price > 0 ? "Rs " + r.price : "Free"}</p>
              <p className="text-xs text-primary">✓ Matches {course}</p>
            </div>
          </Link>
        ))
      )}
    </div>
  );
}