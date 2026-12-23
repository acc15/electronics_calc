const SCALE_LOOKUP: Record<string, number> = { H: 1, R: -2, S: -1 };

// EIA-96: two significant digits → 100..976 (01 → 100, 96 → 976)
function eia96Value(code: number): number {
  return Math.round(10 ** ((191 + code) / 96));
}

// EIA-96 multiplier letter → decimal exponent
// (A..W → 0..22, X..Z → −1..−3, with H/R/S aliases from the alternate table)
function eia96Scale(letter: string): number {
  const known = SCALE_LOOKUP[letter];
  if (known !== undefined) return known;
  const ch = letter.charCodeAt(0);
  return ch < "X".charCodeAt(0) ? ch - "A".charCodeAt(0) : "X".charCodeAt(0) - ch - 1;
}

/**
 * Decodes an SMD resistor marking:
 *   "472" → 47 × 10² = 4.7 kΩ   (3–4 digit code)
 *   "4R7" → 4.7 Ω               (R / decimal notation)
 *   "24C" → 174 × 10² = 17.4 kΩ (EIA-96)
 * Returns null for empty or unparseable input.
 */
export function decode(input: string): number | null {
  const code = input.trim().toUpperCase();
  if (code === "") return null;

  // EIA-96: exactly two digits followed by a letter
  if (/^\d{2}[A-Z]$/.test(code)) {
    return eia96Value(+code.slice(0, 2)) * 10 ** eia96Scale(code[2]);
  }

  // R / decimal notation: "4R7", "R47", "4.7"
  if (code.includes("R") || code.includes(".")) {
    const n = +code.replace("R", ".");
    return Number.isFinite(n) ? n : null;
  }

  // plain 2–4 digit code: "472" → 47 × 10²
  if (!/^\d{2,4}$/.test(code)) return null;
  return +code.slice(0, -1) * 10 ** +code.slice(-1);
}
