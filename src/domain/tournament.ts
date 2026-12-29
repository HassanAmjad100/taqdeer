import type { Fit } from './scoring';

/**
 * "Still confused?" The student compares days, not job titles, so status can't
 * sway the pick. The winner stays on until everyone on the shortlist has played.
 */
export interface Match { champion: number; challenger: number }

export const nextMatch = (shortlist: readonly Fit[], picks: readonly number[]): Match | null => {
  const challenger = picks.length + 1;
  if (challenger >= shortlist.length) return null;
  return { champion: picks.at(-1) ?? 0, challenger };
};

export const winner = (shortlist: readonly Fit[], picks: readonly number[]): Fit | null =>
  shortlist.length > 0 && picks.length === shortlist.length - 1 ? (shortlist[picks.at(-1) ?? 0] ?? null) : null;
