"use client";

import { signIn, signOut, useSession } from "next-auth/react";

export function UserMenu() {
  const { data } = useSession();

  if (!data?.user) {
    const isDev = process.env.NODE_ENV === "development";
    return (
      <div className="flex items-center gap-2">
        {isDev ? (
          <button
            className="rounded-lg border px-3 py-2 text-sm font-medium"
            onClick={() => signIn("credentials")}
          >
            Dev sign in
          </button>
        ) : null}
        <button
          className="rounded-lg bg-black px-3 py-2 text-sm font-medium text-white"
          onClick={() => signIn("google")}
        >
          Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <div className="text-sm text-zinc-600">{data.user.email}</div>
      <button
        className="rounded-lg border px-3 py-2 text-sm font-medium"
        onClick={() => signOut()}
      >
        Sign out
      </button>
    </div>
  );
}
