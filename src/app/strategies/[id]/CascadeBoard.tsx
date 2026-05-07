"use client";

import { useState, useTransition } from "react";
import { CASCADE_META, CASCADE_ORDER, type CascadeBox } from "@/lib/framework";

type ChoiceState = {
  box: CascadeBox;
  content: string;
  checklist: Record<string, boolean>;
  confidence: number;
};

export default function CascadeBoard({
  strategyId,
  initial,
}: {
  strategyId: string;
  initial: ChoiceState[];
}) {
  const [choices, setChoices] = useState<ChoiceState[]>(initial);
  const [savingBox, setSavingBox] = useState<CascadeBox | null>(null);
  const [, startTransition] = useTransition();

  function updateLocal(box: CascadeBox, patch: Partial<ChoiceState>) {
    setChoices((cs) => cs.map((c) => (c.box === box ? { ...c, ...patch } : c)));
  }

  async function save(box: CascadeBox) {
    const c = choices.find((x) => x.box === box);
    if (!c) return;
    setSavingBox(box);
    const res = await fetch(`/api/strategies/${strategyId}/cascade`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ box, content: c.content, checklist: c.checklist }),
    });
    setSavingBox(null);
    if (res.ok) {
      const saved = await res.json();
      startTransition(() => {
        updateLocal(box, { confidence: saved.confidence });
      });
    }
  }

  return (
    <div className="mt-6 grid gap-4">
      {CASCADE_ORDER.map((box, idx) => {
        const meta = CASCADE_META[box];
        const c = choices.find((x) => x.box === box)!;
        const conf = c.confidence;
        const tone = conf >= 75 ? "border-green-300" : conf >= 40 ? "border-amber-300" : "border-slate-200";
        return (
          <section key={box} className={`card p-5 border-2 ${tone}`}>
            <header className="flex items-start justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Box {idx + 1} of 5</div>
                <h2 className="text-lg font-bold">{meta.title}</h2>
                <p className="text-sm text-slate-600">{meta.question}</p>
              </div>
              <span className={`pill ${conf >= 75 ? "pill-win" : conf >= 40 ? "pill-warn" : "pill-risk"}`}>
                {conf}% confidence
              </span>
            </header>

            <textarea
              className="input mt-4 min-h-[140px] font-mono text-sm"
              placeholder="State the choice — and explicitly what you are NOT choosing..."
              value={c.content}
              onChange={(e) => updateLocal(box, { content: e.target.value })}
              onBlur={() => save(box)}
            />

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {meta.checklist.map((item) => (
                <label key={item.key} className="flex items-start gap-2 rounded-md border border-slate-200 p-3 text-sm hover:bg-slate-50">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={!!c.checklist[item.key]}
                    onChange={(e) => {
                      const next = { ...c.checklist, [item.key]: e.target.checked };
                      updateLocal(box, { checklist: next });
                      setTimeout(() => save(box), 0);
                    }}
                  />
                  <span>
                    <span className="font-medium">{item.label}</span>
                    <span className="block text-xs text-slate-500">{item.help}</span>
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-3 text-xs text-slate-500">
              {savingBox === box ? "Saving..." : "Auto-saves on blur"}
            </div>
          </section>
        );
      })}
    </div>
  );
}
