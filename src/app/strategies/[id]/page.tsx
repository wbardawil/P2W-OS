import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { strategyWithAccess } from "@/lib/workspace";
import { CASCADE_META, CASCADE_ORDER } from "@/lib/framework";
import CascadeBoard from "./CascadeBoard";

export default async function StrategyPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!(await strategyWithAccess(id, user.id))) notFound();
  const strategy = await prisma.strategy.findUnique({
    where: { id },
    include: {
      choices: true,
      hypotheses: { include: { tests: true } },
      workspace: { select: { id: true, name: true } },
    },
  });
  if (!strategy) notFound();

  const choicesByBox = Object.fromEntries(strategy.choices.map((c) => [c.box, c]));
  const initial = CASCADE_ORDER.map((box) => {
    const c = choicesByBox[box];
    return {
      box,
      content: c?.content ?? "",
      checklist: c ? (JSON.parse(c.checklistJson || "{}") as Record<string, boolean>) : {},
      confidence: c?.confidence ?? 0,
    };
  });

  const overallConfidence = Math.round(initial.reduce((s, c) => s + c.confidence, 0) / initial.length);

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link href={`/workspaces/${strategy.workspace.id}/settings`} className="text-xs text-slate-500 hover:underline">{strategy.workspace.name}</Link>
          <h1 className="text-2xl font-bold">{strategy.name}</h1>
          {strategy.description && <p className="mt-1 max-w-2xl text-sm text-slate-600">{strategy.description}</p>}
          <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
            <span className="pill-ghost">{strategy.status}</span>
            <span>Cascade confidence: <strong className={overallConfidence >= 70 ? "text-win" : overallConfidence >= 40 ? "text-warn" : "text-risk"}>{overallConfidence}%</strong></span>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/strategies/${strategy.id}/hypotheses`} className="btn-ghost">Hypotheses ({strategy.hypotheses.length})</Link>
          <Link href={`/strategies/${strategy.id}/tests`} className="btn-ghost">Tests</Link>
          <Link href={`/strategies/${strategy.id}/coach`} className="btn-primary">AI Coach</Link>
        </div>
      </div>

      <CascadeBoard strategyId={strategy.id} initial={initial} />

      <div className="mt-10 card p-6">
        <h2 className="text-lg font-semibold">What "complete" means</h2>
        <ul className="mt-2 space-y-1 text-sm text-slate-600">
          <li>Every box has a real choice — including <strong>what you will NOT do</strong>.</li>
          <li>Where-to-Play and How-to-Win reinforce each other (the engine of the cascade).</li>
          <li>Each choice has a checklist score above ~75%; below that, ask the coach why.</li>
          <li>Worrisome conditions are logged as hypotheses with skeptic-led tests in flight.</li>
        </ul>
      </div>
    </div>
  );
}
