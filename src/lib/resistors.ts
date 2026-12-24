// catalog.json is generated (see tools/export-catalog.ts) and gitignored, so it
// may be absent. Static `import` would fail the whole build/dev server; glob
// resolves to an empty record when the file doesn't exist.
const catalogModules = import.meta.glob<Resistor[]>("./catalog.json", {
  eager: true,
  import: "default",
});

export const catalog: Resistor[] = Object.values(catalogModules)[0] ?? [];

export interface Resistor {
  row: number;
  resistance: number;
  power: number;
  type: string;
  accuracy: number;
  shipment: string;
}

export interface Divider {
  error: number;
  vTev: number;
  rTev: number;
  rTotal: number;
  current: number;
  r1: Resistor;
  r2: Resistor;
}

/**
 * Port of find_dividers from reference/resistors/resistors.py:
 * every R1×R2 pair whose factor r2/(r1+r2) fits the target within maxError,
 * sorted by (error, rTev). 351² ≈ 123k pairs — a few ms per call.
 *
 * O(N²) on purpose: at this catalog size it measures ~1.6 ms and stays
 * obviously correct. If the catalog ever grows ~30×, switch to the ratio
 * window: |factor − T| ≤ ε is equivalent to R1/R2 ∈ [1/(T+ε) − 1, 1/(T−ε) − 1],
 * so in a resistance-sorted array each R2's candidates are a contiguous range
 * (two binary searches) → O(N log N + K). Mind the edges: kMax → ∞ when
 * T ≤ ε, R2 = 0 rows, and float boundaries need an exact recheck per candidate.
 */
export function findDividers(
  resistors: Resistor[],
  vRef: number,
  factor: number,
  maxError: number,
): Divider[] {
  const results: Divider[] = [];
  for (const r1 of resistors) {
    for (const r2 of resistors) {
      const rTotal = r1.resistance + r2.resistance;
      if (rTotal <= 0) continue;

      const f = r2.resistance / rTotal;
      const error = Math.abs(f - factor);
      if (error > maxError) continue;

      results.push({
        error,
        vTev: vRef * f,
        rTev: (r1.resistance * r2.resistance) / rTotal,
        rTotal,
        current: vRef / rTotal,
        r1,
        r2,
      });
    }
  }
  results.sort((a, b) => a.error - b.error || a.rTev - b.rTev);
  return results;
}
