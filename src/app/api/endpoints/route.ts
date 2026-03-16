import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { requireOrgId, requireSession } from "@/server/require";
import { z } from "zod";
import crypto from "crypto";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function GET() {
  const session = await requireSession();
  const orgId = await requireOrgId(session.user.id);

  const endpoints = await prisma.endpoint.findMany({
    where: { orgId },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, slug: true, enabled: true, createdAt: true, updatedAt: true },
  });

  return NextResponse.json({ endpoints });
}

const CreateSchema = z.object({
  name: z.string().min(2).max(60),
});

export async function POST(req: Request) {
  const session = await requireSession();
  const orgId = await requireOrgId(session.user.id);

  const body = await req.json();
  const input = CreateSchema.parse(body);

  const ingestKey = crypto.randomBytes(24).toString("hex");
  const slugBase = slugify(input.name) || "endpoint";
  const slug = `${slugBase}-${crypto.randomBytes(3).toString("hex")}`;

  const endpoint = await prisma.endpoint.create({
    data: {
      orgId,
      name: input.name,
      slug,
      ingestKey,
    },
    select: { id: true, name: true, slug: true, ingestKey: true },
  });

  return NextResponse.json({ endpoint }, { status: 201 });
}
