import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db";
import { requireOrgId, requireSession } from "@/server/require";

export async function GET(req: Request) {
  const session = await requireSession();
  const orgId = await requireOrgId(session.user.id);

  const { searchParams } = new URL(req.url);
  const endpointId = searchParams.get("endpointId");

  const targets = await prisma.replayTarget.findMany({
    where: { orgId, ...(endpointId ? { endpointId } : {}) },
    orderBy: { createdAt: "desc" },
    select: { id: true, endpointId: true, name: true, url: true, enabled: true, headers: true },
  });

  return NextResponse.json({ targets });
}

const CreateSchema = z.object({
  endpointId: z.string().uuid(),
  name: z.string().min(2).max(60),
  url: z.string().url(),
  headers: z.record(z.string()).optional(),
});

export async function POST(req: Request) {
  const session = await requireSession();
  const orgId = await requireOrgId(session.user.id);

  const input = CreateSchema.parse(await req.json());

  // ensure endpoint belongs to org
  const ep = await prisma.endpoint.findFirst({ where: { id: input.endpointId, orgId }, select: { id: true } });
  if (!ep) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const target = await prisma.replayTarget.create({
    data: {
      orgId,
      endpointId: input.endpointId,
      name: input.name,
      url: input.url,
      headers: input.headers ?? {},
    },
    select: { id: true, endpointId: true, name: true, url: true, enabled: true, headers: true },
  });

  return NextResponse.json({ target }, { status: 201 });
}
