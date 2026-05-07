import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import AcceptInviteButton from "./AcceptInviteButton";

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  await headers(); // mark as dynamic
  const session = await auth();

  const invite = await prisma.invite.findUnique({
    where: { token },
    include: {
      workspace: { select: { id: true, name: true } },
      invitedBy: { select: { name: true, email: true } },
    },
  });
  if (!invite) notFound();

  const expired = invite.expiresAt ? invite.expiresAt < new Date() : false;
  const used = invite.status !== "pending";
  const inviter = invite.invitedBy.name || invite.invitedBy.email;

  if (used || expired) {
    return (
      <div className="mx-auto max-w-md text-center">
        <h1 className="text-2xl font-bold">Invite no longer valid</h1>
        <p className="mt-2 text-sm text-slate-600">
          This invite has been {used ? invite.status : "expired"}. Ask {inviter} to send a new one.
        </p>
        <Link href="/" className="btn-ghost mt-6 inline-block">Back home</Link>
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-md">
        <h1 className="text-2xl font-bold">You're invited to {invite.workspace.name}</h1>
        <p className="mt-2 text-sm text-slate-600">
          {inviter} invited <strong>{invite.email}</strong> to collaborate. Sign in or create an account with that email to accept.
        </p>
        <div className="mt-6 flex gap-2">
          <Link href={`/signin?from=/invite/${token}`} className="btn-primary">Sign in</Link>
          <Link href={`/signup?from=/invite/${token}`} className="btn-ghost">Create account</Link>
        </div>
      </div>
    );
  }

  const wrongEmail = session.user.email.toLowerCase() !== invite.email.toLowerCase();
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold">Join {invite.workspace.name}</h1>
      <p className="mt-2 text-sm text-slate-600">
        {inviter} invited <strong>{invite.email}</strong> as <strong>{invite.role}</strong>.
      </p>

      {wrongEmail ? (
        <div className="card mt-6 p-5">
          <p className="text-sm text-amber-700">
            You're signed in as <strong>{session.user.email}</strong>, but this invite is for <strong>{invite.email}</strong>.
          </p>
          <p className="mt-2 text-sm text-slate-600">Sign out and sign in with the right account to accept.</p>
          <Link href="/" className="btn-ghost mt-4 inline-block">Back home</Link>
        </div>
      ) : (
        <AcceptInviteButton token={token} workspaceId={invite.workspace.id} />
      )}
    </div>
  );
}
