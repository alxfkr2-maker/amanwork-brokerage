export const COUNTRY_CODES = [
  { code: "+251", iso: "ET", name: "Ethiopia (+251)", defaultCurrency: "ETB" },
  { code: "+1", iso: "US", name: "USA / Canada (+1)", defaultCurrency: "USD" },
  { code: "+44", iso: "GB", name: "United Kingdom (+44)", defaultCurrency: "GBP" },
  { code: "+971", iso: "AE", name: "UAE (+971)", defaultCurrency: "AED" },
  { code: "+966", iso: "SA", name: "Saudi Arabia (+966)", defaultCurrency: "SAR" },
  { code: "+974", iso: "QA", name: "Qatar (+974)", defaultCurrency: "USD" },
  { code: "+965", iso: "KW", name: "Kuwait (+965)", defaultCurrency: "USD" },
  { code: "+49", iso: "DE", name: "Germany (+49)", defaultCurrency: "EUR" },
  { code: "+33", iso: "FR", name: "France (+33)", defaultCurrency: "EUR" },
  { code: "+39", iso: "IT", name: "Italy (+39)", defaultCurrency: "EUR" },
  { code: "+254", iso: "KE", name: "Kenya (+254)", defaultCurrency: "KES" },
  { code: "+27", iso: "ZA", name: "South Africa (+27)", defaultCurrency: "USD" },
  { code: "+61", iso: "AU", name: "Australia (+61)", defaultCurrency: "USD" },
  { code: "+91", iso: "IN", name: "India (+91)", defaultCurrency: "USD" },
];

export const COUNTRIES = [
  { code: "ET", name: "Ethiopia", currency: "ETB" },
  { code: "AE", name: "United Arab Emirates", currency: "AED" },
  { code: "SA", name: "Saudi Arabia", currency: "SAR" },
  { code: "US", name: "United States", currency: "USD" },
  { code: "GB", name: "United Kingdom", currency: "GBP" },
  { code: "DE", name: "Germany", currency: "EUR" },
  { code: "KE", name: "Kenya", currency: "KES" },
  { code: "QA", name: "Qatar", currency: "USD" },
  { code: "CA", name: "Canada", currency: "USD" },
  { code: "OTHER", name: "Other Country", currency: "USD" },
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

export function maskPhone(phone: string): string {
  if (!phone || phone.length < 7) return "Hidden until contract";
  return `${phone.slice(0, 4)}••••${phone.slice(-3)}`;
}
