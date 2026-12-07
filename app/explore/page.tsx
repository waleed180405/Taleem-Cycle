"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Resource = {
  id: string; title: string; price: number; condition: string;
  category: string; image_url: string | null; pickup_location: string | null; type: string;
};

const cats = ["All", "Books", "Equipment", "Notes", "Uniforms", "Misc"];
const conditions = ["Any", "Like new", "Excellent", "Good", "Fair"];

function ExploreInner() {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [cat, setCat] = useState(params.get("cat") ?? "All");
  const [cond, setCond] = useState("Any");
  const [sort, setSort] = useState("new");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [items, setItems] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setCat(params.get("cat") ?? "All");
    setQ(params.get("q") ?? "");
  }, [params]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      let query = supabase.from("resources").select("*").eq("status", "available");
      if (cat !== "All") query = query.eq("category", cat);
      if (cond !== "Any") query = query.eq("condition", cond);
      if (q.trim()) query = query.ilike("title", "%" + q.trim() + "%");
      if (min) query = query.gte("price", Number(min));
      if (max) query = query.lte("price", Number(max));
      if (sort === "low") query = query.order("price", { ascending: true });
      else if (sort === "high") query = query.order("price", { ascending: false });
      else query = query.order("created_at", { ascending: false });
      const { data, error } = await query;
      if (error) setError("Something went wrong. Please try again.");
      setItems(data ?? []);
      setLoading(false);
    }
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [q, cat, cond, sort, min, max]);

  const active = (cond !== "Any" ? 1 : 0) + (min || max ? 1 : 0) + (sort !== "new" ? 1 : 0);
  const input = "w-full rounded-xl border border-soft bg-white p-3 text-sm";

  function reset() { setCond("Any"); setSort("new"); setMin(""); setMax(""); }

  return (
    <div className="space-y-4 p-5">
      <h1 className="text-2xl font-extrabold">Explore Marketplace</h1>
      <p className="text-sm text-muted">Great resources. Student prices.</p>

      <div className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you need this semester?"
          className="w-full rounded-xl border border-soft bg-white p-3" />
        <button onClick={() => setShowFilters(!showFilters)}
          className="relative shrink-0 rounded-xl border border-soft bg-white px-4 font-semibold text-primary">
          Filter
          {active > 0 && <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] text-white">{active}</span>}
        </button>
      </div>

      {showFilters && (
        <div className="space-y-3 rounded-2xl bg-soft p-4">
          <div className="grid grid-cols-2 gap-3">
            <input className={input} type="number" placeholder="Min price" value={min} onChange={(e) => setMin(e.target.value)} />
            <input className={input} type="number" placeholder="Max price" value={max} onChange={(e) => setMax(e.target.value)} />
          </div>
          <select className={input} value={cond} onChange={(e) => setCond(e.target.value)}>
            {conditions.map((c) => <option key={c} value={c}>{c === "Any" ? "Any condition" : c}</option>)}
          </select>
          <select className={input} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="new">Newest first</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
          <button onClick={reset} className="text-sm font-semibold text-primary">Reset filters</button>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {cats.map((c) => (
          <button key={c} onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${cat === c ? "bg-primary text-white" : "bg-soft text-primary"}`}>
            {c}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <h3 className="font-bold">Near your campus</h3>
        {!loading && <span className="text-sm font-semibold text-primary">{items.length} results</span>}
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {loading ? (
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-44 animate-pulse rounded-2xl bg-soft" />)}
        </div>
      ) : items.length === 0 && !error ? (
        <div className="rounded-2xl bg-soft p-6 text-center">
          <p className="font-semibold text-primary">No resources found</p>
          <p className="text-sm text-muted">Try a different search, category or filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((r) => (
            <Link key={r.id} href={"/resource/" + r.id} className="rounded-2xl border border-soft bg-white p-2">
              <div className="flex h-24 items-center justify-center rounded-xl bg-soft text-3xl">
                {r.image_url ? <img src={r.image_url} alt={r.title} className="h-full w-full rounded-xl object-cover" /> : "📘"}
              </div>
              <p className="mt-2 text-sm font-semibold">{r.title}</p>
              <p className="font-bold text-primary">{r.price > 0 ? "Rs " + r.price : "Free"}</p>
              <p className="text-xs text-muted">{r.condition} · {r.pickup_location ?? "Campus"}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Explore() {
  return (
    <Suspense fallback={<p className="p-5 text-muted">Loading...</p>}>
      <ExploreInner />
    </Suspense>
  );
}