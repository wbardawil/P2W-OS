import "server-only";
import { randomBytes } from "node:crypto";
import { prisma } from "./db";

export async function ensureDefaultWorkspace(
  userId: string,
  displayName: string | null
): Promise<string> {
  const existing = await prisma.membership.findFirst({
    where: { userId, role: "owner" },
    orderBy: { createdAt: "asc" },
  });
  if (existing) return existing.workspaceId;

  const baseName = (displayName?.trim() || "Personal") + (displayName ? "'s Workspace" : "");
  const workspace = await prisma.workspace.create({
    data: {
      name: baseName,
      members: { create: { userId, role: "owner" } },
    },
  });
  return workspace.id;
}

export async function userMembership(userId: string, workspaceId: string) {
  return prisma.membership.findFirst({ where: { userId, workspaceId } });
}

export async function userWorkspaceIds(userId: string): Promise<string[]> {
  const ms = await prisma.membership.findMany({ where: { userId }, select: { workspaceId: true } });
  return ms.map((m) => m.workspaceId);
}

export async function strategyWithAccess(strategyId: string, userId: string) {
  return prisma.strategy.findFirst({
    where: {
      id: strategyId,
      workspace: { members: { some: { userId } } },
    },
  });
}

export async function workspaceWithAccess(workspaceId: string, userId: string) {
  return prisma.workspace.findFirst({
    where: { id: workspaceId, members: { some: { userId } } },
  });
}

export async function isWorkspaceAdmin(userId: string, workspaceId: string): Promise<boolean> {
  const m = await userMembership(userId, workspaceId);
  return m?.role === "owner" || m?.role === "admin";
}

export function newInviteToken(): string {
  return randomBytes(24).toString("base64url");
}

// Promote any pending invites for an email into memberships once that user signs up.
export async function claimPendingInvites(userId: string, email: string) {
  const invites = await prisma.invite.findMany({
    where: { email: email.toLowerCase(), status: "pending" },
  });
  for (const inv of invites) {
    if (inv.expiresAt && inv.expiresAt < new Date()) continue;
    const exists = await prisma.membership.findFirst({
      where: { userId, workspaceId: inv.workspaceId },
    });
    if (!exists) {
      await prisma.membership.create({
        data: { userId, workspaceId: inv.workspaceId, role: inv.role },
      });
    }
    await prisma.invite.update({
      where: { id: inv.id },
      data: { status: "accepted", acceptedAt: new Date() },
    });
  }
}
