import { readFile } from 'node:fs/promises';
import { expect, finished, saved, seed, test } from './helpers';

test('back button moves one question back, and a reload keeps the place', async ({ page }) => {
  await page.goto('/start/');
  await page.getByRole('button', { name: /go on/ }).click();
  await page.getByRole('button', { name: 'A lot' }).click();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '3');
  await page.goBack();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2');
  await expect(page.getByRole('button', { name: 'A lot' })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2');
});

test('the Back button works after leaving and coming back', async ({ page }) => {
  await seed(page, { ...finished, finished: false, answers: { ...finished.answers, topics: [] } });
  await page.goto('/start/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Pick three things');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '13');
  await expect(page).toHaveURL(/\/start\/$/);
});

test('a double tap does not skip a question', async ({ page }) => {
  await page.goto('/start/');
  await page.getByRole('button', { name: /go on/ }).click();
  await page.getByRole('button', { name: 'A lot' }).dblclick();
  await page.waitForTimeout(700);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '3');
  expect(Object.keys((await saved(page)).answers.interests)).toHaveLength(1);
});

test('number keys answer the questions', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard');
  await page.goto('/start/');
  await page.getByRole('button', { name: /go on/ }).click();
  await page.keyboard.press('4');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '3');
  expect((await saved(page)).answers.interests.r1).toBe(4);
});

test('results page without answers sends them to the questions', async ({ page }) => {
  await page.goto('/paths/');
  await expect(page.getByRole('link', { name: 'Answer the questions' })).toBeVisible();
});

test('marks too low for any degree get an honest answer and a way forward', async ({ page }) => {
  await seed(page, { ...finished, answers: { ...finished.answers, inter: 40 } });
  await page.goto('/paths/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('open at 40%');
  await expect(page.getByText('improvement exams')).toBeVisible();
});

test('damaged or hostile saved data is dropped, not shown or run', async ({ page }) => {
  await seed(page, '{"answers":{"idea":"<img src=x onerror=alert(1)>","inter":"NaN","topics":"x"},"finished":true,"chosen":"javascript:alert(1)","shortlist":["../../etc","gone-programme"]}');
  for (const path of ['/paths/', '/plan/', '/universities/', '/start/']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('main img')).toHaveCount(0);
  }
});

test('an unknown career in the link is ignored', async ({ page }) => {
  await page.goto('/universities/?career=%3Cscript%3Ealert(1)%3C/script%3E');
  await expect(page.locator('.bar')).toContainText('377 programmes');
});

test('a search with no results offers a way out', async ({ page }) => {
  await page.goto('/universities/');
  await page.getByLabel('Search').fill('zzzz (.*)[');
  await expect(page.getByText('Nothing matches all of that')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.bar')).toContainText('377 programmes');
});

test('the plan stops at five, and says so', async ({ page }) => {
  await page.goto('/universities/');
  const add = page.getByRole('button', { name: /^Add / });
  for (let i = 0; i < 5; i++) await add.first().click();
  await add.first().click();
  await expect(page.locator('.tray')).toContainText('Five is the limit');
  expect((await saved(page)).shortlist).toHaveLength(5);
});

test('programme list failing to load can be retried', async ({ page, browserName: _ }) => {
  await page.route(/programmes\.client.*\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export default (' }), { times: 1 });
  test.info().annotations.push({ type: 'note', description: 'The browser caches a failed module, so the page offers a retry and keeps the plan.' });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/universities/');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('calendar file holds only deadlines still ahead', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-30T10:00:00'));
  await seed(page, { ...finished, chosen: 'software-engineer', shortlist: ['lums-lahore-bs-computer-science', 'comsats-lahore-bs-computer-science', 'nust-islamabad-bs-computer-science'] });
  await page.goto('/plan/');
  await expect(page.getByText('28 days left')).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Add deadlines to calendar' }).click()]);
  const text = await readFile(await file.path(), 'utf8');
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  expect(text).toContain('DTSTART;VALUE=DATE:20270117');
});

test('a passed deadline is shown as closed', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-02-10T10:00:00'));
  await seed(page, { ...finished, shortlist: ['lums-lahore-bs-computer-science'] });
  await page.goto('/plan/');
  await expect(page.getByText('Closed on 27 January 2027')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add deadlines to calendar' })).toHaveCount(0);
});

test('clearing takes two taps and removes everything', async ({ page }) => {
  await seed(page, finished);
  await page.goto('/paths/');
  await page.getByRole('button', { name: 'Clear my answers' }).click();
  expect(await saved(page)).not.toBeNull();
  await page.getByRole('button', { name: 'Tap again to clear' }).click();
  expect(await saved(page)).toBeNull();
  await expect(page.getByRole('link', { name: 'Answer the questions' })).toBeVisible();
});

test('a browser that blocks storage is told before the first question', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(window, name, { get() { throw new DOMException('blocked', 'SecurityError'); } });
  });
  await page.goto('/start/');
  await expect(page.getByRole('alert')).toContainText('blocking storage');
});

test('careers and universities can be read without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/universities/nust/');
  await expect(page.getByText('BE Mechanical Engineering')).toBeVisible();
  await page.goto('/start/');
  await expect(page.locator('noscript .note')).toBeVisible();
  await context.close();
});

const box = 'The career people have in mind';
test('the first question works from the keyboard alone', async ({ page }) => {
  await page.goto('/start/');
  await page.getByLabel(box).focus();
  await page.keyboard.type('engin');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  const second = await page.getByRole('option').nth(1).textContent();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel(box)).toHaveValue(second!);
  await expect(page.getByRole('listbox')).toBeHidden();
  await page.getByLabel(box).fill('');
  await expect(page.getByRole('button', { name: 'No idea yet, go on' })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option')).toHaveCount(31);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toBeHidden();
});

test('short forms count, and going straight on keeps them', async ({ page }) => {
  await page.goto('/start/');
  await page.getByLabel(box).fill('M.B.B.S');
  await page.getByRole('button', { name: 'Next' }).click();
  expect((await saved(page)).answers).toMatchObject({ idea: 'doctor', ideaText: null });
});

test('a career we do not have is kept in their words and never run as code', async ({ page }) => {
  await seed(page, { ...finished, answers: { ...finished.answers, idea: null } });
  await page.goto('/start/');
  await page.getByLabel(box).fill('<b>Pilot</b>');
  await expect(page.getByText("not one of our 31 careers")).toBeVisible();
  await page.goto('/paths/');
  await expect(page.locator('.herd-check')).toContainText('You walked in with <b>Pilot</b>');
  await expect(page.locator('.herd-check')).toContainText("isn't on our list yet");
  await expect(page.locator('.path-list > li').first()).toBeVisible();
});
