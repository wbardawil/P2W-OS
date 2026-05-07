"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RE_CATEGORIES, type ReCategory } from "@/lib/framework";

type H = {
  id: string;
  category: string;
  statement: string;
  worry: number;
  status: string;
  notes: string | null;
  testCount: number;
};

const STATUS_TONE: Record<string, string> = {
  open: "pill-warn",
  testing: "pill-ghost",
  validated: "pill-win",
  invalidated: "pill-risk",
};

export default function HypothesisManager({
  strategyId,
  initial,
}: {
  strategyId: string;
  initial: H[];
}) {
  const router = useRouter();
  const [hyps, setHyps] = useState<H[]>(initial);
  const [category, setCategory] = useState<ReCategory>("SEGMENTS");
  const [statement, setStatement] = useState("");
  const [worry, setWorry] = useState(3);
  const [busy, setBusy] = useState(false);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!statement.trim()) return;
    setBusy(true);
    const res = await fetch(`/api/strategies/${strategyId}/hypotheses`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ category, statement, worry }),
    });
    setBusy(false);
    if (!res.ok) return;
    const created = await res.json();
    setHyps((h) => [{ ...created, testCount: 0 }, ...h]);
    setStatement("");
    setWorry(3);
    router.refresh();
  }

  async function patch(id: string, data: Partial<H>) {
    setHyps((h) => h.map((x) => (x.id === id ? { ...x, ...data } : x)));
    await fetch(`/api/strategies/${strategyId}/hypotheses`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, ...data }),
    });
  }

  async function remove(id: string) {
    if (!confirm("Delete this hypothesis and all its tests?")) return;
    setHyps((h) => h.filter((x) => x.id !== id));
    await fetch(`/api/strategies/${strategyId}/hypotheses?hid=${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="mt-6 space-y-6">
      <form onSubmit={add} className="card p-5 space-y-3">
        <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
          <div>
            <label className="label">What would have to be true?</label>
            <textarea
              className="input mt-1 min-h-[80px]"
              placeholder="e.g. Buyers in the 35+ mass channel will pay $18.99 for a serum-grade SKU."
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
            />
          </div>
          <div className="space-y-3">
            <div>
              <label className="label">RE Category</label>
              <select className="input mt-1" value={category} onChange={(e) => setCategory(e.target.value as ReCategory)}>
                {RE_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Worry (1–5)</label>
              <input
                type="number" min={1} max={5}
                className="input mt-1"
                value={worry}
                onChange={(e) => setWorry(Math.max(1, Math.min(5, Number(e.target.value) || 3)))}
              />
            </div>
          </div>
        </div>
        <button className="btn-primary" disabled={busy || !statement.trim()}>{busy ? "Adding..." : "Add hypothesis"}</button>
      </form>

      {hyps.length === 0 ? (
        <p className="text-sm text-slate-500">No hypotheses yet. Start with the conditions you're most worried about.</p>
      ) : (
        <ul className="space-y-3">
          {hyps.map((h) => {
            const cat = RE_CATEGORIES.find((c) => c.key === h.category);
            return (
              <li key={h.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="pill-ghost">{cat?.label ?? h.category}</span>
                      <span className={STATUS_TONE[h.status] ?? "pill-ghost"}>{h.status}</span>
                      <span className="text-slate-500">worry {h.worry}/5</span>
                      <span className="text-slate-500">{h.testCount} test{h.testCount === 1 ? "" : "s"}</span>
                    </div>
                    <textarea
                      className="input mt-2 min-h-[60px] text-sm"
                      defaultValue={h.statement}
                      onBlur={(e) => patch(h.id, { statement: e.target.value })}
                    />
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <select
                      className="input w-32"
                      value={h.status}
                      onChange={(e) => patch(h.id, { status: e.target.value })}
                    >
                      <option value="open">open</option>
                      <option value="testing">testing</option>
                      <option value="validated">validated</option>
                      <option value="invalidated">invalidated</option>
                    </select>
                    <input
                      type="number" min={1} max={5}
                      className="input w-32"
                      value={h.worry}
                      onChange={(e) => patch(h.id, { worry: Math.max(1, Math.min(5, Number(e.target.value) || 3)) })}
                    />
                    <button onClick={() => remove(h.id)} className="text-xs text-red-600 hover:underline">Delete</button>
                  </div>
                </div>
                {cat && (
                  <p className="mt-2 text-xs text-slate-500">
                    <strong>Standard of proof:</strong> {cat.standardOfProof}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
