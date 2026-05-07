import { NextResponse } from "next/server";
import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { strategyWithAccess } from "@/lib/workspace";
import { anthropic, MODEL, buildSystemBlocks } from "@/lib/claude";
import { CASCADE_META, RE_CATEGORIES } from "@/lib/framework";

const bodySchema = z.object({
  strategyId: z.string(),
  threadId: z.string().optional(),
  topic: z.enum(["aspiration", "wtp", "htw", "capabilities", "mgmt", "reverse_engineering", "general"]).optional(),
  message: z.string().min(1).max(8000),
});

function renderStrategyContext(s: {
  name: string;
  description: string | null;
  choices: { box: string; content: string; checklistJson: string; confidence: number }[];
  hypotheses: { category: string; statement: string; worry: number; status: string }[];
}) {
  const lines: string[] = [];
  lines.push(`# Current strategy: ${s.name}`);
  if (s.description) lines.push(s.description);
  lines.push("\n## Cascade state");
  for (const [boxKey, meta] of Object.entries(CASCADE_META)) {
    const c = s.choices.find((x) => x.box === boxKey);
    lines.push(`\n### ${meta.title} (confidence ${c?.confidence ?? 0}%)`);
    lines.push(c?.content?.trim() ? c.content.trim() : "_(empty)_");
  }
  if (s.hypotheses.length) {
    lines.push("\n## Open hypotheses (what would have to be true)");
    for (const h of s.hypotheses) {
      const cat = RE_CATEGORIES.find((c) => c.key === h.category)?.label ?? h.category;
      lines.push(`- [${cat}] worry=${h.worry} status=${h.status} — ${h.statement}`);
    }
  }
  return lines.join("\n");
}

export async function POST(req: Request) {
  const user = await requireUser();
  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid" }, { status: 400 });

  if (!(await strategyWithAccess(parsed.data.strategyId, user.id))) {
    return NextResponse.json({ error: "Strategy not found" }, { status: 404 });
  }
  const strategy = await prisma.strategy.findUnique({
    where: { id: parsed.data.strategyId },
    include: { choices: true, hypotheses: { orderBy: { worry: "desc" }, take: 30 } },
  });
  if (!strategy) return NextResponse.json({ error: "Strategy not found" }, { status: 404 });

  let thread = parsed.data.threadId
    ? await prisma.coachThread.findFirst({ where: { id: parsed.data.threadId, strategyId: strategy.id } })
    : null;
  if (!thread) {
    thread = await prisma.coachThread.create({
      data: { strategyId: strategy.id, topic: parsed.data.topic ?? "general" },
    });
  }

  await prisma.coachMessage.create({
    data: { threadId: thread.id, userId: user.id, role: "user", content: parsed.data.message },
  });

  const history = await prisma.coachMessage.findMany({
    where: { threadId: thread.id },
    orderBy: { createdAt: "asc" },
    take: 40,
  });

  const context = renderStrategyContext(strategy);
  const systemBlocks = buildSystemBlocks(`# Live strategy context (regenerated each turn)\n\n${context}`);

  if (!process.env.ANTHROPIC_API_KEY) {
    const fallback =
      "AI coach is not configured. Set ANTHROPIC_API_KEY in your .env.local to enable Claude-powered coaching.\n\n" +
      "In the meantime, try answering: (1) Who specifically are you trying to win with? (2) What are you NOT going to do? (3) Is your How-to-Win Cost or Differentiation — pick one.";
    await prisma.coachMessage.create({
      data: { threadId: thread.id, role: "assistant", content: fallback },
    });
    return NextResponse.json({ threadId: thread.id, reply: fallback });
  }

  const completion = await anthropic.beta.promptCaching.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system: systemBlocks,
    messages: history.map((m) => ({
      role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: m.content,
    })),
  });

  const reply = completion.content
    .filter((b): b is Anthropic.Messages.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();

  await prisma.coachMessage.create({
    data: { threadId: thread.id, role: "assistant", content: reply },
  });

  return NextResponse.json({ threadId: thread.id, reply });
}
