import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { TEST_LEVELS } from "@/lib/framework";
import TestManager from "./TestManager";

export default async function TestsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const strategy = await prisma.strategy.findFirst({
    where: { id, ownerId: user.id },
    include: {
      hypotheses: {
        include: {
          tests: { include: { skepticOwner: { select: { id: true, name: true, email: true } } } },
        },
        orderBy: { worry: "desc" },
      },
    },
  });
  if (!strategy) notFound();

  return (
    <div>
      <Link href={`/strategies/${strategy.id}`} className="text-sm text-slate-500 hover:underline">← {strategy.name}</Link>
      <h1 className="mt-1 text-2xl font-bold">Skeptic-led tests</h1>
      <p className="mt-1 max-w-2xl text-sm text-slate-600">
        For every worrisome hypothesis, design a test. The most skeptical person owns it and sets the standard of proof.
      </p>

      <div className="card mt-6 p-5">
        <h2 className="text-sm font-semibold">Test levels</h2>
        <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
          {TEST_LEVELS.map((l) => (
            <li key={l.key}>
              <span className="font-medium">{l.label}.</span>{" "}
              <span className="text-slate-600">{l.help}</span>
            </li>
          ))}
        </ul>
      </div>

      <TestManager
        strategyId={strategy.id}
        hypotheses={strategy.hypotheses.map((h) => ({
          id: h.id,
          category: h.category,
          statement: h.statement,
          worry: h.worry,
          status: h.status,
          tests: h.tests.map((t) => ({
            id: t.id,
            level: t.level,
            standardOfProof: t.standardOfProof,
            design: t.design,
            status: t.status,
            result: t.result,
            evidence: t.evidence,
            skepticOwner: t.skepticOwner ? { name: t.skepticOwner.name, email: t.skepticOwner.email } : null,
          })),
        }))}
      />
    </div>
  );
}
