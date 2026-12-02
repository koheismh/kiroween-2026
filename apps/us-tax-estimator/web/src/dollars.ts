// Whole US dollars to cents with integer arithmetic only. No floating-point parsing.
// Requirement 3.2.

export type DollarParse =
  | { ok: true; cents: number }
  | { ok: false; code: "EMPTY" | "NOT_WHOLE_DOLLARS" | "TOO_LARGE" };

// Digits with optional "$", spaces, and comma grouping (1,234 or 1234). No sign, no decimals.
const WHOLE_DOLLARS = /^\$?\s*(\d{1,3}(,\d{3})+|\d+)$/;

/** Parse "50,000" or "$50000" into 5000000 cents. Rejects decimals, signs, and exponents. */
export function parseWholeDollars(text: string): DollarParse {
  const t = text.trim();
  if (t === "") return { ok: false, code: "EMPTY" };
  if (!WHOLE_DOLLARS.test(t)) return { ok: false, code: "NOT_WHOLE_DOLLARS" };
  const digits = t.replace(/[$,\s]/g, "").replace(/^0+(?=\d)/, "");
  // Appending "00" multiplies by 100 exactly; the safe-integer check rejects anything that would round.
  const cents = Number(`${digits}00`);
  if (!Number.isSafeInteger(cents)) return { ok: false, code: "TOO_LARGE" };
  return { ok: true, cents };
}

/** Format an integer amount in minor units, for example (1575000, 100) -> "15,750.00". Integer math only. */
export function formatMinorUnits(amount: number, scale: number): string {
  const negative = amount < 0;
  const abs = Math.abs(amount);
  const whole = Math.floor(abs / scale);
  const frac = abs - whole * scale;
  const places = String(scale).length - 1;
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fracText = places > 0 ? `.${String(frac).padStart(places, "0")}` : "";
  return `${negative ? "-" : ""}${grouped}${fracText}`;
}
