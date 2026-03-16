"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Endpoint = {
  id: string;
  name: string;
  slug: string;
  enabled: boolean;
  createdAt: string;
};

export default function EndpointsPage() {
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    const res = await fetch("/api/endpoints");
    if (!res.ok) {
      setError("Sign in to view endpoints.");
      return;
    }
    const data = await res.json();
    setEndpoints(data.endpoints ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function createEndpoint() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/endpoints", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error ?? "Failed to create endpoint");
      }
      setName("");
      await load();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Endpoints</h1>
        <p className="mt-1 text-sm text-zinc-600">Create an ingest URL and start receiving events.</p>
      </div>

      <div className="rounded-xl border bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="text-sm font-medium">Endpoint name</label>
            <input
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Stripe (prod)"
            />
          </div>
          <button
            className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            onClick={createEndpoint}
            disabled={loading || name.trim().length < 2}
          >
            {loading ? "Creating…" : "Create endpoint"}
          </button>
        </div>
        {error ? <div className="mt-3 text-sm text-red-600">{error}</div> : null}
      </div>

      <div className="rounded-xl border bg-white">
        <div className="border-b px-4 py-3 text-sm font-medium">Your endpoints</div>
        <div className="divide-y">
          {endpoints.length === 0 ? (
            <div className="p-4 text-sm text-zinc-600">No endpoints yet.</div>
          ) : (
            endpoints.map((ep) => (
              <div key={ep.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <div className="text-sm font-medium">{ep.name}</div>
                  <div className="text-xs text-zinc-500">{ep.enabled ? "Enabled" : "Disabled"}</div>
                </div>
                <Link
                  className="rounded-lg border px-3 py-2 text-sm font-medium"
                  href={`/app/endpoints/${ep.id}`}
                >
                  Open
                </Link>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
