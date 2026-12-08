import type { EmailMessage, Mailer } from "@/application/access";

/** Sends email through Resend's REST API (https://resend.com/docs/api-reference/emails/send-email). */
export class ResendMailer implements Mailer {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async send(message: EmailMessage): Promise<void> {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: this.from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
        ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Resend rejected the email: HTTP ${response.status} ${await response.text().catch(() => "")}`.trim());
  }
}

/** Used when Resend isn't configured (e.g. local development): logs instead of sending. */
export class LoggingMailer implements Mailer {
  async send(message: EmailMessage): Promise<void> {
    console.info(`[email not sent: RESEND_API_KEY missing] to=${message.to} subject=${message.subject}`);
  }
}
