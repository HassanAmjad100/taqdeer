import type { Programme } from './types';

export type Budget =
  | { kind: 'within'; year: number }
  | { kind: 'over'; atLeast: number; by: number }
  /** We only know part of the year, so we can't promise it fits. */
  | { kind: 'partial'; atLeast: number }
  | { kind: 'unknown' };

/** The least a first year could cost, from whatever figures were published. */
export function yearCost(fee: Programme['fee']): { amount: number; complete: boolean } | null {
  if (fee.year !== null) return { amount: fee.year, complete: true };
  if (fee.first !== null && fee.second !== null) return { amount: fee.first + fee.second, complete: true };
  if (fee.first !== null) return { amount: fee.first, complete: false };
  // Two ordinary semesters; admission and security deposits come on top.
  if (fee.second !== null) return { amount: fee.second * 2, complete: false };
  return null;
}

/** For sorting only. One published semester would otherwise look like a cheap year. */
export function likelyCost(fee: Programme['fee']): number {
  if (fee.year === null && fee.second === null && fee.first !== null) return fee.first * 2;
  return yearCost(fee)?.amount ?? Number.MAX_SAFE_INTEGER;
}

export function checkBudget(fee: Programme['fee'], budget: number | null): Budget {
  const cost = yearCost(fee);
  if (!cost) return { kind: 'unknown' };
  if (budget !== null && cost.amount > budget) return { kind: 'over', atLeast: cost.amount, by: cost.amount - budget };
  if (!cost.complete) return { kind: 'partial', atLeast: cost.amount };
  return { kind: 'within', year: cost.amount };
}

// en-PK groups digits the Indian way in some browsers (3,50,000). Pakistani fee pages use 350,000.
const plain = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
export const rupees = (n: number) => `Rs ${plain.format(Math.round(n))}`;
