import { describe, expect, it } from 'vitest';
import { targetFor } from '../../src/domain/merit';
import { checkBudget, rupees } from '../../src/domain/money';
import { calendarFile, deadlineIn, isoDay, shareText } from '../../src/domain/plan';
import type { Programme, University } from '../../src/domain/types';

const merit = (p: Partial<Programme['merit']> = {}): Programme['merit'] => ({
  closing: 80, detail: null, status: 'Official', source: null, formula: 'x',
  weights: { matric: 0.1, inter: 0.4, test: 0.5, testName: 'NTS NAT' }, ...p,
});

describe('marks still needed', () => {
  it('works backwards through the formula and rounds up', () => {
    // 9 + 34 = 43 banked; (80 - 43) / 0.5 = 74
    expect(targetFor(merit(), 90, 85)).toMatchObject({ kind: 'score', needed: 74, test: 'NTS NAT' });
    expect(targetFor(merit({ closing: 80.01 }), 90, 85)).toMatchObject({ needed: 75 });
  });
  it('says when even full marks in the test would not be enough', () => {
    expect(targetFor(merit({ closing: 95 }), 50, 50)).toMatchObject({ kind: 'beyond', best: 75 });
  });
  it('says when the marks alone already reach it', () => {
    expect(targetFor(merit({ closing: 30 }), 90, 90)).toMatchObject({ kind: 'cleared' });
  });
  it('compares marks directly when there is no test', () => {
    const w = { matric: 0.3, inter: 0.7, test: 0, testName: null };
    expect(targetFor(merit({ weights: w, closing: 79 }), 80, 80)).toMatchObject({ kind: 'marksOnly', aggregate: 80, gap: -1 });
  });
  it('refuses to calculate from missing or impossible figures', () => {
    expect(targetFor(merit({ closing: null }), 90, 90)).toEqual({ kind: 'unknown', why: 'closing' });
    expect(targetFor(merit({ closing: null, detail: 'Closed at merit position 708' }), 90, 90)).toEqual({ kind: 'unknown', why: 'position' });
    expect(targetFor(merit({ weights: null }), 90, 90)).toEqual({ kind: 'unknown', why: 'formula' });
    for (const bad of [null, NaN, -1, 101]) expect(targetFor(merit(), bad, 90)).toEqual({ kind: 'needMarks' });
  });
});

describe('budget', () => {
  const fee = (first: number | null, second: number | null, year: number | null) =>
    ({ first, second, year, status: 'Official' as const, source: null });
  it('only promises a fit when the whole year is known', () => {
    expect(checkBudget(fee(100, 80, 180), 200)).toEqual({ kind: 'within', year: 180 });
    expect(checkBudget(fee(100, null, null), 200)).toEqual({ kind: 'partial', atLeast: 100 });
    expect(checkBudget(fee(null, 80, null), 200)).toEqual({ kind: 'partial', atLeast: 160 });
    expect(checkBudget(fee(null, null, null), 200)).toEqual({ kind: 'unknown' });
  });
  it('can still rule a place out from part of the fee', () => {
    expect(checkBudget(fee(300, null, null), 200)).toEqual({ kind: 'over', atLeast: 300, by: 100 });
  });
  it('treats a zero second semester as a real figure (MBBS is billed yearly)', () => {
    expect(checkBudget(fee(50000, 0, null), 60000)).toEqual({ kind: 'within', year: 50000 });
  });
  it('writes rupees the same way in every browser', () => expect(rupees(1234567.4)).toBe('Rs 1,234,567'));
});

const uni = (deadline: string | null, name = 'Uni; of, Test'): University => ({
  slug: 'uni', name, city: 'Lahore', kind: 'main', women: false, status: 'listed', statusNote: null,
  dates: { deadline, text: 'Line one\nBEGIN:VEVENT', status: 'Official', applyFee: null, aid: null, source: null, checked: null },
});
const programme = { id: 'p', name: 'BS Test', fee: { first: 1, second: 1, year: 2, status: 'Official', source: null } } as Programme;

describe('plan', () => {
  it('uses the local day, not UTC', () => expect(isoDay(new Date(2027, 0, 5, 1, 30))).toBe('2027-01-05'));
  it('counts days across a month end', () => expect(deadlineIn('2027-02-01', '2027-01-30')).toBe(2));
  it('makes no calendar when there is nothing ahead', () => {
    expect(calendarFile([{ programme, university: uni(null) }], new Date(2027, 0, 1))).toBeNull();
    expect(calendarFile([{ programme, university: uni('2026-12-31') }], new Date(2027, 0, 1))).toBeNull();
  });
  it('escapes text, folds long lines and lists each university once', () => {
    const file = calendarFile([{ programme, university: uni('2027-01-17', `Uni; of, ${'لاہور '.repeat(20)}`) }, { programme, university: uni('2027-01-17') }], new Date(2027, 0, 1))!;
    expect(file.match(/^BEGIN:VEVENT/gm)).toHaveLength(1);
    expect(file).toContain('Uni\\; of\\, Test');
    for (const line of file.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
  it('keeps marks and budget out of the shared text', () => {
    const text = shareText('Vet', [{ programme, university: uni('2027-01-17') }]);
    expect(text).toContain('17 January 2027');
    expect(text).not.toMatch(/%|budget/i);
  });
});
