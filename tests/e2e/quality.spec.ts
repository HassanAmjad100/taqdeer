import AxeBuilder from '@axe-core/playwright';
import { expect, finished, seed, test } from './helpers';

const PAGES = ['/', '/start/', '/paths/', '/careers/', '/careers/doctor/', '/universities/', '/universities/nust/', '/universities/university-of-the-punjab/', '/plan/', '/about/', '/404.html'];

for (const path of PAGES) {
  test(`${path} is accessible, fits the screen and has working links`, async ({ page, request }) => {
    await seed(page, { ...finished, chosen: 'software-engineer', shortlist: ['lums-lahore-bs-computer-science', 'comsats-lahore-bs-computer-science'] });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main')).not.toContainText(/Loading…|undefined|NaN|\[object/);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 4).join(' | ')}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const links = await page.locator('a[href^="/"]').evaluateAll((as) => [...new Set(as.map((a) => (a as HTMLAnchorElement).pathname))]);
    const broken = (await Promise.all(links.map(async (l) => ((await request.get(l)).ok() ? null : l)))).filter(Boolean);
    expect(broken).toEqual([]);
  });
}

test('narrowest phones do not scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seed(page, { ...finished, chosen: 'software-engineer', shortlist: ['lums-lahore-bs-computer-science'] });
  for (const path of PAGES) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
  }
});

test('every page carries a strict content policy', async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    const policy = await page.locator('meta[http-equiv="content-security-policy" i]').getAttribute('content');
    expect(policy).toContain("default-src 'none'");
    expect(policy).toMatch(/script-src 'self' 'sha256-/);
    expect(policy).not.toMatch(/unsafe|\*/);
  }
});

test('the open career list is accessible', async ({ page }) => {
  await page.goto('/start/');
  await page.getByLabel('The career people have in mind').click();
  await expect(page.getByRole('option').first()).toBeVisible();
  await page.waitForTimeout(400); // let the step finish fading in
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
});
