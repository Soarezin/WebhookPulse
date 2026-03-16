import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db";
import { requireOrgId, requireSession } from "@/server/require";

export async function GET(req: Request) {
  const session = await requireSession();
  const orgId = await requireOrgId(session.user.id);

  const { searchParams } = new URL(req.url);
  const endpointId = searchParams.get("endpointId");

  const rules = await prisma.alertRule.findMany({
    where: { orgId, ...(endpointId ? { endpointId } : {}) },
    orderBy: { createdAt: "desc" },
    select: { id: true, endpointId: true, kind: true, config: true, onReplayFail: true, enabled: true },
  });

  return NextResponse.json({ rules });
}

const CreateSchema = z.object({
  endpointId: z.string().uuid().optional(),
  kind: z.enum(["email"]),
  config: z.object({ toEmail: z.string().email() }),
  onReplayFail: z.boolean().optional(),
  enabled: z.boolean().optional(),
});

export async function POST(req: Request) {
  const session = await requireSession();
  const orgId = await requireOrgId(session.user.id);

  const input = CreateSchema.parse(await req.json());

  if (input.endpointId) {
    const ep = await prisma.endpoint.findFirst({ where: { id: input.endpointId, orgId }, select: { id: true } });
    if (!ep) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const rule = await prisma.alertRule.create({
    data: {
      orgId,
      endpointId: input.endpointId,
      kind: input.kind,
      config: input.config,
      onReplayFail: input.onReplayFail ?? true,
      enabled: input.enabled ?? true,
    },
    select: { id: true, endpointId: true, kind: true, config: true, onReplayFail: true, enabled: true },
  });

  return NextResponse.json({ rule }, { status: 201 });
}
