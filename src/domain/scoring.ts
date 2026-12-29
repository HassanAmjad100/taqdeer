import { CAREERS } from './careers';
import { INTEREST_QUESTIONS } from './questions';
import { TRAITS, type Answers, type Career, type Family, type Subject, type Trait } from './types';

/**
 * Every number that shapes a result. They are our judgement and have not been
 * validated on real students yet, so the site says so next to each result.
 */
export const RULES = {
  weights: { interest: 0.4, topic: 0.2, subject: 0.2, talent: 0.2 },
  topicOrder: [1, 0.8, 0.6],
  secondTopic: 0.5,
  markFloor: 40,
  markCeiling: 90,
  fiveYearPenalty: 10,
  lowestShown: 50,
  largestGap: 25,
  perFamily: 2,
  shown: 4,
  flatSpread: 0.25,
  closeCall: 5,
} as const;

export type ClosedReason = 'subjects' | 'marks' | 'clinical';

export interface Fit {
  career: Career;
  score: number;
  /** 0..100. How much the work matches what they enjoy. */
  love: number;
  /** 0..100. How much it matches marks and talents today. */
  strength: number;
  closed: ClosedReason | null;
  condition: boolean;
}

const mean = (values: readonly number[]): number | null =>
  values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
/** 1..5 to 0..1. An unanswered question sits in the middle and pulls nowhere. */
const scale = (n: number | undefined) => (n === undefined ? 0.5 : clamp01((n - 1) / 4));

export function traitProfile(interests: Answers['interests']): Record<Trait, number> {
  const profile = {} as Record<Trait, number>;
  for (const trait of TRAITS) {
    const answered = INTEREST_QUESTIONS.filter((q) => q.trait === trait).map((q) => scale(interests[q.id]));
    profile[trait] = mean(answered) ?? 0.5;
  }
  return profile;
}

function interestFit(career: Career, profile: Record<Trait, number>): number {
  const weights = career.code.length === 3 ? [3, 2, 0.5] : [3, 2];
  const total = weights.reduce((a, b) => a + b, 0);
  return career.code.reduce((sum, trait, i) => sum + profile[trait] * ((weights[i] ?? 0) / total), 0);
}

function topicFit(career: Career, picked: readonly number[]): number {
  let fit = 0;
  career.topics.forEach((topic, i) => {
    const place = topic === undefined ? -1 : picked.indexOf(topic);
    if (place >= 0) fit += (i === 0 ? 1 : RULES.secondTopic) * (RULES.topicOrder[place] ?? 0);
  });
  return Math.min(1, fit);
}

function subjectFit(career: Career, marks: Answers['marks']): number {
  const known = career.subjects.map((s: Subject) => marks[s]).filter((m): m is number => m !== undefined);
  const span = RULES.markCeiling - RULES.markFloor;
  return mean(known.map((m) => clamp01((m - RULES.markFloor) / span))) ?? 0.5;
}

export function fitFor(career: Career, answers: Answers): Fit {
  const w = RULES.weights;
  const interest = interestFit(career, traitProfile(answers.interests));
  const topic = topicFit(career, answers.topics);
  const subject = subjectFit(career, answers.marks);
  const talent = career.talents.reduce((sum, t) => sum + scale(answers.talents[t]), 0) / career.talents.length;

  let score = 100 * (w.interest * interest + w.topic * topic + w.subject * subject + w.talent * talent);
  if (career.fiveYears && answers.fiveYears === false) score -= RULES.fiveYearPenalty;

  const door = career.doors[answers.stream ?? 'undecided'];
  let closed: ClosedReason | null = null;
  if (door === 'closed') closed = 'subjects';
  else if (answers.inter !== null && answers.inter < career.minInter) closed = 'marks';
  else if (career.clinical && answers.clinical === false) closed = 'clinical';

  return {
    career,
    // Floating-point noise would otherwise decide between two exactly equal careers.
    score: Math.round(score * 1e6) / 1e6,
    love: (100 * (w.interest * interest + w.topic * topic)) / (w.interest + w.topic),
    strength: (100 * (w.subject * subject + w.talent * talent)) / (w.subject + w.talent),
    closed,
    condition: door === 'condition',
  };
}

export type Clarity = 'clear' | 'close' | 'flat';

export interface Result {
  /** Three or four careers in most cases, best first. Empty when every path is closed. */
  shortlist: Fit[];
  /** All careers, best first, closed ones included. */
  ranked: Fit[];
  /** Strong matches that something rules out today. */
  missed: Fit[];
  clarity: Clarity;
}

export function match(answers: Answers): Result {
  // Array.prototype.sort is stable, so ties keep the order in careers.ts.
  const ranked = CAREERS.map((career) => fitFor(career, answers)).sort((a, b) => b.score - a.score);
  const shortlist: Fit[] = [];
  const perFamily = new Map<Family, number>();
  for (const fit of ranked) {
    const used = perFamily.get(fit.career.family) ?? 0;
    if (fit.closed || used >= RULES.perFamily) continue;
    const best = shortlist[0];
    if (best && (fit.score < RULES.lowestShown || fit.score < best.score - RULES.largestGap)) break;
    perFamily.set(fit.career.family, used + 1);
    shortlist.push(fit);
    if (shortlist.length === RULES.shown) break;
  }

  const bar = Math.max(60, shortlist[0]?.score ?? 0);
  const missed = ranked.filter((f) => f.closed && f.love >= 60 && f.score >= bar - 5).slice(0, 2);

  const profile = Object.values(traitProfile(answers.interests));
  const spread = Math.max(...profile) - Math.min(...profile);
  const [first, second] = shortlist;
  const clarity: Clarity =
    spread < RULES.flatSpread ? 'flat'
    : first && second && first.score - second.score < RULES.closeCall ? 'close'
    : 'clear';
  return { shortlist, ranked, missed, clarity };
}
