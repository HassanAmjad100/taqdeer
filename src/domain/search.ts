import { CAREERS } from './careers';
import type { Career } from './types';

/** What people here call these jobs. Only true equivalents: a dentist or a pilot is not on the list, and must not be turned into something that is. */
const ALSO: Record<string, readonly string[]> = {
  'software-engineer': ['cs', 'computer science', 'programmer', 'coder', 'software developer', 'web developer', 'app developer', 'game developer', 'it'],
  'data-and-ai-specialist': ['ai', 'ai engineer', 'artificial intelligence', 'data scientist', 'data analyst', 'machine learning', 'ml engineer'],
  'cyber-security-analyst': ['cybersecurity', 'ethical hacker', 'hacker'],
  'electrical-engineer': ['electronics engineer', 'ee'],
  'aerospace-engineer': ['aeronautical engineer', 'space engineer'],
  doctor: ['mbbs', 'surgeon', 'physician', 'medicine', 'dr'],
  pharmacist: ['pharm d', 'pharmd', 'pharmacy'],
  nurse: ['nursing'],
  physiotherapist: ['dpt', 'physio', 'physical therapist'],
  vet: ['dvm', 'veterinarian', 'veterinary doctor', 'animal doctor'],
  'physicist-or-space-scientist': ['astronomer', 'astrophysicist'],
  psychologist: ['therapist', 'counsellor', 'counselor', 'psychology'],
  teacher: ['professor', 'lecturer', 'b ed'],
  lawyer: ['llb', 'advocate', 'barrister', 'law'],
  'diplomat-or-policy-analyst': ['ambassador', 'foreign service', 'international relations'],
  'civil-servant': ['css', 'css officer', 'pms', 'bureaucrat', 'assistant commissioner', 'government officer'],
  accountant: ['ca', 'acca', 'chartered accountant', 'cma', 'auditor'],
  'financial-analyst-or-banker': ['finance', 'investment banker', 'cfa'],
  'business-manager-or-founder': ['bba', 'mba', 'entrepreneur', 'businessman', 'businesswoman', 'startup founder'],
  'marketing-manager': ['digital marketer', 'marketer', 'brand manager'],
  'graphic-designer': ['ui designer', 'ux designer', 'illustrator', 'animator'],
  'fashion-or-textile-designer': ['fashion', 'stylist'],
  'film-and-video-maker': ['filmmaker', 'film director', 'video editor', 'cinematographer'],
  'journalist-or-writer': ['author', 'reporter', 'news anchor', 'copywriter'],
};

export const tidy = (text: string) =>
  text.normalize('NFKC').toLowerCase().replace(/[.'’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const LINK = new Set(['and', 'or']);
const words = (text: string) => tidy(text).split(' ').filter((w) => w && !LINK.has(w));
const ENTRIES = CAREERS.map((career) => {
  const plain = tidy(career.name.replace(/\(.*?\)/, ''));
  const either = plain.split(' or ');
  return { career, exact: new Set([tidy(career.name), plain, ...either, ...(ALSO[career.slug] ?? [])]), words: words(career.name), also: (ALSO[career.slug] ?? []) };
});

/** The career this text names outright, whatever the capitals or dots: "M.B.B.S", "doctor", "CA". */
export function exactCareer(text: string): Career | null {
  const wanted = tidy(text);
  return ENTRIES.find((e) => e.exact.has(wanted))?.career ?? null;
}

/** Single-letter slips: a letter wrong, missing, extra, or two swapped. */
function near(a: string, b: string, limit: number): boolean {
  if (Math.abs(a.length - b.length) > limit) return false;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const swap = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? before[j - 2]! + 1 : Infinity;
      row[j] = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1), swap);
    }
    before = last;
    last = row;
  }
  return last[b.length]! <= limit;
}

/** Best matches first. Empty text gives nothing: the caller shows the whole list. */
export function searchCareers(text: string, most = 8): Career[] {
  const typed = words(text);
  if (typed.length === 0) return [];
  const whole = typed.join(' ');
  const rank = (e: (typeof ENTRIES)[number]): number => {
    if (e.exact.has(tidy(text))) return 0;
    if (e.words.join(' ').startsWith(whole)) return 1;
    if (typed.every((t) => e.words.some((w) => w.startsWith(t)))) return 2;
    if (e.also.some((a) => a.startsWith(whole))) return 3;
    if (whole.length >= 3 && e.also.some((a) => a.split(' ').some((w) => w.startsWith(whole)))) return 4;
    // Only when nothing is spelled right; long words may have two slips.
    if (typed.every((t) => t.length >= 4 && [...e.words, ...e.also.flatMap((a) => a.split(' '))].some((w) => w.length >= 4 && near(t, w, t.length >= 8 ? 2 : 1)))) return 9;
    return Infinity;
  };
  const found = ENTRIES.map((e) => ({ career: e.career, at: rank(e) })).filter((f) => f.at < Infinity);
  const best = found.some((f) => f.at < 9) ? found.filter((f) => f.at < 9) : found;
  return best.sort((a, b) => a.at - b.at).slice(0, most).map((f) => f.career);
}
