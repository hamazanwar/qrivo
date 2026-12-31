import nodemailer from "nodemailer";

export async function sendResetOtp(email, otp) {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE) === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: email,
    subject: "Your QRIVO password reset code",
    text: `Your QRIVO password reset code is ${otp}. It expires in 5 minutes. If you did not request this, ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto"><h2>QRIVO password reset</h2><p>Use this one-time code to reset your password:</p><div style="font-size:32px;font-weight:bold;letter-spacing:8px;padding:18px;background:#f2f2f2;text-align:center">${otp}</div><p>This code expires in 5 minutes. If you did not request this, ignore this email.</p></div>`,
  });
}
