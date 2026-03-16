import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { requireOrgId, requireSession } from "@/server/require";
import { z } from "zod";

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const orgId = await requireOrgId(session.user.id);
  const { id } = await ctx.params;

  const endpoint = await prisma.endpoint.findFirst({
    where: { id, orgId },
    select: { id: true, name: true, slug: true, ingestKey: true, enabled: true, createdAt: true },
  });

  if (!endpoint) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ endpoint });
}

const PatchSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  enabled: z.boolean().optional(),
});

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const orgId = await requireOrgId(session.user.id);
  const { id } = await ctx.params;
  const input = PatchSchema.parse(await req.json());

  const updated = await prisma.endpoint.updateMany({
    where: { id, orgId },
    data: input,
  });

  if (updated.count === 0) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const endpoint = await prisma.endpoint.findFirst({
    where: { id, orgId },
    select: { id: true, name: true, slug: true, enabled: true },
  });

  return NextResponse.json({ endpoint });
}
