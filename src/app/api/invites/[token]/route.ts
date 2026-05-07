import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const invite = await prisma.invite.findUnique({
    where: { token },
    include: {
      workspace: { select: { id: true, name: true } },
      invitedBy: { select: { name: true, email: true } },
    },
  });
  if (!invite) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({
    email: invite.email,
    workspace: invite.workspace,
    invitedBy: invite.invitedBy,
    status: invite.status,
    expired: invite.expiresAt ? invite.expiresAt < new Date() : false,
  });
}
