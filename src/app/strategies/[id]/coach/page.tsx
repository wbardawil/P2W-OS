import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { strategyWithAccess } from "@/lib/workspace";
import CoachChat from "./CoachChat";

export default async function CoachPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!(await strategyWithAccess(id, user.id))) notFound();
  const strategy = await prisma.strategy.findUnique({
    where: { id },
    include: {
      coachThreads: { orderBy: { createdAt: "desc" }, take: 1, include: { messages: { orderBy: { createdAt: "asc" } } } },
    },
  });
  if (!strategy) notFound();

  const lastThread = strategy.coachThreads[0];
  const initial = lastThread
    ? {
        threadId: lastThread.id,
        messages: lastThread.messages.map((m) => ({ role: m.role, content: m.content })),
      }
    : { threadId: undefined, messages: [] as { role: string; content: string }[] };

  return (
    <div>
      <Link href={`/strategies/${strategy.id}`} className="text-sm text-slate-500 hover:underline">← {strategy.name}</Link>
      <h1 className="mt-1 text-2xl font-bold">AI Coach</h1>
      <p className="mt-1 max-w-2xl text-sm text-slate-600">
        Claude reads your full cascade and hypothesis log on every turn. Ask it to critique a box,
        run the "Happy Story → 7 conditions" workflow, or stress-test your How-to-Win.
      </p>

      <CoachChat strategyId={strategy.id} initialThreadId={initial.threadId} initialMessages={initial.messages} />
    </div>
  );
}
