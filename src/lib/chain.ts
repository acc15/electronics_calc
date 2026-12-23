export interface ChainSolution {
  /** values derived from the user's inputs, keyed like the inputs */
  computed: Record<string, number>;
  /** true when user inputs (or their combinations) contradict each other */
  conflicts: boolean;
  /** fields that could not be determined from the given inputs */
  unresolved: string[];
}

/**
 * Solves a resistor chain (voltage ladder): VCC on top, n series resistors,
 * a voltage tap between each pair, GND (0 V) at the bottom, one shared current.
 *
 * Field keys: "vcc", "v1".."v(n-1)" (taps), "r1".."rn", "i".
 * Equations: V(k-1) − V(k) = I · R(k). Scaling voltages by a and resistances
 * by b keeps any solution valid, so fewer than n+1 knowns stay underdetermined.
 */
export function solveChain(n: number, knowns: Record<string, number>): ChainSolution {
  const nodeKey = (k: number) => (k === 0 ? "vcc" : `v${k}`);
  const values: Record<string, number> = { ...knowns, gnd: 0 };
  let conflicts = false;

  // relative tolerance: forgiving to rounded user input, strict to real contradictions
  const same = (a: number, b: number) =>
    Math.abs(a - b) <= 2e-3 * Math.max(1e-12, Math.abs(a), Math.abs(b));

  const set = (key: string, val: number): boolean => {
    if (!Number.isFinite(val)) {
      conflicts = true;
      return false;
    }
    if (values[key] !== undefined) {
      if (!same(values[key], val)) conflicts = true;
      return false;
    }
    values[key] = val;
    return true;
  };

  const allKeys: string[] = ["vcc", "i"];
  for (let k = 1; k <= n; k++) allKeys.push(`r${k}`);
  for (let k = 1; k < n; k++) allKeys.push(`v${k}`);

  let changed = true;
  while (changed) {
    changed = false;
    for (let k = 1; k <= n; k++) {
      const top = nodeKey(k - 1);
      const bottom = k === n ? "gnd" : `v${k}`;
      const r = `r${k}`;
      const hasTop = values[top] !== undefined;
      const hasBottom = values[bottom] !== undefined;
      const hasR = values[r] !== undefined;
      const hasI = values.i !== undefined;

      // two node voltages + current → resistor
      if (!hasR && hasTop && hasBottom && hasI) {
        if (set(r, (values[top] - values[bottom]) / values.i)) changed = true;
      }

      // resistor + current + one node → the other node
      if (hasR && hasI) {
        if (!hasBottom && hasTop) {
          if (set(bottom, values[top] - values.i * values[r])) changed = true;
        } else if (!hasTop && hasBottom) {
          if (set(top, values[bottom] + values.i * values[r])) changed = true;
        }
      }

      // resistor + both node voltages → current
      if (!hasI && hasR && hasTop && hasBottom) {
        if (set("i", (values[top] - values[bottom]) / values[r])) changed = true;
      }

      // a fully known segment must agree
      if (hasR && hasI && hasTop && hasBottom) {
        if (!same(values[top] - values[bottom], values.i * values[r])) conflicts = true;
      }
    }

    // a segment with both endpoints and every resistor known → current
    if (values.i === undefined) {
      outer: for (let a = 0; a < n; a++) {
        if (values[nodeKey(a)] === undefined) continue;
        for (let b = a + 1; b <= n; b++) {
          const bKey = b === n ? "gnd" : `v${b}`;
          if (values[bKey] === undefined) continue;
          let sum = 0;
          let complete = true;
          for (let j = a + 1; j <= b; j++) {
            const r = values[`r${j}`];
            if (r === undefined) {
              complete = false;
              break;
            }
            sum += r;
          }
          if (complete && sum > 0) {
            if (set("i", (values[nodeKey(a)] - values[bKey]) / sum)) changed = true;
            break outer;
          }
        }
      }
    }
  }

  const computed: Record<string, number> = {};
  const unresolved: string[] = [];
  for (const key of allKeys) {
    if (values[key] === undefined) unresolved.push(key);
    else if (knowns[key] === undefined) computed[key] = values[key];
  }
  return { computed, conflicts, unresolved };
}
