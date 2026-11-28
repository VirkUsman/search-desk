import { describe, expect, it } from 'vitest';
import { dcgAtK, mean, ndcgAtK, precisionAtK } from '../relevance/metrics.js';
import { JUDGMENTS } from '../relevance/judgments.js';

describe('precision@k', () => {
  it('counts grades of 2 and above', () => {
    expect(precisionAtK([3, 2, 1, 0, 3], 5)).toBeCloseTo(3 / 5);
  });
  it('scores a short list against k', () => {
    expect(precisionAtK([3, 3], 5)).toBeCloseTo(2 / 5);
  });
  it('is 0 for an empty list', () => {
    expect(precisionAtK([], 5)).toBe(0);
  });
});

describe('nDCG@k', () => {
  it('matches a hand computed DCG', () => {
    // (2^3-1)/log2(2) + (2^2-1)/log2(3) + (2^0-1)/log2(4)
    expect(dcgAtK([3, 2, 0], 3)).toBeCloseTo(7 + 3 / Math.log2(3), 10);
  });
  it('is 1 for the ideal order and lower for any other', () => {
    const all = [3, 3, 2, 1, 0, 0];
    expect(ndcgAtK([3, 3, 2], all, 3)).toBeCloseTo(1, 10);
    expect(ndcgAtK([2, 3, 3], all, 3)).toBeLessThan(1);
    expect(ndcgAtK([0, 0, 1], all, 3)).toBeLessThan(0.2);
  });
  it('is 0 when nothing in the catalogue is relevant', () => {
    expect(ndcgAtK([0, 0], [0, 0, 0], 10)).toBe(0);
  });
  it('mean of nothing is 0', () => {
    expect(mean([])).toBe(0);
  });
});

describe('judgments', () => {
  it('has more than 30 distinct queries', () => {
    expect(JUDGMENTS.length).toBeGreaterThan(30);
    expect(new Set(JUDGMENTS.map((j) => j.q)).size).toBe(JUDGMENTS.length);
  });
});
