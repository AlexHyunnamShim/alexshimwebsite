import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

/*
 * Two routes into a section:
 *   plain  header links and /#experience: the normal page, scrolled to the section
 *   trip   clicking a planet: a flight from the cockpit, then the section on that world (/#mars)
 */

const SECTIONS = {
  about: { planet: 'earth', heading: 'About' },
  experience: { planet: 'mars', heading: 'Experience' },
  projects: { planet: 'saturn', heading: 'Projects' },
  contact: { planet: 'mercury', heading: 'Contact' },
} as const;
type Section = keyof typeof SECTIONS;
const PLANET_HASH = /#(earth|mars|saturn|mercury)$/;

const planet = (page: Page, id: string) =>
  page.locator(`.planet-btn[data-planet='${id}'] .planet-hit`);
const landing = (page: Page) => page.locator('.landing');
const flight = (page: Page) => page.locator('.flight');

async function expectLanded(page: Page, s: Section) {
  await expect(landing(page)).toBeVisible({ timeout: 15_000 });
  await expect(flight(page)).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`#${SECTIONS[s].planet}$`));
  await expect(page.locator('.landing .section__title')).toHaveText(SECTIONS[s].heading);
  await expect(page.locator(`#${s}-title`)).toBeFocused();
  // the page behind can't be reached while landed
  expect(await page.evaluate(() => document.getElementById('main')!.inert)).toBe(true);
  // the section exists once: moved, not copied
  await expect(page.locator(`#${s}`)).toHaveCount(1);
}

async function expectInSpace(page: Page) {
  await expect(landing(page)).toHaveCount(0, { timeout: 15_000 });
  await expect(flight(page)).toHaveCount(0);
  await expect(page).not.toHaveURL(PLANET_HASH);
  expect(await page.evaluate(() => document.getElementById('main')!.inert)).toBe(false);
}

/** Click a planet (from space) and skip the flight with a key. */
async function flyFromSpace(page: Page, s: Section) {
  await planet(page, SECTIONS[s].planet).click({ force: true });
  await expect(flight(page)).toBeVisible();
  await page.keyboard.press('Enter');
  await expectLanded(page, s);
}

/** Hop from one landing to another through its links, skipping the flight. */
async function hop(page: Page, s: Section) {
  await page.locator('.landing__hops').getByRole('link', { name: SECTIONS[s].heading }).click();
  await expect(flight(page)).toBeVisible();
  await page.keyboard.press('Enter');
  await expectLanded(page, s);
}

const ready = async (page: Page, url = '/') => {
  await page.goto(url);
  // the scene is drawn by the browser after load
  await page.locator('.planet-btn').first().waitFor();
};

test.describe('the bug: Back to space after hopping', () => {
  test('one click of Back to space returns to space, however many landings were visited', async ({
    page,
  }) => {
    await ready(page);
    await flyFromSpace(page, 'experience');
    await hop(page, 'projects');
    await hop(page, 'contact');
    await hop(page, 'about');
    await page.locator('.landing__back').click();
    await expectInSpace(page);
    await expect(page.locator('.space-scene')).toBeInViewport();
  });

  test('after a deep link and hops, Back to space still takes one click', async ({ page }) => {
    await page.goto('/#saturn');
    await expectLanded(page, 'projects');
    await hop(page, 'contact');
    await hop(page, 'experience');
    await page.locator('.landing__back').click();
    await expectInSpace(page);
    await expect(page).toHaveURL(/\/(\?.*)?$/);
  });
});

test.describe('history rules', () => {
  test('browser Back and Forward step through the stops, shown without a flight', async ({
    page,
  }) => {
    await ready(page);
    await flyFromSpace(page, 'experience');
    await hop(page, 'projects');
    await hop(page, 'contact');
    await page.goBack();
    await expectLanded(page, 'projects');
    await page.goBack();
    await expectLanded(page, 'experience');
    await page.goForward();
    await expectLanded(page, 'projects');
    await page.goBack();
    await page.goBack();
    await expectInSpace(page);
  });

  test('Back to space returns to where the visitor set off', async ({ page }) => {
    await ready(page);
    await page.evaluate(() => scrollTo(0, 120));
    const y = await page.evaluate(() => scrollY);
    expect(y).toBeGreaterThan(100);
    await flyFromSpace(page, 'about');
    await page.locator('.landing__back').click();
    await expectInSpace(page);
    expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(4);
  });

  test('typing a planet address lands there; an unknown hash stays put', async ({ page }) => {
    await ready(page);
    await page.evaluate(() => (location.hash = 'mercury'));
    await expectLanded(page, 'contact');
    await ready(page, '/#nowhere');
    await page.waitForTimeout(300);
    await expect(landing(page)).toHaveCount(0);
  });
});

test.describe('the plain route', () => {
  for (const s of Object.keys(SECTIONS) as Section[]) {
    test(`/#${s} opens the normal page at ${s}`, async ({ page }) => {
      await page.goto(`/#${s}`);
      await page.waitForTimeout(400);
      await expect(landing(page)).toHaveCount(0);
      await expect(flight(page)).toHaveCount(0);
      await expect(page.locator(`#${s}-title`)).toBeInViewport();
    });
  }

  test('a header link scrolls the page, with no flight and no landing', async ({ page }) => {
    await ready(page);
    await page.locator('.site-header').getByRole('link', { name: 'Experience' }).click();
    await expect(page).toHaveURL(/#experience$/);
    await expect(page.locator('#experience-title')).toBeInViewport();
    await expect(flight(page)).toHaveCount(0);
    await expect(landing(page)).toHaveCount(0);
  });

  test('a header link while landed leaves the planet for the plain page', async ({ page }) => {
    await ready(page);
    await flyFromSpace(page, 'experience');
    await page.locator('.site-header').getByRole('link', { name: 'Contact' }).click();
    await expectInSpace(page);
    await expect(page.locator('#contact-title')).toBeInViewport();
    await expect(page.locator('#experience')).toHaveCount(1);
  });

  test('the résumé downloads from the header and from every landing', async ({ page }) => {
    await ready(page);
    await expect(page.locator('.site-header a[download]')).toHaveAttribute('href', /\.pdf$/);
    for (const s of Object.keys(SECTIONS) as Section[]) {
      await page.goto(`/#${SECTIONS[s].planet}`);
      await expectLanded(page, s);
      await expect(page.locator('.landing__hops a[download]')).toHaveAttribute('href', /\.pdf$/);
    }
  });
});

test.describe('the trip route', () => {
  test('the flight plays by itself and lands within its length', async ({ page }) => {
    await ready(page, '/?fl=3');
    const t0 = Date.now();
    await planet(page, 'mars').click({ force: true });
    await expect(flight(page)).toBeVisible();
    await expect(page.locator('.flight [role=status]')).toContainText('Mars');
    await expectLanded(page, 'experience');
    expect(Date.now() - t0).toBeLessThan(3_000 + 1_500);
  });

  test('a click anywhere skips the flight', async ({ page }) => {
    await ready(page, '/?fl=6');
    await planet(page, 'mercury').click({ force: true });
    await expect(flight(page)).toBeVisible();
    const t0 = Date.now();
    await page.mouse.click(200, 300);
    await expectLanded(page, 'contact');
    expect(Date.now() - t0).toBeLessThan(1_000);
  });

  test('a planet with no section still sends the craft, without landing', async ({ page }) => {
    await ready(page);
    await planet(page, 'jupiter').click({ force: true });
    await page.waitForTimeout(400);
    await expect(flight(page)).toHaveCount(0);
    await expect(landing(page)).toHaveCount(0);
    await expect(page.locator('.planet-btn[data-planet="jupiter"]')).toHaveAttribute(
      'data-selected',
      'true',
    );
  });

  test('a planet already flown to in this visit fades instead of flying again', async ({
    page,
  }) => {
    await ready(page);
    await planet(page, 'mars').click({ force: true });
    await expect(flight(page)).toHaveCount(1);
    await page.keyboard.press('Space');
    await expectLanded(page, 'experience');
    await page.locator('.landing__back').click();
    await expectInSpace(page);
    // let the fade home finish: clicks during a view transition land on its overlay
    await page.waitForFunction(() => !document.documentElement.matches(':active-view-transition'));
    // the second trip to Mars: a quick fade, no flight
    const t0 = Date.now();
    await planet(page, 'mars').click({ force: true });
    await expectLanded(page, 'experience');
    expect(Date.now() - t0).toBeLessThan(1_500);
    // a planet not yet visited still gets its flight
    await page.locator('.landing__hops a', { hasText: 'Projects' }).click();
    await expect(flight(page)).toHaveCount(1);
  });

  test('reduced motion: no flight, a short fade', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await ready(page);
    const t0 = Date.now();
    await planet(page, 'saturn').click({ force: true });
    await expectLanded(page, 'projects');
    expect(Date.now() - t0).toBeLessThan(1_500);
    await expect(flight(page)).toHaveCount(0);
  });
});

test.describe('turning the phone', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test('mid-flight: the flight refits and still lands', async ({ page }) => {
    await ready(page, '/?fl=3');
    await planet(page, 'mars').tap({ force: true });
    await page.waitForTimeout(900);
    await page.setViewportSize({ width: 812, height: 375 });
    await expect(page.locator('.flight__surface')).toHaveAttribute('width', /^(812|1624)$/);
    await expectLanded(page, 'experience');
  });

  test('while landed: stays landed, and the trip home works', async ({ page }) => {
    await page.goto('/#saturn');
    await expectLanded(page, 'projects');
    await page.setViewportSize({ width: 812, height: 375 });
    await page.waitForTimeout(400);
    await expectLanded(page, 'projects');
    await page.locator('.landing__back').click();
    await expectInSpace(page);
    await expect(page.locator('.space-scene')).toHaveAttribute('data-layout', 'short');
  });
});

test.describe('keyboard only', () => {
  test('reach a planet, skip the flight, move around, Escape home with focus restored', async ({
    page,
  }) => {
    await ready(page);
    let found = false;
    for (let i = 0; i < 40 && !found; i++) {
      await page.keyboard.press('Tab');
      found = await page.evaluate(
        () => document.activeElement?.getAttribute('data-planet') === 'mars',
      );
    }
    expect(found).toBe(true);
    await page.keyboard.press('Enter');
    // the flight's skip button takes focus, so Enter (or any key) lands
    await expect(page.locator('.flight__skip')).toBeFocused();
    await page.keyboard.press('Enter');
    await expectLanded(page, 'experience');
    // Tab moves through the landing and the header, never the page behind
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      const behind = await page.evaluate(() => !!document.activeElement?.closest('#main'));
      expect(behind).toBe(false);
    }
    await page.keyboard.press('Escape');
    await expectInSpace(page);
    await expect(page.locator(".planet-btn[data-planet='mars']")).toBeFocused();
  });

  test('Back to space is a real button, reachable from the heading', async ({ page }) => {
    await page.goto('/#mercury');
    await expectLanded(page, 'contact');
    let found = false;
    for (let i = 0; i < 10 && !found; i++) {
      await page.keyboard.press('Shift+Tab');
      found = await page.locator('.landing__back').evaluate((el) => el === document.activeElement);
    }
    expect(found).toBe(true);
    await page.keyboard.press('Enter');
    await expectInSpace(page);
  });
});

test.describe('raw HTML', () => {
  test('carries every section’s text before any script runs', async ({ request }) => {
    const html = await (await request.get('/')).text();
    for (const text of [
      'Machine Learning Engineer',
      'Honours BASc, Computer Engineering',
      'Pocket Front',
      'my inbox is open',
      'Now',
    ]) {
      expect(html, text).toContain(text);
    }
  });
});

test.describe('axe', () => {
  const scan = async (page: Page) => {
    const r = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze();
    return r.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`);
  };

  test('space', async ({ page }) => {
    await ready(page);
    expect(await scan(page)).toEqual([]);
  });
  test('the plain page, scrolled to a section', async ({ page }) => {
    await page.goto('/#projects');
    await page.locator('.planet-btn').first().waitFor();
    expect(await scan(page)).toEqual([]);
  });
  test('mid-flight', async ({ page }) => {
    await ready(page, '/?ff=0.6');
    await planet(page, 'saturn').click({ force: true });
    await page.locator('.flight__surface').waitFor();
    expect(await scan(page)).toEqual([]);
  });
  for (const s of Object.keys(SECTIONS) as Section[]) {
    test(`landed on ${s}`, async ({ page }) => {
      await page.goto(`/#${SECTIONS[s].planet}`);
      await expectLanded(page, s);
      expect(await scan(page)).toEqual([]);
    });
  }
});
