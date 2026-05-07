"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Member = { membershipId: string; userId: string; name: string | null; email: string; role: string };
type Invite = { id: string; email: string; role: string; token: string; createdAt: string; expiresAt: string | null };
type Workspace = { id: string; name: string; members: Member[]; invites: Invite[] };

export default function WorkspaceSettings({
  currentUserId,
  viewerRole,
  workspace,
}: {
  currentUserId: string;
  viewerRole: string;
  workspace: Workspace;
}) {
  const router = useRouter();
  const [members, setMembers] = useState<Member[]>(workspace.members);
  const [invites, setInvites] = useState<Invite[]>(workspace.invites);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "admin">("member");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const isAdmin = viewerRole === "owner" || viewerRole === "admin";
  const origin = useMemo(() => (typeof window !== "undefined" ? window.location.origin : ""), []);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/workspaces/${workspace.id}/invites`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, role }),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || "Failed");
      return;
    }
    const created = await res.json();
    if (!created.alreadyExists) {
      setInvites((cur) => [
        {
          id: created.id,
          email: created.email,
          role: created.role,
          token: created.token,
          createdAt: created.createdAt,
          expiresAt: created.expiresAt,
        },
        ...cur,
      ]);
    }
    setEmail("");
    router.refresh();
  }

  async function revoke(inviteId: string) {
    if (!confirm("Revoke this invite?")) return;
    setInvites((cur) => cur.filter((i) => i.id !== inviteId));
    await fetch(`/api/workspaces/${workspace.id}/invites?inviteId=${inviteId}`, { method: "DELETE" });
    router.refresh();
  }

  async function removeMember(membershipId: string, userId: string) {
    const isSelf = userId === currentUserId;
    const msg = isSelf ? "Leave this workspace?" : "Remove this member?";
    if (!confirm(msg)) return;
    setMembers((cur) => cur.filter((m) => m.membershipId !== membershipId));
    const res = await fetch(`/api/workspaces/${workspace.id}/members/${userId}`, { method: "DELETE" });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || "Failed");
      router.refresh();
      return;
    }
    if (isSelf) router.push("/workspaces");
    else router.refresh();
  }

  async function copyLink(token: string) {
    const link = `${origin}/invite/${token}`;
    await navigator.clipboard.writeText(link);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken((t) => (t === token ? null : t)), 1800);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">{workspace.name}</h1>
        <p className="mt-1 text-sm text-slate-500">Manage who can co-edit cascades, hypotheses, and tests in this workspace.</p>
      </div>

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Members</h2>
          <span className="text-xs text-slate-500">{members.length}</span>
        </div>
        <ul className="mt-3 divide-y divide-slate-200">
          {members.map((m) => (
            <li key={m.membershipId} className="flex items-center justify-between py-3 text-sm">
              <div>
                <div className="font-medium">{m.name || m.email}</div>
                <div className="text-xs text-slate-500">{m.email}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="pill-ghost">{m.role}</span>
                {(isAdmin || m.userId === currentUserId) && (
                  <button
                    className="text-xs text-red-600 hover:underline"
                    onClick={() => removeMember(m.membershipId, m.userId)}
                  >
                    {m.userId === currentUserId ? "Leave" : "Remove"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {isAdmin && (
        <section className="card p-5">
          <h2 className="text-lg font-semibold">Invite teammates</h2>
          <p className="mt-1 text-xs text-slate-500">
            Invites generate a shareable link. Send it however you like — email, Slack, etc. The invited person must sign up or sign in with the same email to accept.
          </p>
          <form onSubmit={invite} className="mt-3 grid gap-2 sm:grid-cols-[1fr_140px_120px]">
            <input
              className="input"
              type="email"
              required
              placeholder="teammate@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <select className="input" value={role} onChange={(e) => setRole(e.target.value as "member" | "admin")}>
              <option value="member">member</option>
              <option value="admin">admin</option>
            </select>
            <button className="btn-primary" disabled={busy || !email.trim()}>{busy ? "Inviting..." : "Invite"}</button>
          </form>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

          {invites.length > 0 && (
            <ul className="mt-5 divide-y divide-slate-200">
              {invites.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div>
                    <div className="font-medium">{i.email}</div>
                    <div className="text-xs text-slate-500">
                      role {i.role} · {i.expiresAt ? `expires ${new Date(i.expiresAt).toLocaleDateString()}` : "no expiry"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="btn-ghost text-xs" onClick={() => copyLink(i.token)}>
                      {copiedToken === i.token ? "Copied!" : "Copy link"}
                    </button>
                    <button className="text-xs text-red-600 hover:underline" onClick={() => revoke(i.id)}>Revoke</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
