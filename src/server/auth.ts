import type { NextAuthOptions } from "next-auth";
import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";

import { prisma } from "@/server/db";
import { env } from "@/env";

const isDev = process.env.NODE_ENV === "development";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: { strategy: "database" },
  secret: env.NEXTAUTH_SECRET,
  providers: [
    // Dev-only: lets you sign in without OAuth keys.
    ...(isDev
      ? [
          CredentialsProvider({
            name: "Dev Login",
            credentials: {},
            async authorize() {
              const email = "dev@local";
              const user = await prisma.user.upsert({
                where: { email },
                update: { name: "Dev User" },
                create: { email, name: "Dev User" },
              });
              return user;
            },
          }),
        ]
      : []),

    GoogleProvider({
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  callbacks: {
    // On first sign-in, ensure the user has an org.
    async signIn({ user }) {
      if (!user.id) return false;
      const membership = await prisma.membership.findFirst({ where: { userId: user.id } });
      if (!membership) {
        const orgName = user.name ? `${user.name}'s Workspace` : "My Workspace";
        await prisma.org.create({
          data: {
            name: orgName,
            memberships: { create: { userId: user.id, role: "owner" } },
          },
        });
      }
      return true;
    },
    async session({ session, user }) {
      // attach user id
      if (session.user) {
        // @ts-expect-error - augmenting
        session.user.id = user.id;
      }
      return session;
    },
  },
};

export const authHandler = NextAuth(authOptions);
