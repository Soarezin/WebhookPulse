import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { requireOrgId, requireSession } from "@/server/require";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const orgId = await requireOrgId(session.user.id);
  const { id: endpointId } = await ctx.params;

  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor");
  const take = Math.min(Number(searchParams.get("take") ?? 50), 100);

  const q = searchParams.get("q")?.trim();

  const where: {
    endpointId: string;
    orgId: string;
    OR?: Array<{ bodyText?: { contains: string; mode: "insensitive" }; path?: { contains: string; mode: "insensitive" } }>;
  } = { endpointId, orgId };
  if (q) {
    where.OR = [
      { bodyText: { contains: q, mode: "insensitive" } },
      { path: { contains: q, mode: "insensitive" } },
    ];
  }

  const events = await prisma.event.findMany({
    where,
    orderBy: { receivedAt: "desc" },
    take: take + 1,
    ...(cursor
      ? {
          cursor: { id: cursor },
          skip: 1,
        }
      : {}),
    select: {
      id: true,
      receivedAt: true,
      method: true,
      path: true,
      contentType: true,
      sizeBytes: true,
    },
  });

  const hasMore = events.length > take;
  const items = hasMore ? events.slice(0, take) : events;
  const nextCursor = hasMore ? items[items.length - 1]?.id : null;

  return NextResponse.json({ events: items, nextCursor });
}
