import nodemailer from "nodemailer";

export type EmailPayload = {
  to: string;
  subject: string;
  html: string;
};

function createTransport() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

const FROM =
  process.env.SMTP_FROM ||
  `Vayu Drifters <${process.env.SMTP_USER || "noreply@vayudrifters.in"}>`;

/**
 * Sends an email. If SMTP is not configured, logs to console and returns
 * a mock success so the portal stays functional without an SMTP server.
 */
export async function sendMail(payload: EmailPayload): Promise<{ sent: boolean; log: string }> {
  const transport = createTransport();
  const timestamp = new Date().toISOString();

  if (!transport) {
    const log = `[${timestamp}] SMTP not configured — email to ${payload.to} not sent (subject: ${payload.subject})`;
    console.warn(log);
    return { sent: false, log };
  }

  try {
    await transport.sendMail({
      from: FROM,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
    });
    const log = `[${timestamp}] Email sent to ${payload.to} — ${payload.subject}`;
    return { sent: true, log };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const log = `[${timestamp}] Email failed to ${payload.to} — ${msg}`;
    console.error(log);
    return { sent: false, log };
  }
}

// ── Email templates ──────────────────────────────────────────────────────────

export function applicationConfirmationHtml(name: string, division: string, subTeam: string) {
  return `
<div style="font-family:sans-serif;background:#000;color:#fff;padding:32px;max-width:560px">
  <div style="color:#FF4F00;font-weight:900;font-size:1.1rem;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:16px">
    Vayu Drifters Racing
  </div>
  <h2 style="margin:0 0 12px">Application Received</h2>
  <p>Hi <strong>${name}</strong>,</p>
  <p>We have received your application for <strong>${division} — ${subTeam}</strong>. Our team will review it shortly.</p>
  <p>You will receive another email once your application status is updated.</p>
  <p style="margin-top:24px;color:#666;font-size:0.85rem">— Vayu Drifters Recruitment Team</p>
</div>`;
}

export function applicationStatusHtml(name: string, status: string, division: string) {
  const statusColor: Record<string, string> = {
    SHORTLISTED: "#60a5fa",
    SELECTED: "#34d399",
    REJECTED: "#f87171",
    APPLIED: "#a3a3a3",
  };
  const statusMsg: Record<string, string> = {
    SHORTLISTED: "Congratulations! You have been shortlisted for the next round.",
    SELECTED: "Congratulations! You have been selected to join the team.",
    REJECTED: "Thank you for your interest. Unfortunately, we will not be moving forward with your application at this time.",
    APPLIED: "Your application is under review.",
  };
  const color = statusColor[status] ?? "#FF4F00";
  const message = statusMsg[status] ?? `Your application status has been updated to ${status}.`;

  return `
<div style="font-family:sans-serif;background:#000;color:#fff;padding:32px;max-width:560px">
  <div style="color:#FF4F00;font-weight:900;font-size:1.1rem;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:16px">
    Vayu Drifters Racing
  </div>
  <h2 style="margin:0 0 12px">Application Update — <span style="color:${color}">${status}</span></h2>
  <p>Hi <strong>${name}</strong>,</p>
  <p>Your application for <strong>${division}</strong>: ${message}</p>
  <p style="margin-top:24px;color:#666;font-size:0.85rem">— Vayu Drifters Recruitment Team</p>
</div>`;
}
