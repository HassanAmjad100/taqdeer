import { expect, test } from './helpers';

test('a tapped sheep turns around and the count follows', async ({ page }) => {
  await page.goto('/');
  const hint = page.locator('[data-flock-count]');
  await expect(hint).toHaveText('Tap a sheep.');
  await expect(page.locator('.sheep.odd')).toHaveCount(1);
  await page.locator('.sheep.odd').dispatchEvent('pointerdown');
  await expect(hint).toHaveText('Back in line.');
  await page.locator('.sheep').first().dispatchEvent('pointerdown');
  await expect(hint).toHaveText(/^1 of \d+ going their own way\.$/);
});

test('the flock walks, and stops when it is off screen or motion is reduced', async ({ page }) => {
  const running = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  await page.goto('/');
  await expect.poll(running).toBeGreaterThan(50);
  await page.locator('footer').last().scrollIntoViewIfNeeded();
  await expect.poll(running).toBe(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect.poll(running).toBe(0);
});

test('the Urdu word and its caption never touch', async ({ page }) => {
  for (const width of [320, 390, 820, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const word = (await page.locator('.idiom-word path').boundingBox())!;
    const say = (await page.locator('.idiom-say').boundingBox())!;
    expect(say.y - (word.y + word.height)).toBeGreaterThanOrEqual(12);
  }
});

test('the footer leads to who made the site', async ({ page }) => {
  await page.goto('/careers/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Hassan Amjad' }).click();
  await expect(page).toHaveURL(/\/about\/#maker$/);
  await expect(page.getByRole('heading', { name: /I'm Hassan Amjad/ })).toBeInViewport();
});

test('the photo of the maker loads', async ({ page }) => {
  await page.goto('/about/#maker');
  const photo = page.getByRole('img', { name: 'Hassan Amjad' });
  await photo.scrollIntoViewIfNeeded();
  await expect.poll(() => photo.evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBe(800);
});

test('the LinkedIn button points at the right profile', async ({ page }) => {
  for (const path of ['/', '/about/']) {
    await page.goto(path);
    await expect(page.getByRole('link', { name: 'Message me on LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/hassan-amjad-ali/');
  }
});
