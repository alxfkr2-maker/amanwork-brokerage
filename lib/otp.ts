import crypto from "crypto";
import nodemailer from "nodemailer";

export function generateOtpCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtpCode(
  target: string,
  purpose: string,
  code: string
): string {
  const salt = process.env.AUTH_SECRET || "amanwork_otp_salt";
  return crypto
    .createHmac("sha256", salt)
    .update(`${target}:${purpose}:${code}`)
    .digest("hex");
}

export async function sendOtpMessage(params: {
  target: string;
  channel: "SMS" | "EMAIL";
  code: string;
  purpose: "REGISTER" | "RESET_PASSWORD";
}): Promise<{ mode: "live" | "demo"; demoCode?: string }> {
  const { target, channel, code, purpose } = params;
  const allowDemo =
    process.env.NODE_ENV !== "production" ||
    process.env.ALLOW_DEMO_OTP === "true";

  const subject =
    purpose === "REGISTER"
      ? "AmanWork Account Verification Code"
      : "AmanWork Password Reset Code";

  const text =
    purpose === "REGISTER"
      ? `Your AmanWork verification code is: ${code}. Valid for 10 minutes.`
      : `Your AmanWork password reset code is: ${code}. Valid for 10 minutes.`;

  if (channel === "EMAIL") {
    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;

    if (!emailUser || !emailPass) {
      if (!allowDemo) {
        throw new Error(
          "Email OTP provider is not configured on the server."
        );
      }
      return { mode: "demo", demoCode: code };
    }

    const transporter = process.env.SMTP_HOST
      ? nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: process.env.SMTP_SECURE === "true",
          auth: { user: emailUser, pass: emailPass },
        })
      : nodemailer.createTransport({
          service: "gmail",
          auth: { user: emailUser, pass: emailPass },
        });

    await transporter.sendMail({
      from: `"AmanWork Verification" <${emailUser}>`,
      to: target,
      subject,
      text,
      html: `
        <div style="font-family: sans-serif; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; max-width: 480px;">
          <h2 style="color: #059669; margin: 0 0 12px;">AmanWork Verification</h2>
          <p style="color: #334155; font-size: 14px;">${text}</p>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 20px 0; color: #0f172a; background: #f8fafc; padding: 14px; text-align: center; border-radius: 10px;">
            ${code}
          </div>
          <p style="font-size: 12px; color: #64748b;">Never share this code with anyone. If you did not request this, please ignore this email.</p>
        </div>
      `,
    });

    return { mode: "live" };
  }

  // SMS channel via AfroMessage
  const token = process.env.AFROMESSAGE_TOKEN;
  const sender = process.env.AFROMESSAGE_SENDER_ID;

  if (!token) {
    if (!allowDemo) {
      throw new Error(
        "SMS OTP provider (AfroMessage) is not configured. Please use Email OTP."
      );
    }
    return { mode: "demo", demoCode: code };
  }

  const res = await fetch("https://api.afromessage.com/api/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      to: target,
      message: text,
      ...(sender ? { sender } : {}),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error("AfroMessage SMS error:", errText);
    throw new Error("Failed to send SMS via AfroMessage.");
  }

  return { mode: "live" };
}
