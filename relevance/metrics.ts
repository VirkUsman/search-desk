/** Grades run 0 to 3. A result counts as relevant at 2 or more. */
export const RELEVANT_AT = 2;

export function precisionAtK(grades: number[], k: number): number {
  const top = grades.slice(0, k);
  // A short list is scored against k, not against its own length, so returning
  // two good results out of five slots does not look perfect.
  return top.filter((g) => g >= RELEVANT_AT).length / k;
}

/** Exponential gain, as in the original nDCG write-up: 2^g - 1. */
export function dcgAtK(grades: number[], k: number): number {
  return grades
    .slice(0, k)
    .reduce((sum, g, i) => sum + (2 ** g - 1) / Math.log2(i + 2), 0);
}

/** `all` is the grade of every judged document, so the ideal order is known. */
export function ndcgAtK(grades: number[], all: number[], k: number): number {
  const ideal = dcgAtK([...all].sort((a, b) => b - a), k);
  if (ideal === 0) return 0;
  return dcgAtK(grades, k) / ideal;
}

export function mean(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}
