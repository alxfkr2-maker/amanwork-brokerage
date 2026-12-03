import nodemailer from "nodemailer";

export async function sendOtpMessage(params: {
  target: string;
  channel: "SMS" | "EMAIL";
  code: string;
  purpose: "REGISTER" | "RESET_PASSWORD";
}): Promise<{ mode: "live" | "demo"; demoCode?: string }> {
  const { target, channel, code, purpose } = params;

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
      return { mode: "demo", demoCode: code };
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });

    await transporter.sendMail({
      from: `"AmanWork Ethiopia" <${emailUser}>`,
      to: target,
      subject,
      text,
      html: `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #059669; margin-bottom: 8px;">AmanWork Verification</h2>
          <p>${text}</p>
          <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; margin: 16px 0; color: #0f172a;">
            ${code}
          </div>
          <p style="font-size: 12px; color: #64748b;">If you did not request this, please ignore this email.</p>
        </div>
      `,
    });

    return { mode: "live" };
  }

  // SMS channel via AfroMessage
  const token = process.env.AFROMESSAGE_TOKEN;
  const sender = process.env.AFROMESSAGE_SENDER_ID;

  if (!token) {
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