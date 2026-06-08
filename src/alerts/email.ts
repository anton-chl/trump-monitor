import nodemailer from "nodemailer";
import { Resend } from "resend";
import { appConfig } from "../config.js";
import type { ClassificationResult, NormalizedPost } from "../types.js";

function summarizeEmailSubject(post: NormalizedPost, classification: ClassificationResult): string {
  const urgency = classification.urgency.toUpperCase();
  const target = classification.tickers[0]
    ? `$${classification.tickers[0]}${classification.sectors[0] ? ` / ${classification.sectors[0]}` : ""}`
    : classification.sectors[0] || classification.companies[0] || "Sector Policy";
  const reason = classification.reason.slice(0, 60) || post.contentClean.slice(0, 60) || "market relevance";
  return `[Trump Signal: ${urgency}] ${target} - ${reason}`;
}

export function buildEmailMessage(post: NormalizedPost, classification: ClassificationResult) {
  const subject = summarizeEmailSubject(post, classification);
  const text = [
    `Post text: ${post.contentClean || "(empty text)"}`,
    "",
    `Category: ${classification.category}`,
    `Urgency: ${classification.urgency}`,
    `Confidence: ${classification.confidence.toFixed(2)}`,
    `Tickers: ${classification.tickers.join(", ") || "-"}`,
    `Companies: ${classification.companies.join(", ") || "-"}`,
    `Sectors: ${classification.sectors.join(", ") || "-"}`,
    `Assets: ${classification.assets.join(", ") || "-"}`,
    `Market mechanism: ${classification.marketMechanism || "-"}`,
    `Reason: ${classification.reason || "-"}`,
    `Post URL: ${post.url || "-"}`,
    `Created at: ${post.createdAt}`,
    `Source: ${post.source}`,
    `Engagement: replies=${post.repliesCount}, reblogs=${post.reblogsCount}, favorites=${post.favouritesCount}`,
    "",
    "This is an automated relevance alert, not financial advice.",
  ].join("\n");

  return { subject, text };
}

export async function sendEmailAlert(post: NormalizedPost, classification: ClassificationResult): Promise<void> {
  const message = buildEmailMessage(post, classification);

  if (appConfig.resendApiKey && appConfig.emailFrom && appConfig.emailTo) {
    const resend = new Resend(appConfig.resendApiKey);
    const response = await resend.emails.send({
      from: appConfig.emailFrom,
      to: [appConfig.emailTo],
      subject: message.subject,
      text: message.text,
    });

    if (response.error) {
      throw new Error(response.error.message);
    }

    return;
  }

  if (appConfig.smtpEnabled && appConfig.emailFrom && appConfig.emailTo) {
    const transport = nodemailer.createTransport({
      host: appConfig.smtp.host,
      port: appConfig.smtp.port,
      secure: appConfig.smtp.secure,
      auth: {
        user: appConfig.smtp.user,
        pass: appConfig.smtp.pass,
      },
    });

    await transport.sendMail({
      from: appConfig.emailFrom,
      to: appConfig.emailTo,
      subject: message.subject,
      text: message.text,
    });

    return;
  }

  throw new Error("Email delivery is not configured");
}
