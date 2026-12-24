import nodemailer from "nodemailer";

let tx;
// Does nothing (returns false) until SMTP_HOST is set in .env, so the app works without email.
export async function sendMail({ to, subject, text, attachments }) {
  if (!process.env.SMTP_HOST || !to) return false;
  tx ||= nodemailer.createTransport({
    host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  try {
    await tx.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text, attachments });
    return true;
  } catch (e) { console.error("Mail failed:", e.message); return false; }
}
