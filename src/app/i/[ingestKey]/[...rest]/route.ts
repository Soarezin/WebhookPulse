import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";

const MAX_BYTES = 1_000_000; // 1MB MVP

async function ingest(req: NextRequest, ingestKey: string, rest: string[]) {
  const endpoint = await prisma.endpoint.findUnique({ where: { ingestKey } });
  if (!endpoint || !endpoint.enabled) return NextResponse.json({ ok: false }, { status: 404 });

  const url = new URL(req.url);
  const headersObj = Object.fromEntries(req.headers.entries());

  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length > MAX_BYTES) {
    return NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 });
  }

  const contentType = req.headers.get("content-type") ?? null;
  let bodyText: string | null = null;
  let bodyJson: unknown | null = null;

  if (contentType?.includes("application/json") || contentType?.startsWith("text/")) {
    bodyText = buf.toString("utf8");
    if (contentType.includes("application/json")) {
      try {
        bodyJson = JSON.parse(bodyText);
      } catch {
        bodyJson = null;
      }
    }
  }

  await prisma.event.create({
    data: {
      orgId: endpoint.orgId,
      endpointId: endpoint.id,
      method: req.method,
      path: "/" + rest.join("/"),
      query: Object.fromEntries(url.searchParams.entries()),
      headers: headersObj,
      body: buf,
      bodyText,
      bodyJson,
      contentType,
      sourceIp: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: req.headers.get("user-agent"),
      sizeBytes: buf.length,
    },
  });

  return NextResponse.json({ ok: true });
}

type Ctx = { params: Promise<{ ingestKey: string; rest: string[] }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  const { ingestKey, rest } = await ctx.params;
  return ingest(req, ingestKey, rest ?? []);
}
export async function POST(req: NextRequest, ctx: Ctx) {
  const { ingestKey, rest } = await ctx.params;
  return ingest(req, ingestKey, rest ?? []);
}
export async function PUT(req: NextRequest, ctx: Ctx) {
  const { ingestKey, rest } = await ctx.params;
  return ingest(req, ingestKey, rest ?? []);
}
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { ingestKey, rest } = await ctx.params;
  return ingest(req, ingestKey, rest ?? []);
}
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const { ingestKey, rest } = await ctx.params;
  return ingest(req, ingestKey, rest ?? []);
}
