const PREFIXES: readonly (readonly [number, string])[] = [
  [1e12, "T"],
  [1e9, "G"],
  [1e6, "M"],
  [1e3, "k"],
  [1, ""],
  [1e-3, "m"],
  [1e-6, "µ"],
  [1e-9, "n"],
  [1e-12, "p"],
];

/**
 * Formats a value with an SI prefix and a unit — the pint replacement:
 *   si(0.00138, "s")  → "1.38 ms"
 *   si(36043, "Hz")   → "36.04 kHz"
 *   si(47000, "Ω")    → "47 kΩ"
 *   si(17400, "Ω")    → "17.4 kΩ"
 *
 * Only for quantities where SI prefixes make sense. For percentages use pct() —
 * a ratio has a fixed scale and never takes a prefix.
 */
export function si(value: number, unit = "", digits = 2): string {
  if (!Number.isFinite(value)) return "—";
  if (value === 0) return unit ? `0 ${unit}` : "0";
  const abs = Math.abs(value);
  const idx = PREFIXES.findIndex(([scale]) => abs >= scale);
  if (idx === -1) return `${value.toExponential(digits)}${unit ? ` ${unit}` : ""}`;

  let [scale, prefix] = PREFIXES[idx];
  // rounding could otherwise push the display into the next prefix (999.999 → "1000.00")
  if (idx > 0 && Math.abs(value / scale) >= 1000 - 0.5 * 10 ** -digits) {
    [scale, prefix] = PREFIXES[idx - 1];
  }
  const fixed = (value / scale).toFixed(digits);
  const num = fixed.includes(".") ? fixed.replace(/\.?0+$/, "") : fixed;
  return `${num} ${prefix}${unit}`.trim();
}

/** Formats a fraction as a percentage: pct(0.5124) → "51.24 %". */
export function pct(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "—";
  return `${(value * 100).toFixed(digits)} %`;
}
