import { Resend } from "resend";
import { env } from "@/env";

export async function sendAlertEmail(to: string, subject: string, text: string) {
  const resend = new Resend(env.RESEND_API_KEY);
  await resend.emails.send({
    from: env.ALERT_FROM_EMAIL,
    to,
    subject,
    text,
  });
}
