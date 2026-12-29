import { describe, expect, it } from 'vitest';
import parity from '../fixtures/python-parity.json';
import { CAREERS } from '../../src/domain/careers';
import { INTEREST_QUESTIONS } from '../../src/domain/questions';
import { cautionsFor, closedText, herdCheck, reasonsFor } from '../../src/domain/reasons';
import { fitFor, match, RULES } from '../../src/domain/scoring';
import { nextMatch, winner } from '../../src/domain/tournament';
import { STREAMS, SUBJECTS, TALENTS, TRAITS, type Answers } from '../../src/domain/types';
import { emptyAnswers } from '../../src/state/store';

type Row = (typeof parity)[number];
const PY_STREAMS = ['Pre-Medical', 'Pre-Engineering', 'ICS', 'ICom', 'FA', 'Not chosen yet'];

function fromPython(row: Row): Answers {
  const a = emptyAnswers();
  TRAITS.forEach((t, i) => {
    // The fixture stores the mean of two questions; 2.5 becomes 2 and 3.
    const [q1, q2] = INTEREST_QUESTIONS.filter((q) => q.trait === t);
    a.interests[q1!.id] = Math.floor(row.interest[i]!);
    a.interests[q2!.id] = Math.ceil(row.interest[i]!);
  });
  SUBJECTS.forEach((s, i) => { const m = row.subjects[i]; if (m != null) a.marks[s] = m; });
  TALENTS.forEach((t, i) => { a.talents[t] = row.talents[i]!; });
  return { ...a, topics: row.topics, stream: STREAMS[PY_STREAMS.indexOf(row.stream)]!, inter: row.inter, clinical: row.blood, fiveYears: row.years };
}

describe('agrees with the original Python scorer', () => {
  it(`gives the same score, doors and shortlist for ${parity.length} made-up students`, () => {
    for (const row of parity) {
      const answers = fromPython(row);
      const scores = row.scores as unknown as Record<string, [number, boolean]>;
      for (const career of CAREERS) {
        const fit = fitFor(career, answers);
        expect(fit.score).toBeCloseTo(scores[career.slug]![0], 4);
        expect(fit.closed !== null).toBe(scores[career.slug]![1]);
      }
      expect(match(answers).shortlist.map((f) => f.career.slug)).toEqual(row.top);
    }
  });
});

const student = (patch: Partial<Answers> = {}): Answers => ({ ...fromPython(parity[0]!), ...patch });

describe('edge cases', () => {
  it('has weights that add to one', () => {
    expect(Object.values(RULES.weights).reduce<number>((a, b) => a + b, 0)).toBeCloseTo(1);
  });
  it('survives a student who answered nothing', () => {
    const r = match(emptyAnswers());
    expect(r.ranked).toHaveLength(31);
    expect(r.ranked.every((f) => Number.isFinite(f.score))).toBe(true);
    expect(r.clarity).toBe('flat');
  });
  it('returns an empty shortlist when marks close every path', () => {
    expect(match(student({ inter: 38 })).shortlist).toEqual([]);
  });
  it('does not close a path because marks are unknown', () => {
    const fits = match(student({ inter: null, stream: 'undecided', clinical: true })).ranked;
    expect(fits.every((f) => f.closed === null)).toBe(true);
  });
  it('never closes a path by marks at exactly the minimum', () => {
    const doctor = CAREERS.find((c) => c.slug === 'doctor')!;
    expect(fitFor(doctor, student({ stream: 'pre-medical', inter: 60, clinical: true })).closed).toBeNull();
    expect(fitFor(doctor, student({ stream: 'pre-medical', inter: 59.9, clinical: true })).closed).toBe('marks');
  });
  it('keeps every score between 0 and 100, love and strength too', () => {
    for (const v of [1, 5]) {
      const interests = Object.fromEntries(INTEREST_QUESTIONS.map((q) => [q.id, v]));
      for (const f of match(student({ interests, marks: { Maths: v * 20, English: 100 } })).ranked) {
        for (const n of [f.love, f.strength]) { expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThanOrEqual(100); }
        expect(f.score).toBeLessThanOrEqual(100);
      }
    }
  });
  it('never puts a closed path on the shortlist, or an open one in "missed"', () => {
    for (const row of parity) {
      const r = match(fromPython(row));
      expect(r.shortlist.every((f) => f.closed === null)).toBe(true);
      expect(r.missed.every((f) => f.closed !== null && closedText(f).length > 0)).toBe(true);
    }
  });
});

describe('herd check', () => {
  it('says nothing when there was no idea to begin with', () => {
    const a = student({ idea: null });
    expect(herdCheck(a, match(a))).toBeNull();
  });
  it('agrees with the shortlist, and explains a closed door', () => {
    const base = student();
    const r = match(base);
    const first = r.shortlist[0]!.career.slug;
    expect(herdCheck({ ...base, idea: first }, r)?.verdict).toBe('top');
    const shut = r.ranked.find((f) => f.closed)!;
    expect(herdCheck({ ...base, idea: shut.career.slug }, r)?.verdict).toBe('closed');
  });
});

describe('explanations', () => {
  it('only quotes marks the student gave', () => {
    const a = { ...emptyAnswers(), marks: { Maths: 81 } };
    const r = match(a);
    const text = r.ranked.flatMap((f) => reasonsFor(f, a)).join(' ');
    expect(text).toContain('81% in Maths');
    expect(text).not.toMatch(/undefined|NaN|Physics/);
    expect(r.ranked.flatMap((f) => cautionsFor(f, a)).join(' ')).not.toMatch(/undefined|NaN/);
  });
});

describe('blind choice', () => {
  const list = match(student()).shortlist;
  it('plays every path once and ends with one winner', () => {
    const picks: number[] = [];
    for (let m = nextMatch(list, picks); m; m = nextMatch(list, picks)) picks.push(m.challenger);
    expect(picks).toHaveLength(list.length - 1);
    expect(winner(list, picks)).toBe(list.at(-1));
  });
  it('handles one path and none', () => {
    expect(nextMatch(list.slice(0, 1), [])).toBeNull();
    expect(winner(list.slice(0, 1), [])).toBe(list[0]);
    expect(winner([], [])).toBeNull();
  });
});
