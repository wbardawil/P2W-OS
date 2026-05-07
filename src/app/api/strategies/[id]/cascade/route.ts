import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { CASCADE_META, CASCADE_ORDER, computeConfidence, type CascadeBox } from "@/lib/framework";

const updateSchema = z.object({
  box: z.enum(CASCADE_ORDER as [CascadeBox, ...CascadeBox[]]),
  content: z.string().max(8000).optional(),
  checklist: z.record(z.boolean()).optional(),
});

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  const strategy = await prisma.strategy.findFirst({ where: { id, ownerId: user.id } });
  if (!strategy) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const { box, content, checklist } = parsed.data;
  const existing = await prisma.cascadeChoice.findUnique({
    where: { strategyId_box: { strategyId: id, box } },
  });
  const existingChecklist = existing ? (JSON.parse(existing.checklistJson || "{}") as Record<string, boolean>) : {};
  const validKeys = new Set(CASCADE_META[box].checklist.map((c) => c.key));
  const nextChecklist: Record<string, boolean> = { ...existingChecklist };
  if (checklist) {
    for (const [k, v] of Object.entries(checklist)) {
      if (validKeys.has(k)) nextChecklist[k] = !!v;
    }
  }
  const confidence = computeConfidence(nextChecklist, box);

  const saved = await prisma.cascadeChoice.upsert({
    where: { strategyId_box: { strategyId: id, box } },
    create: {
      strategyId: id,
      box,
      content: content ?? "",
      checklistJson: JSON.stringify(nextChecklist),
      confidence,
    },
    update: {
      ...(content !== undefined ? { content } : {}),
      checklistJson: JSON.stringify(nextChecklist),
      confidence,
    },
  });

  await prisma.strategy.update({ where: { id }, data: { updatedAt: new Date() } });

  return NextResponse.json(saved);
}
