import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isWorkspaceAdmin, userMembership } from "@/lib/workspace";

export async function DELETE(_req: Request, ctx: { params: Promise<{ wid: string; uid: string }> }) {
  const user = await requireUser();
  const { wid, uid } = await ctx.params;
  const viewer = await userMembership(user.id, wid);
  if (!viewer) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Members can remove themselves; otherwise owner/admin only.
  if (uid !== user.id && !(await isWorkspaceAdmin(user.id, wid))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const target = await userMembership(uid, wid);
  if (!target) return NextResponse.json({ error: "Member not found" }, { status: 404 });

  // Don't allow removing the last owner.
  if (target.role === "owner") {
    const ownerCount = await prisma.membership.count({ where: { workspaceId: wid, role: "owner" } });
    if (ownerCount <= 1) {
      return NextResponse.json({ error: "Cannot remove the last owner" }, { status: 400 });
    }
  }

  await prisma.membership.delete({ where: { id: target.id } });
  return NextResponse.json({ ok: true });
}
