import { env, integrationStatus } from "../config/env.js";

/**
 * External notification adapters (Resend Email + Twilio SMS).
 * Privacy rule: NEVER include victim names, abuse descriptions, or private
 * message bodies in external email or SMS previews.
 */
export async function sendExternalEmail(
  toEmail: string,
  subject: string,
  discreetBody: string
): Promise<"delivered" | "unavailable_unconfigured" | "failed"> {
  if (!integrationStatus.emailConfigured) {
    return "unavailable_unconfigured";
  }
  try {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [toEmail],
        subject,
        text: discreetBody,
      }),
    });
    return resp.ok ? "delivered" : "failed";
  } catch {
    return "failed";
  }
}

export async function sendExternalSms(
  toPhone: string,
  discreetBody: string
): Promise<"delivered" | "unavailable_unconfigured" | "failed"> {
  if (!integrationStatus.smsConfigured) {
    return "unavailable_unconfigured";
  }
  try {
    const auth = Buffer.from(
      `${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`
    ).toString("base64");
    const params = new URLSearchParams({
      From: env.TWILIO_FROM_NUMBER,
      To: toPhone,
      Body: discreetBody,
    });
    const resp = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.TWILIO_ACCOUNT_SID)}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      }
    );
    return resp.ok ? "delivered" : "failed";
  } catch {
    return "failed";
  }
}
