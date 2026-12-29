import { CAREERS } from '../domain/careers';
import { INTEREST_QUESTIONS, TOPICS } from '../domain/questions';
import { ORIGINS, STREAMS, SUBJECTS, TALENTS, type Answers } from '../domain/types';

/**
 * One student's session, kept in their own browser. There is no server and no
 * account. Anything read back is treated as untrusted: another tab, an old
 * version of the site or a curious student may have changed it.
 */
export interface Session {
  answers: Answers;
  finished: boolean;
  chosen: string | null;
  budget: number | null;
  shortlist: string[];
  done: string[];
}

export const KEY = 'taqdeer.v1';
export const MAX_SHORTLIST = 5;
export const MAX_IDEA = 40;
export const MAX_BUDGET = 20_000_000;

export const emptyAnswers = (): Answers => ({
  idea: null, ideaText: null, origin: null, interests: {}, topics: [], talents: {}, stream: null,
  inter: null, matric: null, marks: {}, clinical: null, fiveYears: null,
});
export const emptySession = (): Session => ({
  answers: emptyAnswers(), finished: false, chosen: null, budget: null, shortlist: [], done: [],
});

type Bag = Record<string, unknown>;
const bag = (v: unknown): Bag => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Bag) : {});
const oneOf = <T extends string>(list: readonly T[], v: unknown): T | null => (list.includes(v as T) ? (v as T) : null);
const numberIn = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null;
const rating = (v: unknown): number | null => (Number.isInteger(v) ? numberIn(v, 1, 5) : null);
const bool = (v: unknown): boolean | null => (typeof v === 'boolean' ? v : null);
const strings = (v: unknown, max: number): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && /^[a-z0-9-]{1,160}$/.test(x)))].slice(0, max) : [];

/** Free text a student typed. One short line, without control or text-direction characters. */
const words = (v: unknown): string | null =>
  typeof v === 'string' ? v.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, MAX_IDEA) || null : null;

function pick<K extends string>(keys: readonly K[], source: unknown, read: (v: unknown) => number | null): Partial<Record<K, number>> {
  const from = bag(source);
  const out: Partial<Record<K, number>> = {};
  for (const key of keys) {
    const value = Object.hasOwn(from, key) ? read(from[key]) : null;
    if (value !== null) out[key] = value;
  }
  return out;
}

export function parseSession(raw: string | null): Session {
  if (!raw) return emptySession();
  let data: Bag;
  try { data = bag(JSON.parse(raw)); } catch { return emptySession(); }
  const a = bag(data['answers']);
  const slugs = CAREERS.map((c) => c.slug);
  const percent = (v: unknown) => numberIn(v, 0, 100);
  const topics = Array.isArray(a['topics']) ? a['topics'] : [];
  return {
    answers: {
      idea: oneOf(slugs, a['idea']),
      ideaText: oneOf(slugs, a['idea']) ? null : words(a['ideaText']),
      origin: oneOf(ORIGINS, a['origin']),
      interests: pick(INTEREST_QUESTIONS.map((q) => q.id), a['interests'], rating) as Record<string, number>,
      topics: [...new Set(topics.filter((t): t is number => Number.isInteger(t) && t >= 1 && t <= TOPICS.length))].slice(0, 3),
      talents: pick(TALENTS, a['talents'], rating),
      stream: oneOf(STREAMS, a['stream']),
      inter: percent(a['inter']),
      matric: percent(a['matric']),
      marks: pick(SUBJECTS, a['marks'], percent),
      clinical: bool(a['clinical']),
      fiveYears: bool(a['fiveYears']),
    },
    finished: data['finished'] === true,
    chosen: oneOf(slugs, data['chosen']),
    budget: numberIn(data['budget'], 0, MAX_BUDGET),
    shortlist: strings(data['shortlist'], MAX_SHORTLIST),
    done: strings(data['done'], 40),
  };
}

/** Private windows and strict settings can make either storage throw, even on access. */
function findStorage(): Storage | null {
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    try {
      const storage = window[name];
      storage.setItem(`${KEY}.probe`, '1');
      storage.removeItem(`${KEY}.probe`);
      return storage;
    } catch { /* try the next one */ }
  }
  return null;
}

let storage: Storage | null | undefined;
const getStorage = () => (storage === undefined ? (storage = findStorage()) : storage);
export const canRemember = () => getStorage() !== null;

export const load = (): Session => {
  try { return parseSession(getStorage()?.getItem(KEY) ?? null); } catch { return emptySession(); }
};

const listeners = new Set<(s: Session) => void>();
export function save(next: Session): void {
  try { getStorage()?.setItem(KEY, JSON.stringify(next)); } catch { /* full or blocked: keep going in memory */ }
  listeners.forEach((fn) => fn(next));
}

/** Re-reads before writing, so a second tab's change is not overwritten by stale state. */
export function update(change: (s: Session) => Session): Session {
  const next = change(load());
  save(next);
  return next;
}

export function clearAll(): void {
  try { getStorage()?.removeItem(KEY); } catch { /* nothing to clear */ }
  listeners.forEach((fn) => fn(emptySession()));
}

export function subscribe(fn: (s: Session) => void): () => void {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) fn(load()); };
  window.addEventListener('storage', onStorage);
  return () => { listeners.delete(fn); window.removeEventListener('storage', onStorage); };
}
