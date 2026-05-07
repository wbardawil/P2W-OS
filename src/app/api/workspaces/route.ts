import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function GET() {
  const user = await requireUser();
  const memberships = await prisma.membership.findMany({
    where: { userId: user.id },
    include: {
      workspace: {
        include: {
          _count: { select: { members: true, strategies: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(
    memberships.map((m) => ({
      id: m.workspace.id,
      name: m.workspace.name,
      role: m.role,
      memberCount: m.workspace._count.members,
      strategyCount: m.workspace._count.strategies,
    }))
  );
}

const createSchema = z.object({
  name: z.string().min(1).max(80),
});

export async function POST(req: Request) {
  const user = await requireUser();
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const ws = await prisma.workspace.create({
    data: {
      name: parsed.data.name,
      members: { create: { userId: user.id, role: "owner" } },
    },
  });
  return NextResponse.json(ws, { status: 201 });
}
