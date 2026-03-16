"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

type Endpoint = {
  id: string;
  name: string;
  slug: string;
  ingestKey: string;
  enabled: boolean;
};

type EventRow = {
  id: string;
  receivedAt: string;
  method: string;
  path: string;
  contentType: string | null;
  sizeBytes: number;
};

export default function EndpointDetailPage() {
  const params = useParams<{ endpointId: string }>();
  const endpointId = params.endpointId;

  const [endpoint, setEndpoint] = useState<Endpoint | null>(null);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const ingestUrl = useMemo(() => {
    if (!endpoint?.ingestKey) return null;
    const base = typeof window !== "undefined" ? window.location.origin : "";
    return `${base}/i/${endpoint.ingestKey}/webhook`; // example path
  }, [endpoint?.ingestKey]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const epRes = await fetch(`/api/endpoints/${endpointId}`);
      if (!epRes.ok) throw new Error("Failed to load endpoint (are you signed in?)");
      const epJson = await epRes.json();
      setEndpoint(epJson.endpoint);

      const evRes = await fetch(`/api/endpoints/${endpointId}/events?q=${encodeURIComponent(q)}`);
      if (!evRes.ok) throw new Error("Failed to load events");
      const evJson = await evRes.json();
      setEvents(evJson.events ?? []);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpointId]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">{endpoint?.name ?? "Endpoint"}</h1>
        <p className="mt-1 text-sm text-zinc-600">Inbox of captured webhook requests.</p>
      </div>

      <div className="rounded-xl border bg-white p-4">
        <div className="text-sm font-medium">Ingest URL</div>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
          <code className="flex-1 overflow-x-auto rounded-lg bg-zinc-50 px-3 py-2 text-xs">
            {ingestUrl ?? "—"}
          </code>
          <button
            className="rounded-lg border px-3 py-2 text-sm font-medium"
            onClick={() => ingestUrl && navigator.clipboard.writeText(ingestUrl)}
            disabled={!ingestUrl}
          >
            Copy
          </button>
        </div>
        <div className="mt-3 text-xs text-zinc-500">
          Send any request to this URL. Example:
          <pre className="mt-2 overflow-x-auto rounded-lg bg-zinc-50 p-3 text-xs">
            {`curl -X POST '${ingestUrl ?? "<url>"}' -H 'content-type: application/json' -d '{"hello":"world"}'`}
          </pre>
        </div>
      </div>

      <div className="rounded-xl border bg-white">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="text-sm font-medium">Events</div>
            <a className="text-sm text-zinc-600 underline" href={`/app/endpoints/${endpointId}/targets`}>
              Replay targets
            </a>
          </div>
          <div className="flex items-center gap-2">
            <input
              className="w-56 rounded-lg border px-3 py-2 text-sm"
              placeholder="Search…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <button className="rounded-lg border px-3 py-2 text-sm font-medium" onClick={load}>
              Refresh
            </button>
          </div>
        </div>

        {loading ? <div className="p-4 text-sm text-zinc-600">Loading…</div> : null}
        {error ? <div className="p-4 text-sm text-red-600">{error}</div> : null}

        {!loading && !error ? (
          <div className="divide-y">
            {events.length === 0 ? (
              <div className="p-4 text-sm text-zinc-600">No events yet.</div>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="flex items-center justify-between px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs font-semibold">
                        {ev.method}
                      </span>
                      <span className="truncate text-sm">{ev.path}</span>
                    </div>
                    <div className="mt-1 text-xs text-zinc-500">
                      {new Date(ev.receivedAt).toLocaleString()} · {ev.sizeBytes} bytes
                    </div>
                  </div>
                  <a
                    className="rounded-lg border px-3 py-2 text-sm font-medium"
                    href={`/app/events/${ev.id}`}
                  >
                    View
                  </a>
                </div>
              ))
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
