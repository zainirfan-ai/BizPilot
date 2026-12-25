import type { CurrencyCode } from "@/types/database";

export const CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: "PKR", label: "Pakistani Rupee (PKR)", symbol: "Rs." },
  { code: "USD", label: "US Dollar (USD)", symbol: "$" },
  { code: "EUR", label: "Euro (EUR)", symbol: "€" },
  { code: "GBP", label: "British Pound (GBP)", symbol: "£" },
  { code: "AED", label: "UAE Dirham (AED)", symbol: "AED" },
  { code: "SAR", label: "Saudi Riyal (SAR)", symbol: "SAR" },
];

export function formatCurrency(amount: number | string, currency: CurrencyCode = "PKR"): string {
  const num = typeof amount === "string" ? Number(amount) : amount;
  const safe = Number.isFinite(num) ? num : 0;

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "PKR" ? 0 : 2,
    }).format(safe);
  } catch {
    return `${currency} ${safe.toFixed(2)}`;
  }
}

export function formatDate(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatDateTime(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
