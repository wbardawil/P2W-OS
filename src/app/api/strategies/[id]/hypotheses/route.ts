import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { strategyWithAccess } from "@/lib/workspace";
import { RE_CATEGORIES, type ReCategory } from "@/lib/framework";

const createSchema = z.object({
  category: z.enum(RE_CATEGORIES.map((c) => c.key) as [ReCategory, ...ReCategory[]]),
  statement: z.string().min(3).max(2000),
  worry: z.number().int().min(1).max(5).optional(),
  notes: z.string().max(4000).optional(),
});

const patchSchema = z.object({
  id: z.string(),
  statement: z.string().min(3).max(2000).optional(),
  worry: z.number().int().min(1).max(5).optional(),
  status: z.enum(["open", "testing", "validated", "invalidated"]).optional(),
  notes: z.string().max(4000).optional(),
});

async function ownsStrategy(strategyId: string, userId: string) {
  return strategyWithAccess(strategyId, userId);
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  if (!(await ownsStrategy(id, user.id))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const list = await prisma.hypothesis.findMany({
    where: { strategyId: id },
    include: { tests: true },
    orderBy: [{ worry: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(list);
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  if (!(await ownsStrategy(id, user.id))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid" }, { status: 400 });
  const h = await prisma.hypothesis.create({
    data: { strategyId: id, ...parsed.data },
  });
  return NextResponse.json(h, { status: 201 });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  if (!(await ownsStrategy(id, user.id))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const { id: hid, ...rest } = parsed.data;
  const existing = await prisma.hypothesis.findFirst({ where: { id: hid, strategyId: id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const updated = await prisma.hypothesis.update({ where: { id: hid }, data: rest });
  return NextResponse.json(updated);
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  if (!(await ownsStrategy(id, user.id))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const url = new URL(req.url);
  const hid = url.searchParams.get("hid");
  if (!hid) return NextResponse.json({ error: "Missing hid" }, { status: 400 });
  await prisma.hypothesis.deleteMany({ where: { id: hid, strategyId: id } });
  return NextResponse.json({ ok: true });
}
