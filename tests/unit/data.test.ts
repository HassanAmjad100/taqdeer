import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import patterns from '../../src/data/career-patterns.json';
import slim from '../../src/data/programmes.client.json';
import programmes from '../../src/data/programmes.json';
import universities from '../../src/data/universities.json';
import { CAREERS } from '../../src/domain/careers';
import { TOPICS } from '../../src/domain/questions';

const link = z.string().regex(/^https?:\/\//).nullable();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();
const money = z.number().int().nonnegative().max(5_000_000).nullable();
const status = z.enum(['Official', 'Calculated', 'Unofficial', 'Not found']);
const slugs = new Set(universities.map((u) => u.slug));
const careers = new Set(CAREERS.map((c) => c.slug));

const Programme = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]{1,160}$/), uni: z.string().refine((s) => slugs.has(s)), name: z.string().min(2), unit: z.string(), field: z.string(),
  city: z.enum(['Lahore', 'Islamabad']), careers: z.array(z.string().refine((s) => careers.has(s))),
  fee: z.strictObject({ first: money, second: money, year: money, status, source: link }),
  merit: z.strictObject({ closing: z.number().min(30).max(100).nullable(), detail: z.string().nullable(), status, source: link, formula: z.string().nullable(),
    weights: z.strictObject({ matric: z.number(), inter: z.number(), test: z.number(), testName: z.string().nullable(), firstYear: z.boolean().optional(), approximate: z.boolean().optional() }).nullable() }),
  minimum: z.string().nullable(), test: z.string().nullable(), notes: z.string().nullable(), eligibility: link, checked: day,
});

describe('university data', () => {
  it('has valid programmes with unique ids', () => {
    z.array(Programme).parse(programmes);
    expect(new Set(programmes.map((p) => p.id)).size).toBe(programmes.length);
  });
  it('adds up: first year = both semesters', () => {
    const wrong = programmes.filter((p) => p.fee.year !== null && p.fee.first !== null && p.fee.second !== null && p.fee.year !== p.fee.first + p.fee.second);
    expect(wrong.map((p) => p.id)).toEqual([]);
  });
  it('gives a source for every fee and closing merit it shows', () => {
    expect(programmes.filter((p) => (p.fee.first ?? p.fee.second ?? p.fee.year) !== null && !p.fee.source).map((p) => p.id)).toEqual([]);
    expect(programmes.filter((p) => p.merit.closing !== null && !p.merit.source).map((p) => p.id)).toEqual([]);
  });
  it('has unique universities, each listed one with programmes', () => {
    expect(slugs.size).toBe(universities.length);
    const used = new Set(programmes.map((p) => p.uni));
    expect(universities.filter((u) => (u.status === 'listed') !== used.has(u.slug)).map((u) => u.name)).toEqual([]);
  });
  it('sends the browser the same programmes', () => expect(slim.map((p) => p.id)).toEqual(programmes.map((p) => p.id)));
});

describe('careers', () => {
  it('match the programme patterns one to one', () => expect(CAREERS.map((c) => c.slug).sort()).toEqual(Object.keys(patterns).sort()));
  it('have real topics, and never name the job in the blind day', () => {
    for (const c of CAREERS) {
      for (const t of c.topics) expect(TOPICS[(t ?? 0) - 1]).toBeDefined();
      for (const word of c.name.toLowerCase().split(/\W+/).filter((w) => w.length > 3)) expect(c.day.toLowerCase(), c.slug).not.toContain(word);
    }
  });
});
