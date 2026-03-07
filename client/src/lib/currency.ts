/**
 * Currency formatting utilities for Universal One International Academy.
 * All monetary values are in Mexican Pesos (MXN).
 */

/**
 * Format a number or string as Mexican Pesos.
 * Outputs: $1,250.00 MXN
 */
export function formatMXN(value: number | string | null | undefined): string {
  const num = typeof value === "string" ? parseFloat(value) : (value ?? 0);
  if (isNaN(num)) return "$0.00 MXN";
  return (
    new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num) + " MXN"
  );
}

/**
 * Format a number as a short peso amount without the currency code.
 * Outputs: $1,250.00
 */
export function formatMXNShort(value: number | string | null | undefined): string {
  const num = typeof value === "string" ? parseFloat(value) : (value ?? 0);
  if (isNaN(num)) return "$0.00";
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Format for chart axis labels — compact form.
 * Outputs: $1.2k or $15k
 */
export function formatMXNCompact(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M MXN`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}k MXN`;
  return `$${value.toFixed(0)} MXN`;
}

export const CURRENCY_SYMBOL = "$";
export const CURRENCY_CODE = "MXN";
export const CURRENCY_LOCALE = "es-MX";
