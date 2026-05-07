import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { strategyWithAccess } from "@/lib/workspace";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  const strategy = await strategyWithAccess(id, user.id);
  if (!strategy) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const members = await prisma.membership.findMany({
    where: { workspaceId: strategy.workspaceId },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(
    members.map((m) => ({ id: m.user.id, name: m.user.name, email: m.user.email, role: m.role }))
  );
}
