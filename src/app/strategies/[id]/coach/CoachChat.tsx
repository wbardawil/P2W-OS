"use client";

import { useState } from "react";

type Msg = { role: string; content: string };

const QUICK_PROMPTS = [
  { label: "Critique my Aspiration", prompt: "Review my Winning Aspiration. Is it consumer-centric, competitive, specific, and ambitious? Where does it collapse?" },
  { label: "WTP / HTW reinforcement", prompt: "Are my Where-to-Play and How-to-Win tightly bound? Where do they fail to reinforce each other?" },
  { label: "Run a Happy Story", prompt: "Walk me through the 'Happy Story' exercise. Ask me one question at a time, then list what would have to be true across the 7 RE categories." },
  { label: "Stress-test", prompt: "Play the most skeptical board member. What's the single condition most likely to be untrue, and what test would you demand?" },
];

export default function CoachChat({
  strategyId,
  initialThreadId,
  initialMessages,
}: {
  strategyId: string;
  initialThreadId?: string;
  initialMessages: Msg[];
}) {
  const [threadId, setThreadId] = useState<string | undefined>(initialThreadId);
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(content: string) {
    if (!content.trim() || busy) return;
    setBusy(true);
    setError(null);
    setMessages((m) => [...m, { role: "user", content }]);
    setInput("");
    const res = await fetch("/api/coach", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ strategyId, threadId, message: content }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || "Coach failed to respond.");
      setBusy(false);
      return;
    }
    const j = (await res.json()) as { threadId: string; reply: string };
    setThreadId(j.threadId);
    setMessages((m) => [...m, { role: "assistant", content: j.reply }]);
    setBusy(false);
  }

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_220px]">
      <div className="card flex flex-col">
        <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[60vh]">
          {messages.length === 0 && (
            <p className="text-sm text-slate-500">
              Start by asking the coach to critique a specific box, or run a Happy Story.
            </p>
          )}
          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "text-right" : ""}>
              <div className={`inline-block max-w-[85%] rounded-lg px-4 py-2 text-sm whitespace-pre-wrap ${m.role === "user" ? "bg-accent text-white" : "bg-slate-100 text-ink"}`}>
                {m.content}
              </div>
            </div>
          ))}
          {busy && <div className="text-sm text-slate-500">Coach is thinking…</div>}
          {error && <div className="text-sm text-red-600">{error}</div>}
        </div>

        <form
          className="flex gap-2 border-t border-slate-200 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input
            className="input flex-1"
            placeholder="Ask the coach…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={busy}
          />
          <button className="btn-primary" disabled={busy || !input.trim()}>Send</button>
        </form>
      </div>

      <aside className="space-y-2">
        <p className="label">Quick prompts</p>
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q.label}
            className="card w-full p-3 text-left text-sm hover:bg-slate-50"
            onClick={() => send(q.prompt)}
            disabled={busy}
          >
            {q.label}
          </button>
        ))}
      </aside>
    </div>
  );
}
