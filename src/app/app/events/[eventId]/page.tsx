"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

type EventDetail = {
  id: string;
  receivedAt: string;
  method: string;
  path: string;
  query: Record<string, unknown>;
  headers: Record<string, unknown>;
  bodyText: string | null;
  bodyJson: unknown | null;
  contentType: string | null;
  sourceIp: string | null;
  userAgent: string | null;
  sizeBytes: number;
};

export default function EventPage() {
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setError(null);
      const res = await fetch(`/api/events/${eventId}`);
      if (!res.ok) {
        setError("Failed to load event");
        return;
      }
      const j = await res.json();
      setEvent(j.event);
    }
    void load();
  }, [eventId]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Event</h1>
        <p className="mt-1 text-sm text-zinc-600">Inspect headers and payload.</p>
      </div>

      {error ? <div className="rounded-xl border bg-white p-4 text-sm text-red-600">{error}</div> : null}

      {event ? (
        <>
          <div className="rounded-xl border bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="grid flex-1 gap-3 sm:grid-cols-3">
              <Meta label="Received" value={new Date(event.receivedAt).toLocaleString()} />
              <Meta label="Method" value={event.method} />
              <Meta label="Path" value={event.path} />
              <Meta label="Content-Type" value={event.contentType ?? "—"} />
              <Meta label="Size" value={`${event.sizeBytes} bytes`} />
              <Meta label="Source IP" value={event.sourceIp ?? "—"} />
            </div>
              <ReplayBox eventId={event.id} />
            </div>
          </div>

          <div className="rounded-xl border bg-white">
            <div className="border-b px-4 py-3 text-sm font-medium">Body</div>
            <pre className="max-h-[520px] overflow-auto p-4 text-xs">
              {event.bodyJson ? JSON.stringify(event.bodyJson, null, 2) : event.bodyText ?? "(no body)"}
            </pre>
          </div>

          <div className="rounded-xl border bg-white">
            <div className="border-b px-4 py-3 text-sm font-medium">Headers</div>
            <pre className="max-h-[520px] overflow-auto p-4 text-xs">
              {JSON.stringify(event.headers ?? {}, null, 2)}
            </pre>
          </div>
        </>
      ) : (
        <div className="rounded-xl border bg-white p-4 text-sm text-zinc-600">Loading…</div>
      )}
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-medium text-zinc-500">{label}</div>
      <div className="mt-1 text-sm">{value}</div>
    </div>
  );
}

function ReplayBox({ eventId }: { eventId: string }) {
  const [targets, setTargets] = useState<Array<{ id: string; name: string; url: string; endpointId: string }>>([]);
  const [targetId, setTargetId] = useState<string>("");
  const [status, setStatus] = useState<string>("");

  const [eventEndpointId, setEventEndpointId] = useState<string>("");

  useEffect(() => {
    async function load() {
      const [evRes, tRes] = await Promise.all([
        fetch(`/api/events/${eventId}`),
        fetch(`/api/replay-targets`),
      ]);
      if (evRes.ok) {
        const evJson = await evRes.json();
        // endpointId isn't in the event detail response yet; fallback to empty.
        setEventEndpointId(evJson?.event?.endpointId ?? "");
      }
      if (tRes.ok) {
        const j = await tRes.json();
        setTargets(j.targets ?? []);
      }
    }
    void load();
  }, [eventId]);

  const visibleTargets = eventEndpointId
    ? targets.filter((t) => t.endpointId === eventEndpointId)
    : targets;

  async function replay() {
    setStatus("Queuing replay…");
    const res = await fetch("/api/replay", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ eventId, targetId }),
    });
    if (!res.ok) {
      setStatus("Replay failed to queue");
      return;
    }
    setStatus("Replay queued");
  }

  return (
    <div className="min-w-[260px] rounded-xl border bg-white p-3">
      <div className="text-sm font-medium">Replay</div>
      <div className="mt-2 flex gap-2">
        <select
          className="flex-1 rounded-lg border px-2 py-2 text-sm"
          value={targetId}
          onChange={(e) => setTargetId(e.target.value)}
        >
          <option value="">Select target…</option>
          {visibleTargets.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <button
          className="rounded-lg bg-black px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          disabled={!targetId}
          onClick={replay}
        >
          Replay
        </button>
      </div>
      {status ? <div className="mt-2 text-xs text-zinc-600">{status}</div> : null}
    </div>
  );
}
