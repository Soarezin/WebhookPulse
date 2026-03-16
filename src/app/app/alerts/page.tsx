"use client";

import { useEffect, useState } from "react";

type Rule = {
  id: string;
  kind: "email";
  config: { toEmail: string };
  enabled: boolean;
  onReplayFail: boolean;
};

export default function AlertsPage() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function load() {
    setError(null);
    setStatus(null);
    const res = await fetch("/api/alert-rules");
    if (!res.ok) {
      setError("Failed to load alert rules");
      return;
    }
    const j = await res.json();
    const items = (j.rules ?? []) as Rule[];
    setRules(items);
    const existing = items.find((r) => r.kind === "email");
    if (existing?.config?.toEmail) setEmail(existing.config.toEmail);
  }

  useEffect(() => {
    void load();
  }, []);

  async function save() {
    setLoading(true);
    setError(null);
    setStatus(null);

    try {
      // MVP: create a new rule if none exists.
      if (rules.some((r) => r.kind === "email")) {
        setStatus("Email already set (edit UI coming soon).")
        return;
      }

      const res = await fetch("/api/alert-rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "email", config: { toEmail: email }, onReplayFail: true, enabled: true }),
      });
      if (!res.ok) throw new Error("Failed to save alert rule");
      setStatus("Saved.");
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
        <h1 className="text-xl font-semibold">Alerts</h1>
        <p className="mt-1 text-sm text-zinc-600">Get notified when a replay fails.</p>
      </div>

      <div className="rounded-xl border bg-white p-4">
        <label className="text-sm font-medium">Alert email</label>
        <input
          className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
        />
        <div className="mt-3">
          <button
            className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            disabled={loading || email.trim().length < 5}
            onClick={save}
          >
            {loading ? "Saving…" : "Save"}
          </button>
        </div>
        {error ? <div className="mt-3 text-sm text-red-600">{error}</div> : null}
        {status ? <div className="mt-3 text-sm text-green-700">{status}</div> : null}
      </div>

      <div className="rounded-xl border bg-white">
        <div className="border-b px-4 py-3 text-sm font-medium">Current rules</div>
        <div className="divide-y">
          {rules.length === 0 ? (
            <div className="p-4 text-sm text-zinc-600">No alert rules yet.</div>
          ) : (
            rules.map((r) => (
              <div key={r.id} className="px-4 py-3">
                <div className="text-sm font-medium">Email → {r.config.toEmail}</div>
                <div className="mt-1 text-xs text-zinc-500">On replay failure: {r.onReplayFail ? "on" : "off"}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
