import { describe, expect, it } from 'vitest';
import { CAREERS } from '../../src/domain/careers';
import { exactCareer, searchCareers } from '../../src/domain/search';
import { parseSession } from '../../src/state/store';

const top = (text: string) => searchCareers(text)[0]?.slug;

describe('finding a career by typing', () => {
  it.each([['doc', 'doctor'], ['MBBS', 'doctor'], ['m.b.b.s.', 'doctor'], ['cs', 'software-engineer'], ['CSS', 'civil-servant'], ['ca', 'accountant'],
    ['software eng', 'software-engineer'], ['docter', 'doctor'], ['enginere', 'software-engineer'], ['mecanical', 'mechanical-engineer'], ['writer', 'journalist-or-writer'], ['LLB', 'lawyer']])('%s', (text, slug) => expect(top(text)).toBe(slug));
  it('finds every career by its own name', () => CAREERS.forEach((c) => { expect(exactCareer(c.name)).toBe(c); expect(top(c.name)).toBe(c.slug); }));
  it('lists all the engineers', () => expect(searchCareers('engineer').filter((c) => /engineer/i.test(c.name)).length).toBe(7));
  it.each(['pilot', 'dentist', 'army officer', 'actor', 'chef', 'cricketer', 'youtuber', '???', '', '   ', '(', 'پائلٹ'])('does not force "%s" into another career', (text) => {
    expect(exactCareer(text)).toBeNull();
    expect(searchCareers(text)).toEqual([]);
  });
  it('never gives one short form to two careers', () => {
    for (const c of ['cs', 'css', 'ca', 'ai', 'it', 'ee', 'dpt', 'dvm', 'bba']) expect(CAREERS.filter((x) => searchCareers(c)[0] === x)).toHaveLength(1);
  });
});

it('cleans saved free text and drops it when a listed career is set', () => {
  const read = (answers: unknown) => parseSession(JSON.stringify({ answers })).answers.ideaText;
  expect(read({ ideaText: `  pi\u202Elot\n${'x'.repeat(90)}` })).toHaveLength(40);
  expect(read({ ideaText: '\u200B ' })).toBeNull();
  expect(read({ ideaText: 7 })).toBeNull();
  expect(read({ idea: 'doctor', ideaText: 'pilot' })).toBeNull();
});
