import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { userWorkspaceIds } from "@/lib/workspace";
import { CASCADE_META } from "@/lib/framework";

export default async function StrategiesPage() {
  const user = await requireUser();
  const wsIds = await userWorkspaceIds(user.id);
  const strategies = await prisma.strategy.findMany({
    where: { workspaceId: { in: wsIds } },
    orderBy: { updatedAt: "desc" },
    include: { choices: true, hypotheses: true, workspace: { select: { id: true, name: true } } },
  });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Your strategies</h1>
        <Link href="/strategies/new" className="btn-primary">+ New strategy</Link>
      </div>

      {strategies.length === 0 ? (
        <div className="card mt-6 p-8 text-center text-slate-600">
          <p>No strategies yet.</p>
          <p className="mt-2 text-sm">Start by naming the unit (company, division, brand) you're crafting a strategy for.</p>
          <Link href="/strategies/new" className="btn-primary mt-4">Create your first strategy</Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {strategies.map((s) => {
            const filled = s.choices.filter((c) => c.content.trim().length > 0).length;
            return (
              <li key={s.id} className="card p-5 hover:shadow-md transition">
                <Link href={`/strategies/${s.id}`} className="block">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold">{s.name}</div>
                    <span className="pill-ghost">{s.status}</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-400">{s.workspace.name}</div>
                  {s.description && <p className="mt-1 text-sm text-slate-600 line-clamp-2">{s.description}</p>}
                  <div className="mt-3 text-xs text-slate-500">
                    {filled}/{Object.keys(CASCADE_META).length} cascade boxes filled · {s.hypotheses.length} hypotheses
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
