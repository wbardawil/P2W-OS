import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function POST(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const user = await requireUser();
  const { token } = await ctx.params;
  const invite = await prisma.invite.findUnique({ where: { token } });
  if (!invite || invite.status !== "pending") {
    return NextResponse.json({ error: "Invalid or used invite" }, { status: 404 });
  }
  if (invite.expiresAt && invite.expiresAt < new Date()) {
    return NextResponse.json({ error: "Invite expired" }, { status: 410 });
  }
  if (invite.email !== user.email.toLowerCase()) {
    return NextResponse.json(
      { error: `This invite is for ${invite.email}; you're signed in as ${user.email}.` },
      { status: 403 }
    );
  }

  const existing = await prisma.membership.findFirst({
    where: { userId: user.id, workspaceId: invite.workspaceId },
  });
  if (!existing) {
    await prisma.membership.create({
      data: { userId: user.id, workspaceId: invite.workspaceId, role: invite.role },
    });
  }
  await prisma.invite.update({
    where: { id: invite.id },
    data: { status: "accepted", acceptedAt: new Date() },
  });
  return NextResponse.json({ ok: true, workspaceId: invite.workspaceId });
}
