import "server-only";

import { Resend } from "resend";
import { createAdminClient, hasAdminKey } from "@/lib/supabase/admin";

function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildWarmEmailHtml({
  heading,
  body,
  ctaLabel,
  ctaHref,
}: {
  heading: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
}): string {
  const safeHeading = escapeHtml(heading);
  const safeBody = escapeHtml(body);
  const safeCta = escapeHtml(ctaLabel);
  const safeHref = escapeHtml(ctaHref);

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeHeading}</title>
  </head>
  <body style="margin:0;padding:32px 16px;background-color:#FAF8F5;color:#242926;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;">
      <tr>
        <td style="padding-bottom:20px;text-align:center;">
          <span style="font-family:Georgia,serif;font-size:24px;font-weight:600;color:#242926;letter-spacing:-0.2px;">WeWon</span>
        </td>
      </tr>
      <tr>
        <td style="background-color:#FFFFFF;border:1px solid #E8E4DC;border-radius:16px;padding:32px;">
          <h1 style="margin:0 0 12px 0;font-family:Georgia,serif;font-size:22px;line-height:28px;font-weight:600;color:#242926;">
            ${safeHeading}
          </h1>
          <p style="margin:0 0 24px 0;font-size:15px;line-height:23px;color:#5E6862;">
            ${safeBody}
          </p>
          <a href="${safeHref}" style="display:inline-block;background-color:#4F7A65;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:9999px;">
            ${safeCta}
          </a>
        </td>
      </tr>
      <tr>
        <td style="padding-top:20px;text-align:center;font-size:12px;line-height:18px;color:#5E6862;">
          <p style="margin:0 0 6px 0;">
            For your privacy, WeWon emails never include private challenge details or chat messages.
          </p>
          <p style="margin:0;">
            WeWon is a peer-to-peer support community, not a substitute for professional medical or mental health care.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/**
 * Looks up recipient email strictly inside server-only admin context and sends
 * an alias-only notification email via Resend. Never logs or returns email PII.
 * Gracefully no-ops when RESEND_API_KEY or admin key is unset.
 */
async function sendAliasNotificationEmail({
  recipientUserId,
  subject,
  heading,
  body,
  ctaLabel,
  roomId,
}: {
  recipientUserId: string;
  subject: string;
  heading: string;
  body: string;
  ctaLabel: string;
  roomId: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[WeWon email] RESEND_API_KEY not configured; skipping email notification.");
    return false;
  }

  if (!hasAdminKey()) {
    console.warn("[WeWon email] Supabase admin key not configured; skipping email notification.");
    return false;
  }

  try {
    const admin = createAdminClient();

    // Respect recipient's opt-out setting.
    const { data: profile } = await admin
      .from("profiles")
      .select("email_notifications_enabled")
      .eq("id", recipientUserId)
      .maybeSingle();

    if (profile && profile.email_notifications_enabled === false) {
      return false;
    }

    const { data: authData, error: authError } =
      await admin.auth.admin.getUserById(recipientUserId);

    const recipientEmail = authData?.user?.email;
    if (authError || !recipientEmail) {
      return false;
    }

    const from =
      process.env.RESEND_FROM_EMAIL?.trim() || "WeWon <onboarding@resend.dev>";
    const roomUrl = `${getSiteUrl()}/rooms/${roomId}`;

    const resend = new Resend(apiKey);
    const { error: sendError } = await resend.emails.send({
      from,
      to: recipientEmail,
      subject,
      html: buildWarmEmailHtml({
        heading,
        body,
        ctaLabel,
        ctaHref: roomUrl,
      }),
    });

    if (sendError) {
      console.warn("[WeWon email] Resend returned an error; email skipped.");
      return false;
    }

    return true;
  } catch {
    console.warn("[WeWon email] Failed to dispatch notification; continuing safely.");
    return false;
  }
}

export async function sendMatchEmail({
  recipientUserId,
  partnerAlias,
  roomId,
}: {
  recipientUserId: string;
  partnerAlias: string;
  roomId: string;
}): Promise<boolean> {
  return sendAliasNotificationEmail({
    recipientUserId,
    subject: `${partnerAlias} joined your WeWon challenge`,
    heading: "You have a new peer partner",
    body: `${partnerAlias} joined your challenge and opened a private 1-on-1 room with you. Step in when you are ready to break things into small, doable steps together.`,
    ctaLabel: "Open Private Room",
    roomId,
  });
}

export async function sendNewMessageEmail({
  recipientUserId,
  partnerAlias,
  roomId,
}: {
  recipientUserId: string;
  partnerAlias: string;
  roomId: string;
}): Promise<boolean> {
  return sendAliasNotificationEmail({
    recipientUserId,
    subject: `New message from ${partnerAlias} on WeWon`,
    heading: `${partnerAlias} left you a note`,
    body: `There is a new message waiting in your private 1-on-1 room with ${partnerAlias}. Take your time and reply whenever you feel ready.`,
    ctaLabel: "View Room",
    roomId,
  });
}

export async function sendNudgeEmail({
  recipientUserId,
  partnerAlias,
  roomId,
}: {
  recipientUserId: string;
  partnerAlias: string;
  roomId: string;
}): Promise<boolean> {
  return sendAliasNotificationEmail({
    recipientUserId,
    subject: `A gentle check-in from ${partnerAlias} on WeWon`,
    heading: `${partnerAlias} is checking in`,
    body: `${partnerAlias} sent a gentle nudge in your shared WeWon room. No pressure—whenever you have a quiet moment, stop by to pick up where you left off or wrap up your round.`,
    ctaLabel: "Check In Now",
    roomId,
  });
}
