/** State of the four quantities. `null` = unknown / empty field. */
export interface OhmState {
  P: number | null;
  V: number | null;
  I: number | null;
  R: number | null;
}

export type Quantity = keyof OhmState;

/**
 * Solves Ohm's law + power: given exactly two known quantities,
 * computes the other two. With any other number of knowns returns
 * an all-null state. Port of the original streamlit/ohms logic.
 */
export function solveOhm(s: OhmState): OhmState {
  const known = [s.P, s.V, s.I, s.R].filter((v) => v !== null).length;
  if (known !== 2) return { P: null, V: null, I: null, R: null };

  let { P: p, V: v, I: i, R: r } = s;

  if (i !== null && r !== null) {
    v = i * r;
    p = i * i * r;
  } else if (v !== null && i !== null) {
    r = v / i;
    p = v * i;
  } else if (v !== null && r !== null) {
    i = v / r;
    p = (v * v) / r;
  } else if (p !== null && i !== null) {
    v = p / i;
    r = p / (i * i);
  } else if (p !== null && v !== null) {
    i = p / v;
    r = (v * v) / p;
  } else if (p !== null && r !== null) {
    v = Math.sqrt(p * r);
    i = v / r;
  }

  return { P: p, V: v, I: i, R: r };
}
