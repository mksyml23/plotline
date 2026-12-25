/** Round half away from zero, tolerant of binary floating point (1.005 -> 1.01). */
export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  const scaled = Math.abs(value) * factor;
  return (Math.sign(value) * Math.round(scaled * (1 + Number.EPSILON))) / factor;
}

export function formatNumber(value: number, maxDecimals = 2, locale = "en", minDecimals = 0): string {
  if (!Number.isFinite(value)) return "∞";
  return new Intl.NumberFormat(locale === "nl" ? "nl-NL" : "en-US", {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals,
  }).format(roundTo(value, maxDecimals));
}

/** More decimals for small values, so decay never appears to hit zero. */
export function readableDecimals(value: number): number {
  const size = Math.abs(value);
  return size >= 10 || size === 0 ? 1 : size >= 1 ? 2 : 4;
}

/** "" when the shown number is exact, "≈ " when it has been rounded. */
export function approx(value: number, maxDecimals = 2): string {
  return Math.abs(roundTo(value, maxDecimals) - value) > 1e-9 * Math.max(1, Math.abs(value))
    ? "≈ "
    : "";
}
