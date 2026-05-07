"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Workspace = { id: string; name: string };

export default function NewStrategyForm({ workspaces }: { workspaces: Workspace[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [workspaceId, setWorkspaceId] = useState(workspaces[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/strategies", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, description, workspaceId: workspaceId || undefined }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || "Failed to create");
      setLoading(false);
      return;
    }
    const created = await res.json();
    router.push(`/strategies/${created.id}`);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-bold">New strategy</h1>
      <p className="mt-1 text-sm text-slate-600">
        Name the unit (company, division, brand) and the strategic challenge driving this cascade.
      </p>
      <form onSubmit={onSubmit} className="card mt-6 space-y-4 p-6">
        {workspaces.length > 1 && (
          <div>
            <label className="label">Workspace</label>
            <select
              className="input mt-1"
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
            >
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="label">Strategy name</label>
          <input className="input mt-1" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Acme North America 2026" />
        </div>
        <div>
          <label className="label">Strategic challenge (optional)</label>
          <textarea className="input mt-1 min-h-[100px]" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="The most vexing challenge — e.g. margins eroding from private-label entrants" />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn-primary" disabled={loading}>{loading ? "Creating..." : "Create"}</button>
      </form>
    </div>
  );
}
