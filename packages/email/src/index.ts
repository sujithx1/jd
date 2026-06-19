import { Resend } from "resend";
import type { NormalizedJob } from "@jd/shared";

let resendClient: Resend | null = null;

function getResend(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  if (!resendClient) resendClient = new Resend(apiKey);
  return resendClient;
}

const fromEmail = () => process.env.EMAIL_FROM ?? "noreply@example.com";

export async function sendVerificationEmail(
  to: string,
  token: string
): Promise<boolean> {
  const resend = getResend();
  const verifyUrl = `${process.env.CORS_ORIGIN ?? "http://localhost:3000"}/verify-email?token=${token}`;

  if (!resend) {
    console.log(`[email] Verification link for ${to}: ${verifyUrl}`);
    return true;
  }

  await resend.emails.send({
    from: fromEmail(),
    to,
    subject: "Verify your email",
    html: `<p>Click <a href="${verifyUrl}">here</a> to verify your email.</p>`,
  });
  return true;
}

export async function sendPasswordResetEmail(
  to: string,
  token: string
): Promise<boolean> {
  const resend = getResend();
  const resetUrl = `${process.env.CORS_ORIGIN ?? "http://localhost:3000"}/reset-password?token=${token}`;

  if (!resend) {
    console.log(`[email] Password reset link for ${to}: ${resetUrl}`);
    return true;
  }

  await resend.emails.send({
    from: fromEmail(),
    to,
    subject: "Reset your password",
    html: `<p>Click <a href="${resetUrl}">here</a> to reset your password.</p>`,
  });
  return true;
}

export async function sendJobAlertDigest(
  to: string,
  keyword: string,
  jobs: NormalizedJob[]
): Promise<boolean> {
  const resend = getResend();
  const jobList = jobs
    .slice(0, 10)
    .map(
      (j) =>
        `<li><strong>${j.title}</strong> at ${j.company} — <a href="${j.source_url}">Apply</a></li>`
    )
    .join("");

  const html = `<h2>New jobs matching "${keyword}"</h2><ul>${jobList}</ul>`;

  if (!resend) {
    console.log(`[email] Job alert for ${to}: ${jobs.length} jobs`);
    return true;
  }

  await resend.emails.send({
    from: fromEmail(),
    to,
    subject: `Job Alert: ${keyword}`,
    html,
  });
  return true;
}
