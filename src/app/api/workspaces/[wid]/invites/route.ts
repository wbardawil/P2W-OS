import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isWorkspaceAdmin, newInviteToken, userMembership } from "@/lib/workspace";

const createSchema = z.object({
  email: z.string().email(),
  role: z.enum(["member", "admin"]).default("member"),
});

export async function POST(req: Request, ctx: { params: Promise<{ wid: string }> }) {
  const user = await requireUser();
  const { wid } = await ctx.params;
  if (!(await isWorkspaceAdmin(user.id, wid))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid" }, { status: 400 });

  const email = parsed.data.email.toLowerCase();

  // If the user already exists and is already a member, surface that.
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    const membership = await userMembership(existingUser.id, wid);
    if (membership) return NextResponse.json({ error: "Already a member" }, { status: 409 });
  }

  // De-dupe pending invites for the same email.
  const existing = await prisma.invite.findFirst({
    where: { workspaceId: wid, email, status: "pending" },
  });
  if (existing) {
    return NextResponse.json({ ...existing, alreadyExists: true });
  }

  const token = newInviteToken();
  const invite = await prisma.invite.create({
    data: {
      workspaceId: wid,
      email,
      role: parsed.data.role,
      token,
      invitedById: user.id,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14), // 14 days
    },
  });
  return NextResponse.json(invite, { status: 201 });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ wid: string }> }) {
  const user = await requireUser();
  const { wid } = await ctx.params;
  if (!(await isWorkspaceAdmin(user.id, wid))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const url = new URL(req.url);
  const inviteId = url.searchParams.get("inviteId");
  if (!inviteId) return NextResponse.json({ error: "Missing inviteId" }, { status: 400 });
  await prisma.invite.updateMany({
    where: { id: inviteId, workspaceId: wid, status: "pending" },
    data: { status: "revoked" },
  });
  return NextResponse.json({ ok: true });
}
