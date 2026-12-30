import { test, expect, type Page } from '@playwright/test';
import { lessons, levels } from '../src/lessons';

/** Record everything that goes wrong silently in the page, so a test can fail on it at the end.
    A Content-Security-Policy violation is reported as a console error, so it is caught here too. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on('console', m => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('pageerror', e => problems.push(`uncaught: ${e.message}`));
  page.on('requestfailed', r => problems.push(`request failed: ${r.url()}`));
  return problems;
}

const steps = lessons.filter(l => l.format === 'steps');

test.describe('every lesson loads and plays through', () => {
  for (const lesson of lessons) {
    test(`${lesson.id}`, async ({ page }) => {
      const problems = watch(page);
      await page.goto(`/#/${lesson.id}/learn/0`);
      // Every lesson format has a stage. Only the diagram formats draw an SVG on it.
      await expect(page.locator('.stage').first()).toBeVisible();

      if (lesson.format === 'steps') {
        await expect(page.locator('.stage svg').first()).toBeVisible();
        // Click "Next" through the whole lesson. The highlighted pip in the step bar must follow along.
        for (let i = 0; i < lesson.steps.length; i++) {
          await expect(page.locator('.pip[aria-current="step"]')).toHaveAttribute('aria-label', new RegExp(`^${i + 1}\\.`));
          await expect(page.locator('.panel h1, .panel h2').first()).toBeVisible();
          if (i < lesson.steps.length - 1) await page.locator('.btn.cta').click();
        }
      }
      expect(problems, 'the page logged errors').toEqual([]);
    });
  }
});

test.describe('the inspect chip and terminal stay on the stage', () => {
  // Reduced motion shows each scene's final frame, so measurements never depend on animation timing.
  test.use({ reducedMotion: 'reduce' });

  for (const lesson of steps) {
    test(`${lesson.id}`, async ({ page }) => {
      const stage = page.locator('.stage').first();
      const strip = page.locator('.strip');

      for (let i = 0; i < lesson.steps.length; i++) {
        // Jump straight to step i with the URL (the Next button is covered by the test above).
        await page.goto(`/#/${lesson.id}/learn/${i}`);
        await expect(stage).toBeVisible();
        if (lesson.steps[i].example) {
          const chip = page.locator('.hotspot');
          await expect(chip, `step ${i + 1} should offer an inspect chip`).toBeVisible();
          const s = (await stage.boundingBox())!;
          const c = (await chip.boundingBox())!;
          expect(c.x, `step ${i + 1}: chip left of stage`).toBeGreaterThanOrEqual(s.x - 1);
          expect(c.x + c.width, `step ${i + 1}: chip right of stage`).toBeLessThanOrEqual(s.x + s.width + 1);
          expect(c.y, `step ${i + 1}: chip above stage`).toBeGreaterThanOrEqual(s.y - 1);

          await chip.click();
          const term = page.locator('.bubble');
          await expect(term, `step ${i + 1}: the terminal should open`).toBeVisible();
          const t = (await term.boundingBox())!;
          const bar = (await strip.boundingBox())!;
          expect(t.x, `step ${i + 1}: terminal left of stage`).toBeGreaterThanOrEqual(s.x - 1);
          expect(t.x + t.width, `step ${i + 1}: terminal right of stage`).toBeLessThanOrEqual(s.x + s.width + 1);
          expect(t.y + t.height, `step ${i + 1}: terminal covers the step bar`).toBeLessThanOrEqual(bar.y + 1);

          await page.keyboard.press('Escape');
          await expect(term, `step ${i + 1}: Esc should close the terminal`).toHaveCount(0);
        }
      }
    });
  }
});

test('the level selector groups lessons by level and track, and only real lessons can be opened', async ({ page }) => {
  await page.goto('/#/pods/learn/0');
  await page.locator('.picker-btn').click();

  await expect(page.getByRole('tab')).toHaveCount(levels.length);

  // The menu opens on the level of the current lesson. Beginner has one track, so its lessons are listed directly.
  await expect(page.getByRole('tab', { selected: true })).toContainText('Beginner');
  const beginner = levels[0].tracks.flatMap(t => t.items);
  await expect(page.locator('.menu .item')).toHaveCount(beginner.length);
  await expect(page.locator('.menu .item:disabled')).toHaveCount(0);

  // Intermediate has several tracks. They start closed, and open when clicked.
  await page.getByRole('tab', { name: /Intermediate/ }).click();
  const intermediate = levels[1].tracks;
  await expect(page.locator('.menu .trk')).toHaveCount(intermediate.length);
  await expect(page.locator('.menu .item')).toHaveCount(0);

  const storage = intermediate.find(t => t.id === 'storage')!;
  await page.locator('.menu .trk').filter({ hasText: storage.title }).click();
  await expect(page.locator('.menu .item')).toHaveCount(storage.items.length);
  await expect(page.locator('.menu .item:disabled'), 'unbuilt lessons must be disabled').toHaveCount(storage.items.filter(i => !i.id).length);

  // Advanced has not been built yet: every track is listed, and nothing in it can be opened.
  await page.getByRole('tab', { name: /Advanced/ }).click();
  await expect(page.locator('.menu .trk')).toHaveCount(levels[2].tracks.length);
  await expect(page.locator('.menu .soonnote')).toBeVisible();

  // A beginner lesson can be opened from the menu, and the URL follows.
  await page.getByRole('tab', { name: /Beginner/ }).click();
  await page.locator('.menu .item').filter({ hasText: 'Services' }).click();
  await expect(page).toHaveURL(/#\/services\/learn/);
  await expect(page.locator('.menu')).toHaveCount(0);
});

test('the site is served with a strict Content-Security-Policy', async ({ request }) => {
  const res = await request.get('/');
  expect(res.ok()).toBe(true);
  const csp = res.headers()['content-security-policy'] ?? '';
  expect(csp, 'CSP header missing').not.toBe('');
  expect(csp).toContain("default-src 'self'");
  expect(csp, "'unsafe-inline' must never be allowed").not.toContain('unsafe-inline');
  expect(csp, "'unsafe-eval' must never be allowed").not.toContain('unsafe-eval');
});
