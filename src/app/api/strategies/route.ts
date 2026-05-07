import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { CASCADE_ORDER } from "@/lib/framework";
import { ensureDefaultWorkspace, userMembership, userWorkspaceIds } from "@/lib/workspace";

export async function GET() {
  const user = await requireUser();
  const ids = await userWorkspaceIds(user.id);
  const strategies = await prisma.strategy.findMany({
    where: { workspaceId: { in: ids } },
    orderBy: { updatedAt: "desc" },
    include: { choices: true, hypotheses: true, workspace: { select: { id: true, name: true } } },
  });
  return NextResponse.json(strategies);
}

const createSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000).optional(),
  workspaceId: z.string().optional(),
});

export async function POST(req: Request) {
  const user = await requireUser();
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid" }, { status: 400 });
  }

  const workspaceId = parsed.data.workspaceId
    ? parsed.data.workspaceId
    : await ensureDefaultWorkspace(user.id, user.name ?? null);

  if (parsed.data.workspaceId) {
    const m = await userMembership(user.id, parsed.data.workspaceId);
    if (!m) return NextResponse.json({ error: "Not a workspace member" }, { status: 403 });
  }

  const strategy = await prisma.strategy.create({
    data: {
      name: parsed.data.name,
      description: parsed.data.description,
      ownerId: user.id,
      workspaceId,
      choices: {
        create: CASCADE_ORDER.map((box) => ({ box, content: "", checklistJson: "{}" })),
      },
    },
    include: { choices: true },
  });
  return NextResponse.json(strategy, { status: 201 });
}
