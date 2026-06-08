# Trump Truth Social Market-Signal Monitor

Backend service that polls Donald Trump's Truth Social archive, stores unseen posts in SQLite, applies a cheap local market-signal prefilter, uses Gemini only on likely-relevant posts, and sends Discord/email alerts for human review.

It does not trade, does not connect to brokers, and is not financial advice.

## Features

- Polls the CNN-hosted Truth Social archive on a configurable interval.
- Stores posts, classifications, alerts, and app state in SQLite.
- First-run seeding avoids alerting the full historical archive by default.
- Optional disabled-by-default direct Truth Social fallback.
- Local keyword/ticker prefilter keeps Gemini usage down.
- Strict JSON Gemini classification with malformed-output handling.
- Discord webhook alerts and Resend email alerts, with optional SMTP fallback.
- Structured logs, graceful shutdown, retry logic, and duplicate-alert protection.
- Backfill mode for historical testing without live alert spam.

## Environment

Copy `.env.example` to `.env` and fill in the values you need.

```env
CNN_ARCHIVE_URL=https://ix.cnn.io/data/truth-social/truth_archive.json
POLL_INTERVAL_SECONDS=60

GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash-lite

DISCORD_WEBHOOK_URL=

RESEND_API_KEY=
EMAIL_FROM=
EMAIL_TO=

DATABASE_URL=file:./data/app.db

MIN_ALERT_URGENCY=medium
MIN_ALERT_CONFIDENCE=0.65
ENABLE_DIRECT_TRUTH_SOCIAL_FALLBACK=false
TRUTH_SOCIAL_ACCOUNT_ID=107780257626128497

BACKFILL_MODE=false
BACKFILL_ALERTS=false

SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
```

## Setup

1. Install Node.js 20+.
2. Copy `.env.example` to `.env`.
3. Configure Gemini, and at least one alert channel if you want live notifications.
4. Run:

```bash
npm install
npm run db:migrate
npm run dev
```

## Gemini Setup

1. Create a Gemini API key in Google AI Studio or your Google Cloud Gemini setup.
2. Set `GEMINI_API_KEY`.
3. Leave `GEMINI_MODEL=gemini-2.5-flash-lite` unless you have a reason to change latency/cost.

## Discord Webhook Setup

1. In Discord, open the target server channel settings.
2. Create an incoming webhook.
3. Put the webhook URL into `DISCORD_WEBHOOK_URL`.
4. Test with:

```bash
npm run test:discord
```

## Resend Setup

1. Create a Resend API key.
2. Verify the sender domain/address in Resend.
3. Set `RESEND_API_KEY`, `EMAIL_FROM`, and `EMAIL_TO`.
4. Test with:

```bash
npm run test:email
```

If Resend is not configured, the app can use SMTP via `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, and `SMTP_PASS`.

## First-Run Seeding

- Default behavior: if the database is empty and `BACKFILL_MODE=false`, the app stores the current archive as already seen and sends no historical alerts.
- Backfill behavior: if `BACKFILL_MODE=true`, the app processes the historical archive through the classifier.
- Safe backfill default: historical alerts are still suppressed unless `BACKFILL_ALERTS=true`.

## Running Locally

Development:

```bash
npm run dev
```

Production build:

```bash
npm run build
npm run start
```

Backfill:

```bash
npm run backfill
```

## Docker

Build and run:

```bash
docker compose up --build
```

The default SQLite path is `./data/app.db`, so `docker-compose.yml` mounts `./data` into the container.

## VPS Deployment

1. Provision a small Linux VPS with Docker or Node.js 20+.
2. Copy the project to the server.
3. Create `.env`.
4. Run `npm install`, `npm run build`, and `npm run db:migrate`, or use Docker Compose.
5. Run the service under `systemd`, `pm2`, or Docker restart policies.
6. Ensure outbound HTTPS works for CNN, Gemini, Discord, and Resend.

## Alert Thresholds

- `MIN_ALERT_URGENCY`: `low`, `medium`, or `high`
- `MIN_ALERT_CONFIDENCE`: `0.0` to `1.0`

The app alerts only when:

- `useful === true`
- `category !== irrelevant`
- urgency meets the configured minimum
- confidence meets the configured minimum

## Commands

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run db:migrate`
- `npm run backfill`
- `npm run test`
- `npm run test:classify`
- `npm run test:discord`
- `npm run test:email`

## Project Structure

```text
src/
  index.ts
  monitor.ts
  config.ts
  types.ts
  poller/
    fetchArchive.ts
    normalizePosts.ts
    directTruthSocialFallback.ts
  db/
    client.ts
    migrate.ts
    repository.ts
    schema.ts
    state.ts
  classify/
    geminiClassifier.ts
    keywordConfig.json
    parseModelJson.ts
    prefilter.ts
    prompts.ts
  alerts/
    alertPolicy.ts
    discord.ts
    email.ts
  utils/
    cleanHtml.ts
    logger.ts
    sleep.ts
  cli/
    backfill.ts
    migrate.ts
    testClassify.ts
    testDiscord.ts
    testEmail.ts
tests/
```

## Notes

- Media-only posts are stored and classified as `media_only`; OCR is intentionally excluded from v1.
- If Gemini fails, the app stores `failed_model_call` and suppresses alerts for that post.
- The direct Truth Social fallback is disabled by default and does not use proxies or bypass logic.
- This is an automated relevance monitor, not financial advice.
