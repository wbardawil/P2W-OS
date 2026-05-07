"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TEST_LEVELS } from "@/lib/framework";

type Member = { id: string; name: string | null; email: string };

type T = {
  id: string;
  level: string;
  standardOfProof: string;
  design: string | null;
  status: string;
  result: string | null;
  evidence: string | null;
  skepticOwner: { name: string | null; email: string } | null;
  skepticOwnerId?: string | null;
};

type H = {
  id: string;
  category: string;
  statement: string;
  worry: number;
  status: string;
  tests: T[];
};

const STATUS_NEXT: Record<string, string> = {
  proposed: "designed",
  designed: "running",
  running: "resolved",
  resolved: "resolved",
};

export default function TestManager({
  strategyId,
  hypotheses,
  members,
}: {
  strategyId: string;
  hypotheses: H[];
  members: Member[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<H[]>(hypotheses);
  const [draftFor, setDraftFor] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ level: string; standardOfProof: string; design: string; skepticOwnerId: string }>({
    level: "GUERRILLA",
    standardOfProof: "",
    design: "",
    skepticOwnerId: "",
  });

  function memberLabel(m: Member) {
    return m.name ? `${m.name} (${m.email})` : m.email;
  }

  async function addTest(hypothesisId: string) {
    if (!draft.standardOfProof.trim()) return;
    const payload: Record<string, unknown> = {
      hypothesisId,
      level: draft.level,
      standardOfProof: draft.standardOfProof,
      design: draft.design,
    };
    if (draft.skepticOwnerId) payload.skepticOwnerId = draft.skepticOwnerId;
    const res = await fetch(`/api/strategies/${strategyId}/tests`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return;
    const created = await res.json();
    const skeptic = draft.skepticOwnerId
      ? members.find((m) => m.id === draft.skepticOwnerId) ?? null
      : null;
    setItems((prev) =>
      prev.map((h) =>
        h.id === hypothesisId
          ? {
              ...h,
              status: "testing",
              tests: [
                {
                  ...created,
                  skepticOwner: skeptic ? { name: skeptic.name, email: skeptic.email } : null,
                },
                ...h.tests,
              ],
            }
          : h
      )
    );
    setDraftFor(null);
    setDraft({ level: "GUERRILLA", standardOfProof: "", design: "", skepticOwnerId: "" });
    router.refresh();
  }

  async function patchTest(id: string, hypothesisId: string, data: Partial<T>) {
    setItems((prev) =>
      prev.map((h) =>
        h.id === hypothesisId
          ? { ...h, tests: h.tests.map((t) => (t.id === id ? { ...t, ...data } : t)) }
          : h
      )
    );
    await fetch(`/api/strategies/${strategyId}/tests`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, ...data }),
    });
  }

  async function removeTest(id: string, hypothesisId: string) {
    if (!confirm("Delete this test?")) return;
    setItems((prev) =>
      prev.map((h) =>
        h.id === hypothesisId ? { ...h, tests: h.tests.filter((t) => t.id !== id) } : h
      )
    );
    await fetch(`/api/strategies/${strategyId}/tests?tid=${id}`, { method: "DELETE" });
  }

  if (items.length === 0) {
    return (
      <p className="mt-6 text-sm text-slate-500">
        No hypotheses yet — capture the conditions that worry you most first.
      </p>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      {items.map((h) => (
        <section key={h.id} className="card p-5">
          <header className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex-1">
              <div className="text-xs text-slate-500">worry {h.worry}/5 · {h.status}</div>
              <p className="mt-1 text-sm">{h.statement}</p>
            </div>
            <button
              className="btn-ghost"
              onClick={() => setDraftFor(draftFor === h.id ? null : h.id)}
            >
              {draftFor === h.id ? "Cancel" : "+ Test"}
            </button>
          </header>

          {draftFor === h.id && (
            <div className="mt-4 grid gap-3 rounded-md border border-dashed border-slate-300 p-4 sm:grid-cols-2">
              <div>
                <label className="label">Level</label>
                <select
                  className="input mt-1"
                  value={draft.level}
                  onChange={(e) => setDraft({ ...draft, level: e.target.value })}
                >
                  {TEST_LEVELS.map((l) => (
                    <option key={l.key} value={l.key}>{l.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Skeptic owner</label>
                <select
                  className="input mt-1"
                  value={draft.skepticOwnerId}
                  onChange={(e) => setDraft({ ...draft, skepticOwnerId: e.target.value })}
                >
                  <option value="">(unassigned)</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>{memberLabel(m)}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-slate-500">The most skeptical person should own the test and set the bar.</p>
              </div>
              <div className="sm:col-span-2">
                <label className="label">Standard of proof (skeptic's bar)</label>
                <input
                  className="input mt-1"
                  value={draft.standardOfProof}
                  onChange={(e) => setDraft({ ...draft, standardOfProof: e.target.value })}
                  placeholder="What evidence would convince the skeptic?"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Test design (optional)</label>
                <textarea
                  className="input mt-1"
                  value={draft.design}
                  onChange={(e) => setDraft({ ...draft, design: e.target.value })}
                  placeholder="How will you run it? Who, when, how much?"
                />
              </div>
              <div className="sm:col-span-2">
                <button className="btn-primary" onClick={() => addTest(h.id)}>Add test</button>
              </div>
            </div>
          )}

          {h.tests.length > 0 && (
            <ul className="mt-4 space-y-3">
              {h.tests.map((t) => (
                <li key={t.id} className="rounded-md border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="pill-ghost">{TEST_LEVELS.find((l) => l.key === t.level)?.label ?? t.level}</span>
                    <span className="pill-ghost">{t.status}</span>
                    {t.result && (
                      <span className={t.result === "pass" ? "pill-win" : t.result === "fail" ? "pill-risk" : "pill-warn"}>
                        {t.result}
                      </span>
                    )}
                    <span className="ml-auto text-slate-500">
                      Skeptic: {t.skepticOwner ? (t.skepticOwner.name || t.skepticOwner.email) : "unassigned"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm"><strong>Bar:</strong> {t.standardOfProof}</p>
                  {t.design && <p className="mt-1 text-sm text-slate-600"><strong>Design:</strong> {t.design}</p>}
                  <textarea
                    className="input mt-2 min-h-[60px] text-sm"
                    placeholder="Evidence / notes / links"
                    defaultValue={t.evidence ?? ""}
                    onBlur={(e) => patchTest(t.id, h.id, { evidence: e.target.value })}
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <select
                      className="input w-44"
                      value={t.skepticOwnerId ?? ""}
                      onChange={(e) => {
                        const id = e.target.value || null;
                        const m = id ? members.find((mm) => mm.id === id) : null;
                        patchTest(t.id, h.id, {
                          skepticOwnerId: id,
                          skepticOwner: m ? { name: m.name, email: m.email } : null,
                        });
                      }}
                    >
                      <option value="">(no skeptic)</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>{memberLabel(m)}</option>
                      ))}
                    </select>
                    <select
                      className="input w-36"
                      value={t.status}
                      onChange={(e) => patchTest(t.id, h.id, { status: e.target.value })}
                    >
                      <option value="proposed">proposed</option>
                      <option value="designed">designed</option>
                      <option value="running">running</option>
                      <option value="resolved">resolved</option>
                    </select>
                    <select
                      className="input w-36"
                      value={t.result ?? ""}
                      onChange={(e) => patchTest(t.id, h.id, { result: e.target.value || null })}
                    >
                      <option value="">(no result)</option>
                      <option value="pass">pass</option>
                      <option value="fail">fail</option>
                      <option value="inconclusive">inconclusive</option>
                    </select>
                    <button className="btn-ghost text-xs" onClick={() => patchTest(t.id, h.id, { status: STATUS_NEXT[t.status] || "resolved" })}>
                      Advance →
                    </button>
                    <button className="ml-auto text-xs text-red-600 hover:underline" onClick={() => removeTest(t.id, h.id)}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
