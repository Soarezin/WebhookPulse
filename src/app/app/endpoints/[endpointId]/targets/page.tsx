"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

type Target = {
  id: string;
  endpointId: string;
  name: string;
  url: string;
  enabled: boolean;
  headers: Record<string, string>;
};

export default function TargetsPage() {
  const params = useParams<{ endpointId: string }>();
  const endpointId = params.endpointId;

  const [targets, setTargets] = useState<Target[]>([]);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch(`/api/replay-targets?endpointId=${endpointId}`);
    if (!res.ok) {
      setError("Failed to load targets");
      return;
    }
    const j = await res.json();
    setTargets(j.targets ?? []);
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpointId]);

  async function create() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/replay-targets", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ endpointId, name, url }),
      });
      if (!res.ok) throw new Error("Failed to create target");
      setName("");
      setUrl("");
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Replay targets</h1>
        <p className="mt-1 text-sm text-zinc-600">Where replays will be sent.</p>
      </div>

      <div className="rounded-xl border bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Name</label>
            <input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium">URL</label>
            <input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://api.example.com/webhooks" />
          </div>
        </div>
        <div className="mt-3">
          <button className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50" disabled={loading || name.trim().length < 2 || url.trim().length < 8} onClick={create}>
            {loading ? "Creating…" : "Create target"}
          </button>
        </div>
        {error ? <div className="mt-3 text-sm text-red-600">{error}</div> : null}
      </div>

      <div className="rounded-xl border bg-white">
        <div className="border-b px-4 py-3 text-sm font-medium">Targets</div>
        <div className="divide-y">
          {targets.length === 0 ? (
            <div className="p-4 text-sm text-zinc-600">No targets yet.</div>
          ) : (
            targets.map((t) => (
              <div key={t.id} className="px-4 py-3">
                <div className="text-sm font-medium">{t.name}</div>
                <div className="mt-1 text-xs text-zinc-500">{t.url}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
