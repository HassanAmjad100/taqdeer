import type { Programme } from './types';

export type Target =
  /** Weights or last year's closing merit are missing. */
  | { kind: 'unknown'; why: 'closing' | 'formula' | 'position' }
  | { kind: 'needMarks' }
  | { kind: 'score'; test: string; needed: number; approximate: boolean; firstYear: boolean }
  | { kind: 'beyond'; test: string; best: number; closing: number; firstYear: boolean }
  | { kind: 'cleared'; test: string; firstYear: boolean }
  /** No entry test: marks alone decide. */
  | { kind: 'marksOnly'; aggregate: number; gap: number; firstYear: boolean };

const valid = (n: number | null): n is number => n !== null && Number.isFinite(n) && n >= 0 && n <= 100;

/**
 * What the student must score in the entry test to reach last year's closing
 * merit. It uses that programme's own formula and never compares two universities.
 */
export function targetFor(merit: Programme['merit'], matric: number | null, inter: number | null): Target {
  if (merit.closing === null) return { kind: 'unknown', why: merit.detail?.includes('merit position') ? 'position' : 'closing' };
  const w = merit.weights;
  if (!w) return { kind: 'unknown', why: 'formula' };
  if (!valid(matric) || !valid(inter)) return { kind: 'needMarks' };

  const banked = w.matric * matric + w.inter * inter;
  const firstYear = w.firstYear ?? false;
  if (w.test === 0 || w.testName === null) {
    return { kind: 'marksOnly', aggregate: banked, gap: merit.closing - banked, firstYear };
  }
  const needed = (merit.closing - banked) / w.test;
  if (needed > 100) return { kind: 'beyond', test: w.testName, best: banked + w.test * 100, closing: merit.closing, firstYear };
  if (needed <= 0) return { kind: 'cleared', test: w.testName, firstYear };
  // Round up: a target that is slightly too low is the harmful mistake.
  return { kind: 'score', test: w.testName, needed: Math.ceil(needed), approximate: w.approximate ?? false, firstYear };
}
