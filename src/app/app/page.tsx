import Link from "next/link";

export default function AppHome() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Dashboard</h1>
      <p className="text-sm text-zinc-600">
        Start by creating an endpoint. Send any webhook to its ingest URL and you’ll see events show
        up in the inbox.
      </p>
      <div className="flex gap-3">
        <Link className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white" href="/app/endpoints">
          Go to endpoints
        </Link>
      </div>
    </div>
  );
}
