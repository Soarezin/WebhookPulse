# WebhookPulse (MVP)

Webhook monitoring: ingest endpoint → event inbox → inspect payload → replay → alert on failure.

## What’s in the MVP
- Google sign-in via Auth.js/NextAuth (and a **Dev Login** credentials provider in development only)
- Create endpoints (each endpoint gets an `ingestKey`)
- Public ingest route: `POST /i/:ingestKey/*` (captures headers + body)
- Inbox UI per endpoint + event detail view
- Replay targets + replay job queue
- Replay worker (DB polling)
- Email alerts via Resend on replay failures (1 email per workspace for now)

## Local dev (recommended)
1) Create `.env` from `.env.example`
2) Point `DATABASE_URL` to your Postgres (Supabase or local)
3) Run Prisma:

```bash
pnpm prisma:migrate
```

4) Start the app:

```bash
pnpm dev
```

5) Start the worker in another terminal:

```bash
pnpm worker:replay
```

### Dev login
In `development`, you’ll see a **Dev sign in** button. This signs in using a dev-only credentials provider.

## Deploy (Vercel + Supabase)
- Vercel runs the Next.js app (UI + API + ingest routes)
- Supabase provides Postgres
- Worker: run as a separate Node process (Render/Fly.io/VPS). (Vercel isn’t ideal for long-running workers.)

### Required env vars
- `DATABASE_URL`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `RESEND_API_KEY`
- `ALERT_FROM_EMAIL`

## Notes / TODO
- Alert rules edit/delete UI
- Tie replay targets strictly to endpoint in UI
- Retention / cleanup job
- Payload redaction
