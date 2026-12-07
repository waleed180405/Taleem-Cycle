"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const courses = [
  "Circuit Analysis II", "Maths II", "DLD", "DSA",
  "Engineering Drawing", "Chemistry",
];

export default function Sell() {
  const router = useRouter();
  const [uid, setUid] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [f, setF] = useState({
    title: "", category: "Books", condition: "Good", price: "",
    description: "", loc: "SEECS Library", type: "sale", course: "",
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return router.push("/login");
      setUid(data.user.id);
    });
  }, [router]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value });

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFile(file);
    setPreview(URL.createObjectURL(file));
  }

  async function publish() {
    setErr("");
    if (!f.title.trim()) return setErr("Please enter a title.");
    if (f.type === "sale" && (!f.price || Number(f.price) <= 0)) return setErr("Please enter a valid price.");
    setBusy(true);

    let image_url: string | null = null;
    if (file) {
      const path = uid + "/" + Date.now() + "-" + file.name.replace(/[^a-zA-Z0-9.]/g, "_");
      const { error: upErr } = await supabase.storage.from("resource-images").upload(path, file);
      if (upErr) { setBusy(false); return setErr("Image upload failed: " + upErr.message); }
      image_url = supabase.storage.from("resource-images").getPublicUrl(path).data.publicUrl;
    }

    const { error } = await supabase.from("resources").insert({
      seller_id: uid, title: f.title.trim(), category: f.category, condition: f.condition,
      price: f.type === "sale" ? Number(f.price) : 0, description: f.description,
      pickup_location: f.loc, type: f.type, image_url,
      course_tag: f.course || null,
    });
    setBusy(false);
    if (error) return setErr(error.message);
    router.push(f.type === "donation" ? "/donations" : f.type === "exchange" ? "/exchange" : "/explore");
  }

  const input = "w-full rounded-xl border border-soft bg-white p-3";
  return (
    <div className="space-y-3 p-5">
      <h1 className="text-2xl font-extrabold">Sell a Resource</h1>
      <p className="text-sm text-muted">Give your resources a second chapter.</p>

      <label className="flex h-32 cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-soft bg-white text-sm text-primary">
        {preview ? <img src={preview} alt="preview" className="h-full w-full rounded-2xl object-cover" /> : "📷 Add photo"}
        <input type="file" accept="image/*" onChange={pick} className="hidden" />
      </label>

      <select className={input} value={f.type} onChange={set("type")}>
        <option value="sale">Sell for a price</option>
        <option value="donation">Donate for free</option>
        <option value="exchange">Exchange for another resource</option>
      </select>

      <input className={input} placeholder="Resource title" value={f.title} onChange={set("title")} />

      <div className="grid grid-cols-2 gap-3">
        <select className={input} value={f.category} onChange={set("category")}>
          <option>Books</option><option>Equipment</option><option>Notes</option>
          <option>Uniforms</option><option>Misc</option>
        </select>
        <select className={input} value={f.condition} onChange={set("condition")}>
          <option>Like new</option><option>Excellent</option><option>Good</option><option>Fair</option>
        </select>
      </div>

      <select className={input} value={f.course} onChange={set("course")}>
        <option value="">Related course (optional)</option>
        {courses.map((c) => <option key={c}>{c}</option>)}
      </select>

      {f.type === "sale" && (
        <input className={input} type="number" placeholder="Asking price (PKR)" value={f.price} onChange={set("price")} />
      )}

      <textarea className={input} rows={3}
        placeholder={f.type === "exchange" ? "What do you want in return? e.g. Looking for: Engineering Maths textbook" : "Description"}
        value={f.description} onChange={set("description")} />

      <select className={input} value={f.loc} onChange={set("loc")}>
        <option>SEECS Library</option><option>Main Cafeteria</option>
        <option>Library</option><option>Science Block</option>
      </select>
      <p className="text-xs text-muted">No listing fees. Meet safely on campus.</p>

      {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{err}</p>}
      <button onClick={publish} disabled={busy}
        className="w-full rounded-2xl bg-primary p-4 font-semibold text-white disabled:opacity-60">
        {busy ? "Publishing..." : "Publish listing →"}
      </button>
    </div>
  );
}