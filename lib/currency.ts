export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  chapaSupported: boolean;
}

export const SUPPORTED_CURRENCIES: CurrencyInfo[] = [
  { code: "ETB", name: "Ethiopian Birr", symbol: "ETB", chapaSupported: true },
  { code: "USD", name: "US Dollar", symbol: "$", chapaSupported: true },
  { code: "EUR", name: "Euro", symbol: "€", chapaSupported: false },
  { code: "GBP", name: "British Pound", symbol: "£", chapaSupported: false },
  { code: "AED", name: "UAE Dirham", symbol: "AED", chapaSupported: false },
  { code: "SAR", name: "Saudi Riyal", symbol: "SAR", chapaSupported: false },
  { code: "KES", name: "Kenyan Shilling", symbol: "KES", chapaSupported: false },
];

export const VALID_CURRENCY_CODES = SUPPORTED_CURRENCIES.map((c) => c.code);

export function normalizeCurrency(input?: string | null): string {
  const upper = String(input || "ETB")
    .trim()
    .toUpperCase();
  return VALID_CURRENCY_CODES.includes(upper) ? upper : "ETB";
}

export function getCurrencyInfo(code?: string | null): CurrencyInfo {
  const norm = normalizeCurrency(code);
  return (
    SUPPORTED_CURRENCIES.find((c) => c.code === norm) || SUPPORTED_CURRENCIES[0]
  );
}
