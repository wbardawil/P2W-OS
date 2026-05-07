"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AcceptInviteButton({ token, workspaceId }: { token: string; workspaceId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function accept() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/invites/${token}/accept`, { method: "POST" });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || "Could not accept");
      setBusy(false);
      return;
    }
    router.push(`/workspaces/${workspaceId}/settings`);
    router.refresh();
  }

  return (
    <div className="mt-6 flex flex-col gap-2">
      <button className="btn-primary" onClick={accept} disabled={busy}>{busy ? "Joining..." : "Accept invite"}</button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
