import { INTEREST_QUESTIONS, TALENT_TEXT, TOPICS } from './questions';
import { traitProfile, type Fit, type Result } from './scoring';
import type { Answers } from './types';

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Reasons quoted from the student's own answers. Nothing here is invented. */
export function reasonsFor({ career }: Fit, answers: Answers): string[] {
  const reasons: string[] = [];
  for (const trait of career.code.slice(0, 2)) {
    const loved = INTEREST_QUESTIONS.filter((q) => q.trait === trait && (answers.interests[q.id] ?? 0) >= 4)
      .sort((a, b) => (answers.interests[b.id] ?? 0) - (answers.interests[a.id] ?? 0))[0];
    if (loved) reasons.push(`You'd enjoy this: "${lowerFirst(loved.text)}".`);
  }

  const topic = answers.topics.find((t) => career.topics.includes(t));
  if (topic !== undefined) reasons.push(`You picked "${lowerFirst(TOPICS[topic - 1] ?? '')}" as something you like.`);

  const talent = [...career.talents].filter((t) => (answers.talents[t] ?? 0) >= 4)[0];
  if (talent) reasons.push(`You say you're good at ${lowerFirst(TALENT_TEXT[talent])}.`);

  const subject = career.subjects.map((s) => ({ s, m: answers.marks[s] })).filter((x) => (x.m ?? 0) >= 70)
    .sort((a, b) => (b.m ?? 0) - (a.m ?? 0))[0];
  if (subject) reasons.push(`You have ${subject.m}% in ${subject.s}, which this uses.`);
  return reasons;
}

export function cautionsFor(fit: Fit, answers: Answers): string[] {
  const { career } = fit;
  const out: string[] = [];
  const weak = career.subjects.filter((s) => (answers.marks[s] ?? 100) < 55);
  if (weak.length) out.push(`${weak.join(' and ')} would need work.`);
  if (career.fiveYears && answers.fiveYears === false) out.push('The degree takes five years, and you said you would rather not.');
  if (fit.condition) out.push('Some universities ask students from your group to take extra Maths first.');
  if (answers.inter === null) out.push(`You need at least ${career.minInter}% in Inter for most of these degrees.`);
  return out;
}

export function closedText(fit: Fit): string {
  switch (fit.closed) {
    case 'subjects': return `It needs different Inter subjects (${fit.career.subjects.join(' and ')}).`;
    case 'marks': return `Most degrees for it ask for ${fit.career.minInter}% in Inter, which is above what you expect.`;
    case 'clinical': return "It means working around blood or illness, and you said that isn't for you.";
    case null: return '';
  }
}

export type Verdict = 'top' | 'open' | 'low' | 'closed';
export interface HerdCheck { verdict: Verdict; fit: Fit; place: number; openCount: number }

/** Compares the career they walked in with against what they told us they enjoy. */
export function herdCheck(answers: Answers, result: Result): HerdCheck | null {
  const fit = answers.idea ? result.ranked.find((f) => f.career.slug === answers.idea) : undefined;
  if (!fit) return null;
  const open = result.ranked.filter((f) => !f.closed);
  const place = open.indexOf(fit) + 1;
  const verdict: Verdict =
    fit.closed ? 'closed'
    : result.shortlist.includes(fit) || place <= 4 ? 'top'
    : place <= Math.ceil(open.length / 3) ? 'open'
    : 'low';
  return { verdict, fit, place, openCount: open.length };
}

/** The student's two strongest interests, for the summary line. */
export function topTraits(answers: Answers) {
  return Object.entries(traitProfile(answers.interests)).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t]) => t);
}
