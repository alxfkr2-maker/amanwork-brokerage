export const COUNTRY_CODES = [
  { code: "+251", name: "Ethiopia (+251)" },
  { code: "+1", name: "USA / Canada (+1)" },
  { code: "+44", name: "UK (+44)" },
  { code: "+971", name: "UAE (+971)" },
  { code: "+966", name: "Saudi Arabia (+966)" },
  { code: "+49", name: "Germany (+49)" },
  { code: "+254", name: "Kenya (+254)" },
  { code: "+27", name: "South Africa (+27)" },
  { code: "+61", name: "Australia (+61)" },
  { code: "+91", name: "India (+91)" },
];

export function normalizePhone(countryCode: string, rawPhone: string): string {
  const trimmed = String(rawPhone || "").trim();
  const digitsOnly = trimmed.replace(/\D/g, "");

  if (trimmed.startsWith("+")) {
    return `+${digitsOnly}`;
  }

  const cleanCode = countryCode.startsWith("+")
    ? `+${countryCode.replace(/\D/g, "")}`
    : `+${countryCode.replace(/\D/g, "")}`;

  // Remove leading 0 if entered locally (e.g. 0911... -> 911...)
  const nationalNumber = digitsOnly.startsWith("0")
    ? digitsOnly.slice(1)
    : digitsOnly;

  return `${cleanCode}${nationalNumber}`;
}

export function isValidInternationalPhone(e164: string): boolean {
  // Standard global E.164 format: + followed by 8 to 15 digits
  return /^\+[1-9]\d{7,14}$/.test(e164);
}