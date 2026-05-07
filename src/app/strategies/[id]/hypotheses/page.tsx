import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { strategyWithAccess } from "@/lib/workspace";
import { RE_CATEGORIES } from "@/lib/framework";
import HypothesisManager from "./HypothesisManager";

export default async function HypothesesPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!(await strategyWithAccess(id, user.id))) notFound();
  const strategy = await prisma.strategy.findUnique({
    where: { id },
    include: { hypotheses: { include: { tests: true }, orderBy: [{ worry: "desc" }, { createdAt: "desc" }] } },
  });
  if (!strategy) notFound();

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link href={`/strategies/${strategy.id}`} className="text-sm text-slate-500 hover:underline">← {strategy.name}</Link>
          <h1 className="mt-1 text-2xl font-bold">What would have to be true?</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Capture the conditions that must hold for your strategy to win. Tag each across the 7 Reverse-Engineering categories and rate how worrisome it is. The most worrisome conditions are the ones to test first.
          </p>
        </div>
      </div>

      <HypothesisManager
        strategyId={strategy.id}
        initial={strategy.hypotheses.map((h) => ({
          id: h.id,
          category: h.category,
          statement: h.statement,
          worry: h.worry,
          status: h.status,
          notes: h.notes,
          testCount: h.tests.length,
        }))}
      />

      <div className="card mt-8 p-5">
        <h2 className="text-sm font-semibold">7 RE Categories &amp; their Standards of Proof</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {RE_CATEGORIES.map((c) => (
            <li key={c.key}>
              <span className="font-medium">{c.label}.</span>{" "}
              <span className="text-slate-600">{c.standardOfProof}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
