import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

async function loadOwned(id: string, userId: string) {
  const s = await prisma.strategy.findFirst({ where: { id, ownerId: userId } });
  if (!s) return null;
  return s;
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  const strategy = await prisma.strategy.findFirst({
    where: { id, ownerId: user.id },
    include: {
      choices: true,
      hypotheses: { include: { tests: true }, orderBy: { worry: "desc" } },
    },
  });
  if (!strategy) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(strategy);
}

const patchSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().max(2000).optional(),
  status: z.enum(["draft", "live", "archived"]).optional(),
});

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  const owned = await loadOwned(id, user.id);
  if (!owned) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const updated = await prisma.strategy.update({ where: { id }, data: parsed.data });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await ctx.params;
  const owned = await loadOwned(id, user.id);
  if (!owned) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.strategy.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
