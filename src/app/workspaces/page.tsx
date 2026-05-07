import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export default async function WorkspacesPage() {
  const user = await requireUser();
  const memberships = await prisma.membership.findMany({
    where: { userId: user.id },
    include: {
      workspace: { include: { _count: { select: { members: true, strategies: true } } } },
    },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Workspaces</h1>
        <Link href="/workspaces/new" className="btn-primary">+ New workspace</Link>
      </div>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {memberships.map((m) => (
          <li key={m.id} className="card p-5">
            <div className="flex items-center justify-between">
              <div className="font-semibold">{m.workspace.name}</div>
              <span className="pill-ghost">{m.role}</span>
            </div>
            <div className="mt-2 text-xs text-slate-500">
              {m.workspace._count.members} member{m.workspace._count.members === 1 ? "" : "s"} ·{" "}
              {m.workspace._count.strategies} strateg{m.workspace._count.strategies === 1 ? "y" : "ies"}
            </div>
            <div className="mt-3 flex gap-2">
              <Link href={`/workspaces/${m.workspace.id}/settings`} className="btn-ghost text-sm">Settings & members</Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
