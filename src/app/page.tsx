import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <div className="rounded-2xl border bg-white p-10">
          <p className="text-sm font-medium text-zinc-500">WebhookPulse</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Webhook monitoring, alerts, and replay.
          </h1>
          <p className="mt-3 max-w-2xl text-zinc-600">
            Capture webhook requests in a clean inbox, inspect payloads/headers, and replay safely to
            your destination.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white"
              href="/app"
            >
              Open app
            </Link>
            <Link
              className="rounded-lg border px-4 py-2 text-sm font-medium"
              href="/docs"
            >
              Docs
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <Feature title="Inbox" desc="See every request with search and filters." />
            <Feature title="Alerts" desc="Get notified when deliveries fail or go quiet." />
            <Feature title="Replay" desc="Resend captured events after you fix the bug." />
          </div>
        </div>
      </div>
    </div>
  );
}

function Feature({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="rounded-xl border p-4">
      <div className="text-sm font-semibold">{title}</div>
      <div className="mt-1 text-sm text-zinc-600">{desc}</div>
    </div>
  );
}
