import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { userMembership } from "@/lib/workspace";
import WorkspaceSettings from "./WorkspaceSettings";

export default async function WorkspaceSettingsPage({ params }: { params: Promise<{ wid: string }> }) {
  const user = await requireUser();
  const { wid } = await params;
  const m = await userMembership(user.id, wid);
  if (!m) notFound();

  const workspace = await prisma.workspace.findUnique({
    where: { id: wid },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "asc" },
      },
      invites: {
        where: { status: "pending" },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!workspace) notFound();

  return (
    <WorkspaceSettings
      currentUserId={user.id}
      viewerRole={m.role}
      workspace={{
        id: workspace.id,
        name: workspace.name,
        members: workspace.members.map((mm) => ({
          membershipId: mm.id,
          userId: mm.user.id,
          name: mm.user.name,
          email: mm.user.email,
          role: mm.role,
        })),
        invites: workspace.invites.map((i) => ({
          id: i.id,
          email: i.email,
          role: i.role,
          token: i.token,
          createdAt: i.createdAt.toISOString(),
          expiresAt: i.expiresAt?.toISOString() ?? null,
        })),
      }}
    />
  );
}
