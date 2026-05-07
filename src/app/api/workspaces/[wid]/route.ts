import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isWorkspaceAdmin, userMembership, workspaceWithAccess } from "@/lib/workspace";

export async function GET(_req: Request, ctx: { params: Promise<{ wid: string }> }) {
  const user = await requireUser();
  const { wid } = await ctx.params;
  const m = await userMembership(user.id, wid);
  if (!m) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const ws = await prisma.workspace.findUnique({
    where: { id: wid },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "asc" },
      },
      invites: {
        where: { status: "pending" },
        orderBy: { createdAt: "desc" },
        include: { invitedBy: { select: { id: true, name: true, email: true } } },
      },
    },
  });
  if (!ws) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ ...ws, viewerRole: m.role });
}

const patchSchema = z.object({ name: z.string().min(1).max(80).optional() });

export async function PATCH(req: Request, ctx: { params: Promise<{ wid: string }> }) {
  const user = await requireUser();
  const { wid } = await ctx.params;
  if (!(await workspaceWithAccess(wid, user.id))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!(await isWorkspaceAdmin(user.id, wid))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const ws = await prisma.workspace.update({ where: { id: wid }, data: parsed.data });
  return NextResponse.json(ws);
}
