"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const API = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5013";

type G = {
  id: string;
  title: string;
  areaName: string;
  vidhanSabha?: string;
  parishad?: string;
  description: string;
  image?: string;
  authorName: string;
  createdAt: string;
};

export default function UserGrievances() {
  const [items, setItems] = useState<G[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API}/api/public/grievances`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.message || "Unable to load grievances");
        setItems(d.grievances || []);
      })
      .catch((err) => {
        setItems([]);
        setError(err instanceof Error ? err.message : "Unable to load grievances");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="min-h-screen bg-paper dark:bg-ink">
      <Header />
      <section className="mx-auto min-h-[65vh] max-w-5xl px-4 py-10">
        <h1 className="text-3xl font-bold text-navyDeep dark:text-white">User Grievances</h1>
        <p className="mt-2 opacity-70">Community issues reviewed and published by our team.</p>
        {error && <p className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {items.map((g) => (
            <article key={g.id} className="rounded-xl border border-line bg-white p-5 dark:border-white/10 dark:bg-white/5">
              {g.image && (
                <img
                  src={g.image.startsWith("http") ? g.image : `${API}${g.image}`}
                  alt="Grievance evidence"
                  className="mb-4 max-h-64 w-full rounded object-cover"
                />
              )}
              <h2 className="text-xl font-bold">{g.title}</h2>
              <p className="mt-1 text-sm opacity-60">
                {g.areaName}
                {g.vidhanSabha && g.parishad ? ` · ${g.vidhanSabha} · ${g.parishad}` : ""} · Submitted by {g.authorName}
              </p>
              <p className="mt-3 whitespace-pre-wrap">{g.description}</p>
            </article>
          ))}
          {loading && <p className="rounded border border-dashed p-8">Loading grievances...</p>}
          {!loading && !error && items.length === 0 && (
            <p className="rounded border border-dashed p-8">There are no published grievances yet.</p>
          )}
        </div>
      </section>
      <Footer />
    </main>
  );
}
