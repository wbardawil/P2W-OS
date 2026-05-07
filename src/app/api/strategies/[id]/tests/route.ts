import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { strategyWithAccess, userMembership } from "@/lib/workspace";

const TEST_LEVELS = ["GUERRILLA", "SMALL_SCALE", "DEFINITIVE"] as const;

const createSchema = z.object({
  hypothesisId: z.string(),
  level: z.enum(TEST_LEVELS),
  standardOfProof: z.string().min(1).max(2000),
  design: z.string().max(4000).optional(),
  skepticOwnerId: z.string().optional(),
});

const patchSchema = z.object({
  id: z.string(),
  level: z.enum(TEST_LEVELS).optional(),
  standardOfProof: z.string().min(1).max(2000).optional(),
  design: z.string().max(4000).optional(),
  skepticOwnerId: z.string().nullable().optional(),
  status: z.enum(["proposed", "designed", "running", "resolved"]).optional(),
  result: z.enum(["pass", "fail", "inconclusive"]).nullable().optional(),
  evidence: z.string().max(8000).optional(),
});

async function loadStrategy(strategyId: string, userId: string) {
  return strategyWithAccess(strategyId, userId);
}

async function isWorkspaceMember(userId: string, workspaceId: string) {
  return !!(await userMembership(userId, workspaceId));
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  if (!(await loadStrategy(id, user.id))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const tests = await prisma.test.findMany({
    where: { hypothesis: { strategyId: id } },
    include: { hypothesis: true, skepticOwner: { select: { id: true, name: true, email: true } } },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(tests);
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  const strategy = await loadStrategy(id, user.id);
  if (!strategy) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid" }, { status: 400 });
  const h = await prisma.hypothesis.findFirst({ where: { id: parsed.data.hypothesisId, strategyId: id } });
  if (!h) return NextResponse.json({ error: "Hypothesis not found" }, { status: 404 });
  if (parsed.data.skepticOwnerId && !(await isWorkspaceMember(parsed.data.skepticOwnerId, strategy.workspaceId))) {
    return NextResponse.json({ error: "Skeptic must be a workspace member" }, { status: 400 });
  }
  const test = await prisma.test.create({ data: parsed.data });
  await prisma.hypothesis.update({ where: { id: h.id }, data: { status: "testing" } });
  return NextResponse.json(test, { status: 201 });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  const strategy = await loadStrategy(id, user.id);
  if (!strategy) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const { id: tid, ...rest } = parsed.data;
  const existing = await prisma.test.findFirst({ where: { id: tid, hypothesis: { strategyId: id } } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (rest.skepticOwnerId && !(await isWorkspaceMember(rest.skepticOwnerId, strategy.workspaceId))) {
    return NextResponse.json({ error: "Skeptic must be a workspace member" }, { status: 400 });
  }
  const updated = await prisma.test.update({ where: { id: tid }, data: rest });
  if (rest.result && rest.status === "resolved") {
    const newStatus = rest.result === "pass" ? "validated" : rest.result === "fail" ? "invalidated" : "open";
    await prisma.hypothesis.update({ where: { id: existing.hypothesisId }, data: { status: newStatus } });
  }
  return NextResponse.json(updated);
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  if (!(await loadStrategy(id, user.id))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const url = new URL(req.url);
  const tid = url.searchParams.get("tid");
  if (!tid) return NextResponse.json({ error: "Missing tid" }, { status: 400 });
  await prisma.test.deleteMany({ where: { id: tid, hypothesis: { strategyId: id } } });
  return NextResponse.json({ ok: true });
}
