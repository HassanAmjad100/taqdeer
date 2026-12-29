import { describe, expect, it } from 'vitest';
import { CAREERS } from '../../src/domain/careers';
import { likelyCost } from '../../src/domain/money';
import { readPercent, readRupees } from '../../src/domain/percent';
import { someone } from '../../src/domain/wording';

describe('percentages as students type them', () => {
  it.each([['85', 85], ['85%', 85], [' 85.5 % ', 85.5], ['85,5', 85.5], ['۸۵', 85], ['٨٥٪', 85], ['0', 0], ['100', 100]])('%s', (raw, value) =>
    expect(readPercent(raw)).toEqual({ ok: true, value }));
  it('treats empty as "not given"', () => expect(readPercent('  ')).toEqual({ ok: true, value: null }));
  it('spots raw marks and explains', () => {
    const r = readPercent('935');
    expect(r.ok === false && r.error).toContain('looks like marks');
  });
  it.each(['-5', 'abc', '8 5 5 5 5', '1e2', 'Infinity', '85.5.5', '9999'])('rejects %s', (raw) => expect(readPercent(raw).ok).toBe(false));
});

describe('rupees as families say them', () => {
  it.each([['350,000', 350000], ['Rs 350000', 350000], ['PKR 3,50,000', 350000], ['3.5 lakh', 350000], ['2 lacs', 200000], ['80k', 80000], ['', null]])('%s', (raw, value) =>
    expect(readRupees(raw)).toEqual({ ok: true, value }));
  it.each(['lots', '-1', '999999999', '1e9', '400 lakh'])('rejects %s', (raw) => expect(readRupees(raw).ok).toBe(false));
});

it('does not let half a year sort as a cheap year', () => {
  const base = { second: null, year: null, status: 'Official' as const, source: null };
  expect(likelyCost({ ...base, first: 100 })).toBe(200);
  expect(likelyCost({ ...base, first: null })).toBe(Number.MAX_SAFE_INTEGER);
});

it('names careers inside a sentence', () => {
  const said = CAREERS.map(someone);
  expect(said).toContain('an accountant');
  expect(said).toContain('a civil servant');
  expect(said.join()).not.toMatch(/[()]/);
});
