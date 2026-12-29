import { expect, finished, saved, seed, test } from './helpers';

test('a student goes from the front page to a printed plan', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('main').getByRole('link', { name: 'Find my path' }).first().click();
  await page.getByLabel('The career people have in mind').fill('doct');
  await page.getByRole('option', { name: 'Doctor' }).click();
  await expect(page.getByLabel('The career people have in mind')).toHaveValue('Doctor');
  await page.getByLabel('My family wants it for me').check();
  await page.getByRole('button', { name: 'Next' }).click();

  const loves = ['A lot', 'Not at all', 'Not at all', 'A little', 'A little', 'A little', 'A lot', "It's okay", 'A little', 'A little', 'Not at all', 'A little'];
  for (const [i, answer] of loves.entries()) {
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(i + 2));
    await page.getByRole('button', { name: answer, exact: true }).click();
  }
  for (const topic of ['Machines, cars and electronics', 'Buildings, homes and cities', 'Apps, games and computers']) await page.getByRole('button', { name: topic }).click();
  await expect(page.getByRole('button', { name: 'Animals and plants' })).toBeDisabled();
  await page.getByRole('button', { name: 'Next' }).click();

  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Rate all six')).toBeVisible();
  for (const group of await page.locator('.talents fieldset').all()) await group.getByLabel('Better than most').check();
  await page.getByRole('button', { name: 'Next' }).click();

  await page.getByLabel('Pre-Engineering').check();
  await page.getByLabel('Matric result, %').fill('88');
  await page.getByLabel('Inter result you expect, %').fill('935');
  await expect(page.getByRole('alert')).toContainText('looks like marks');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Add the Inter percentage')).toBeVisible();
  await page.getByLabel('Inter result you expect, %').fill('81%');
  await page.getByLabel('Maths').fill('84');
  await page.getByLabel('Physics').fill('79');
  await page.getByLabel('Chemistry').fill('62');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('group', { name: /blood/ }).getByLabel('No').check();
  await page.getByRole('group', { name: /five years/ }).getByLabel('Yes').check();
  await page.getByRole('button', { name: 'Show my paths' }).click();

  await expect(page).toHaveURL(/\/paths\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('worth a serious look');
  await expect(page.locator('.herd-check')).toContainText("isn't open to you right now");
  await expect(page.locator('.path-list')).toContainText('Mechanical engineer');
  await page.getByRole('listitem').filter({ hasText: 'Mechanical engineer' }).getByRole('button', { name: 'Choose this' }).click();

  await expect(page).toHaveURL(/career=mechanical-engineer/);
  await page.getByLabel('First-year budget, Rs').fill('4 lakh');
  await page.getByLabel('Search').fill('uet');
  const row = page.locator('.programmes li').filter({ hasText: 'BSc Mechanical Engineering' });
  // (82.28 - 0.17*88 - 0.5*81) / 0.33 = 81.3, rounded up
  await expect(row).toContainText("You'd need 82% in the ECAT");
  await row.getByRole('button', { name: /^Add/ }).click();
  await page.getByRole('link', { name: 'Open my plan' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your plan to become a mechanical engineer');
  const share = await page.getByRole('link', { name: 'Send on WhatsApp' }).getAttribute('href');
  expect(decodeURIComponent(share!)).toContain('BSc Mechanical Engineering');
  expect(decodeURIComponent(share!)).not.toMatch(/88|81|400,?000/);
  await page.getByLabel('Domicile certificate').check();
  await page.reload();
  await expect(page.getByLabel('Domicile certificate')).toBeChecked();
});

test('blind choice hides every title until the end', async ({ page }) => {
  await seed(page, finished);
  await page.goto('/paths/');
  await page.getByRole('button', { name: 'Hide the titles' }).click();
  const blind = page.locator('.blind');
  while (await blind.locator('.blind-pair').count()) {
    await expect(blind).not.toContainText(/designer|maker|manager/i);
    await blind.locator('.blind-pair button').first().click();
  }
  await expect(blind.locator('.won-name')).toHaveText('Film and video maker');
  await blind.getByRole('button', { name: 'Go with this one' }).click();
  await expect(page).toHaveURL(/career=film-and-video-maker/);
  expect((await saved(page)).chosen).toBe('film-and-video-maker');
});
