import { expect, test as base, type Page } from '@playwright/test';

/** Fails any test in which the page logs an error, throws, breaks the CSP or calls another host. */
export const test = base.extend<{ clean: void }>({
  clean: [async ({ page }, use) => {
    const problems: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error' || /Content Security Policy|hydrat/i.test(m.text())) problems.push(m.text()); });
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('request', (r) => { const u = new URL(r.url()); if (!['localhost', ''].includes(u.hostname)) problems.push(`Request to ${u.hostname}`); });
    await use();
    expect(problems).toEqual([]);
  }, { auto: true }],
});
export { expect };

export const finished = {
  answers: {
    idea: 'doctor', origin: 'family', interests: { r1: 3, i1: 3, a1: 5, s1: 3, e1: 4, c1: 2, r2: 4, i2: 2, a2: 5, s2: 4, e2: 4, c2: 2 },
    topics: [10, 8, 5], talents: { Numbers: 2, Words: 4, Drawing: 5, 'Hands-on': 4, People: 4, Planning: 3 }, stream: 'pre-medical',
    inter: 74, matric: 84, marks: { Biology: 66, Chemistry: 61, English: 82 }, clinical: true, fiveYears: true,
  },
  finished: true, chosen: null as string | null, budget: 450000 as number | null, shortlist: [] as string[], done: [] as string[],
};
export const seed = (page: Page, session: unknown) =>
  page.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('taqdeer.v1', s); sessionStorage.setItem('seeded', '1'); } }, typeof session === 'string' ? session : JSON.stringify(session));
export const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('taqdeer.v1') ?? 'null'));
