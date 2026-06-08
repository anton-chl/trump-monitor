import { config as loadEnv } from "dotenv";
import { z } from "zod";

loadEnv();

const urgencyLevels = ["low", "medium", "high"] as const;
const booleanFromEnv = z
  .union([z.boolean(), z.string().trim().toLowerCase()])
  .transform((value) => {
    if (typeof value === "boolean") {
      return value;
    }

    if (["true", "1", "yes", "on"].includes(value)) {
      return true;
    }

    if (["false", "0", "no", "off", ""].includes(value)) {
      return false;
    }

    throw new Error(`Invalid boolean value: ${value}`);
  });

const envSchema = z.object({
  CNN_ARCHIVE_URL: z.string().url().default("https://ix.cnn.io/data/truth-social/truth_archive.json"),
  POLL_INTERVAL_SECONDS: z.coerce.number().int().min(15).default(60),
  GEMINI_API_KEY: z.string().trim().optional().default(""),
  GEMINI_MODEL: z.string().trim().min(1).default("gemini-2.5-flash-lite"),
  DISCORD_WEBHOOK_URL: z.string().url().optional().or(z.literal("")).default(""),
  RESEND_API_KEY: z.string().trim().optional().default(""),
  EMAIL_FROM: z.string().email().optional().or(z.literal("")).default(""),
  EMAIL_TO: z.string().email().optional().or(z.literal("")).default(""),
  DATABASE_URL: z.string().trim().min(1).default("file:./data/app.db"),
  MIN_ALERT_URGENCY: z.enum(urgencyLevels).default("medium"),
  MIN_ALERT_CONFIDENCE: z.coerce.number().min(0).max(1).default(0.65),
  ENABLE_DIRECT_TRUTH_SOCIAL_FALLBACK: booleanFromEnv.default(false),
  TRUTH_SOCIAL_ACCOUNT_ID: z.string().trim().min(1).default("107780257626128497"),
  BACKFILL_MODE: booleanFromEnv.default(false),
  BACKFILL_ALERTS: booleanFromEnv.default(false),
  SMTP_HOST: z.string().trim().optional().default(""),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_SECURE: booleanFromEnv.default(false),
  SMTP_USER: z.string().trim().optional().default(""),
  SMTP_PASS: z.string().trim().optional().default(""),
});

const env = envSchema.parse(process.env);

const emailEnabled = Boolean(env.RESEND_API_KEY && env.EMAIL_FROM && env.EMAIL_TO);
const smtpEnabled = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && env.EMAIL_FROM && env.EMAIL_TO);

export const appConfig = {
  archiveUrl: env.CNN_ARCHIVE_URL,
  pollIntervalSeconds: env.POLL_INTERVAL_SECONDS,
  geminiApiKey: env.GEMINI_API_KEY,
  geminiModel: env.GEMINI_MODEL,
  discordWebhookUrl: env.DISCORD_WEBHOOK_URL,
  resendApiKey: env.RESEND_API_KEY,
  emailFrom: env.EMAIL_FROM,
  emailTo: env.EMAIL_TO,
  databaseUrl: env.DATABASE_URL,
  minAlertUrgency: env.MIN_ALERT_URGENCY,
  minAlertConfidence: env.MIN_ALERT_CONFIDENCE,
  enableDirectTruthSocialFallback: env.ENABLE_DIRECT_TRUTH_SOCIAL_FALLBACK,
  truthSocialAccountId: env.TRUTH_SOCIAL_ACCOUNT_ID,
  backfillMode: env.BACKFILL_MODE,
  backfillAlerts: env.BACKFILL_ALERTS,
  smtp: {
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
  emailEnabled,
  smtpEnabled,
} as const;

export type AppConfig = typeof appConfig;
export type Urgency = (typeof urgencyLevels)[number];
