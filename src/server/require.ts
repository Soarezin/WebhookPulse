import { getServerSession } from "next-auth";
import { authOptions } from "@/server/auth";
import { prisma } from "@/server/db";

export async function requireSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) throw new Error("UNAUTHORIZED");
  return session;
}

export async function requireOrgId(userId: string) {
  const membership = await prisma.membership.findFirst({ where: { userId } });
  if (!membership) throw new Error("NO_ORG");
  return membership.orgId;
}
