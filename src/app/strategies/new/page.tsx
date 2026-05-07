import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ensureDefaultWorkspace } from "@/lib/workspace";
import NewStrategyForm from "./NewStrategyForm";

export default async function NewStrategyPage() {
  const user = await requireUser();
  await ensureDefaultWorkspace(user.id, user.name ?? null);
  const memberships = await prisma.membership.findMany({
    where: { userId: user.id },
    include: { workspace: true },
    orderBy: { createdAt: "asc" },
  });
  const workspaces = memberships.map((m) => ({ id: m.workspace.id, name: m.workspace.name }));
  return <NewStrategyForm workspaces={workspaces} />;
}
