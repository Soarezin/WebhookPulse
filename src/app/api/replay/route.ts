import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db";
import { requireOrgId, requireSession } from "@/server/require";

const CreateSchema = z.object({
  eventId: z.string().uuid(),
  targetId: z.string().uuid(),
});

export async function POST(req: Request) {
  const session = await requireSession();
  const orgId = await requireOrgId(session.user.id);
  const input = CreateSchema.parse(await req.json());

  const event = await prisma.event.findFirst({ where: { id: input.eventId, orgId }, select: { id: true } });
  if (!event) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const target = await prisma.replayTarget.findFirst({ where: { id: input.targetId, orgId }, select: { id: true } });
  if (!target) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const job = await prisma.replayJob.create({
    data: {
      orgId,
      eventId: input.eventId,
      targetId: input.targetId,
      status: "queued",
      nextRunAt: new Date(),
    },
    select: { id: true, status: true, attempts: true, createdAt: true },
  });

  return NextResponse.json({ job }, { status: 201 });
}
