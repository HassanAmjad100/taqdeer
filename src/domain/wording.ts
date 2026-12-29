import type { Career } from './types';

/** "Civil servant (CSS)" becomes "a civil servant", for use inside a sentence. */
export function someone(career: Pick<Career, 'name'>): string {
  const plain = career.name.replace(/\s*\(.*?\)/, '');
  const word = plain.charAt(0).toLowerCase() + plain.slice(1);
  return `${/^[aeiou]/.test(word) ? 'an' : 'a'} ${word}`;
}
