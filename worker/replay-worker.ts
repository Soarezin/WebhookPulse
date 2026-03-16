import "dotenv/config";
import { prisma } from "@/server/db";
import { sendAlertEmail } from "@/server/alerting";

const POLL_MS = 1000;

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function claimJob() {
  return prisma.$transaction(async (tx) => {
    const job = await tx.replayJob.findFirst({
      where: { status: "queued", nextRunAt: { lte: new Date() } },
      orderBy: { nextRunAt: "asc" },
    });

    if (!job) return null;

    return tx.replayJob.update({
      where: { id: job.id },
      data: { status: "running", attempts: { increment: 1 } },
    });
  });
}

function backoff(attempt: number) {
  const seconds = Math.min(60, Math.pow(2, attempt));
  return new Date(Date.now() + seconds * 1000);
}

function sanitizeHeaders(headers: unknown) {
  const blocked = new Set(["host", "content-length", "connection"]);
  const out: Record<string, string> = {};
  const h = (headers && typeof headers === "object") ? (headers as Record<string, unknown>) : {};
  for (const [k, v] of Object.entries(h)) {
    if (blocked.has(String(k).toLowerCase())) continue;
    if (typeof v === "string") out[k] = v;
  }
  return out;
}

async function maybeAlertReplayFailure(orgId: string, eventId: string, targetUrl: string, status: number | null, responseText: string) {
  const rules = await prisma.alertRule.findMany({
    where: { orgId, enabled: true, kind: "email", onReplayFail: true },
    select: { config: true },
  });

  const toEmails = rules
    .map((r) => (r.config as { toEmail?: string })?.toEmail)
    .filter((x): x is string => Boolean(x));

  if (toEmails.length === 0) return;

  const subject = `WebhookPulse: replay failed (${status ?? "error"})`;
  const text = [
    `Replay failed`,
    `Event: ${eventId}`,
    `Target: ${targetUrl}`,
    status ? `Status: ${status}` : null,
    responseText ? `Response (truncated):\n${responseText.slice(0, 2000)}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  // Best-effort: don’t crash worker on email errors.
  await Promise.all(
    Array.from(new Set(toEmails)).map((to) =>
      sendAlertEmail(to, subject, text).catch(() => null)
    )
  );
}

async function runOnce() {
  const job = await claimJob();
  if (!job) return false;

  const event = await prisma.event.findUnique({ where: { id: job.eventId } });
  const target = await prisma.replayTarget.findUnique({ where: { id: job.targetId } });

  if (!event || !target || !target.enabled) {
    await prisma.replayJob.update({
      where: { id: job.id },
      data: { status: "failed", lastError: "missing_event_or_target" },
    });
    return true;
  }

  try {
    const res = await fetch(target.url, {
      method: event.method,
      headers: {
        ...sanitizeHeaders(event.headers),
        ...((target.headers && typeof target.headers === "object")
          ? (target.headers as Record<string, string>)
          : {}),
        "X-WebhookPulse-Replay": "1",
        "X-WebhookPulse-Event-Id": event.id,
      },
      body: event.body ?? (event.bodyText ? Buffer.from(event.bodyText, "utf8") : undefined),
      redirect: "manual",
    });

    const text = await res.text().catch(() => "");

    await prisma.replayJob.update({
      where: { id: job.id },
      data: {
        status: res.ok ? "succeeded" : "failed",
        lastStatus: res.status,
        lastResponse: text.slice(0, 10_000),
        nextRunAt: res.ok ? new Date() : backoff(job.attempts),
      },
    });

    if (!res.ok) {
      await maybeAlertReplayFailure(job.orgId, event.id, target.url, res.status, text);
    }
  } catch (e: unknown) {
    const attempts = job.attempts;
    const isExhausted = attempts >= job.maxAttempts;
    await prisma.replayJob.update({
      where: { id: job.id },
      data: {
        status: isExhausted ? "failed" : "queued",
        lastError: e instanceof Error ? e.message : String(e),
        nextRunAt: backoff(attempts),
      },
    });
  }

  return true;
}

async function main() {
  while (true) {
    const didWork = await runOnce();
    if (!didWork) await sleep(POLL_MS);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
