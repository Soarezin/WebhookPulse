import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { requireOrgId, requireSession } from "@/server/require";

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const orgId = await requireOrgId(session.user.id);
  const { id } = await ctx.params;

  const event = await prisma.event.findFirst({
    where: { id, orgId },
    select: {
      id: true,
      endpointId: true,
      receivedAt: true,
      method: true,
      path: true,
      query: true,
      headers: true,
      bodyText: true,
      bodyJson: true,
      contentType: true,
      sourceIp: true,
      userAgent: true,
      sizeBytes: true,
    },
  });

  if (!event) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ event });
}
