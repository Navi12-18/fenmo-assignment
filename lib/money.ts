/**
 * Money utilities — keep all arithmetic in integer paise to avoid
 * IEEE-754 floating-point drift (e.g. 0.1 + 0.2 ≠ 0.3).
 */

/** Convert a user-supplied rupee amount (e.g. 250.5) to integer paise. */
export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

/** Convert stored paise back to a rupee float for the API response. */
export function paiseToRupees(paise: number): number {
  return paise / 100;
}

/** Format paise as a human-readable INR string, e.g. "₹1,250.50". */
export function formatINR(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

/** Sum an array of paise amounts. Safe because integers have exact addition. */
export function sumPaise(amounts: number[]): number {
  return amounts.reduce((acc, v) => acc + v, 0);
}
