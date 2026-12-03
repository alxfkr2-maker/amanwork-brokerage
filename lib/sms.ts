export async function sendSmsOtp(
  phone: string,
  code: string,
  purpose: "REGISTER" | "RESET_PASSWORD"
): Promise<{ mode: "live" | "demo"; demoCode?: string }> {
  const token = process.env.AFROMESSAGE_TOKEN;
  const sender = process.env.AFROMESSAGE_SENDER_ID;

  const text =
    purpose === "REGISTER"
      ? `AmanWork verification code: ${code}. Valid for 10 minutes.`
      : `AmanWork password reset code: ${code}. Valid for 10 minutes.`;

  if (!token) {
    // Free Demo Mode when AFROMESSAGE_TOKEN is not yet configured
    return { mode: "demo", demoCode: code };
  }

  const res = await fetch("https://api.afromessage.com/api/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      to: phone,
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