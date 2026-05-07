import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { CASCADE_ORDER } from "@/lib/framework";

export async function GET() {
  const user = await requireUser();
  const strategies = await prisma.strategy.findMany({
    where: { ownerId: user.id },
    orderBy: { updatedAt: "desc" },
    include: { choices: true, hypotheses: true },
  });
  return NextResponse.json(strategies);
}

const createSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000).optional(),
});

export async function POST(req: Request) {
  const user = await requireUser();
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid" }, { status: 400 });
  }
  const strategy = await prisma.strategy.create({
    data: {
      name: parsed.data.name,
      description: parsed.data.description,
      ownerId: user.id,
      choices: {
        create: CASCADE_ORDER.map((box) => ({ box, content: "", checklistJson: "{}" })),
      },
    },
    include: { choices: true },
  });
  return NextResponse.json(strategy, { status: 201 });
}
