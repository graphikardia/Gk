import "server-only";

/** Optional e-mail alert for new enquiries. Active only when SMTP_* variables are set on the server. */
export async function notify(subject: string, text: string): Promise<boolean> {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, NOTIFY_TO } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return false;
  try {
    const nodemailer = await import("nodemailer");
    const t = nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT || 465), secure: Number(SMTP_PORT || 465) === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
    await t.sendMail({ from: `Website <${SMTP_USER}>`, to: NOTIFY_TO || "hello@graphikardia.com", subject, text });
    return true;
  } catch (e) {
    console.error("notify failed", e);
    return false;
  }
}
