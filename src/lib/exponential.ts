/** Pure maths for y = a·b^x. Kept free of UI code so it can be tested directly. */

export function exponential(a: number, b: number, x: number): number {
  return a * b ** x;
}

export function growthFactorFromPercent(percent: number): number {
  return 1 + percent / 100;
}

export function percentFromGrowthFactor(b: number): number {
  return (b - 1) * 100;
}

/** Steps until the value doubles (b > 1). */
export function doublingTime(b: number): number | null {
  return b > 1 ? Math.log(2) / Math.log(b) : null;
}

/** Steps until the value halves (0 < b < 1). */
export function halvingTime(b: number): number | null {
  return b > 0 && b < 1 ? Math.log(0.5) / Math.log(b) : null;
}

/** Smallest "round" number at or above v, used for axis limits. */
export function niceCeil(v: number): number {
  if (v <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(v));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * magnitude >= v * (1 - 1e-9)) ?? 10;
  return step * magnitude;
}
