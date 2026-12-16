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

/** Fly home from a landing: the ship takes off for the Moon; skip the flight. */
async function goHome(page: Page) {
  await page.locator('.landing__back').click();
  await expect(flight(page)).toBeVisible();
  await expect(page.locator('.flight__route')).toContainText('the Moon');
  await page.keyboard.press('Enter');
  await expectInSpace(page);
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
    await goHome(page);
    await expect(page.locator('.space-scene')).toBeInViewport();
  });

  test('after a deep link and hops, Back to space still takes one click', async ({ page }) => {
    await page.goto('/#saturn');
    await expectLanded(page, 'projects');
    await hop(page, 'contact');
    await hop(page, 'experience');
    await goHome(page);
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
    await goHome(page);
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
    // boarding (1 s) + the 3 s flight, with room for a slow machine
    expect(Date.now() - t0).toBeLessThan(1_000 + 3_000 + 1_500);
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

test.describe('where the ship is', () => {
  test('the ship stays parked on the Moon until a planet is picked', async ({ page }) => {
    await ready(page);
    await page.waitForTimeout(2_500);
    await expect(page.locator('.space-scene .craft')).toHaveAttribute('data-parked', 'true');
    await expect(page.locator('#destination')).toHaveValue('moon');
  });

  test('boarding the ship comes before take-off', async ({ page }) => {
    await ready(page);
    await planet(page, 'mars').click({ force: true });
    await expect(flight(page)).toHaveAttribute('data-stage', 'boarding');
    await expect(flight(page)).toHaveAttribute('data-stage', 'flying', { timeout: 3_000 });
  });

  test('every trip to a planet plays the flight, however many times', async ({ page }) => {
    await ready(page);
    for (let i = 0; i < 3; i++) {
      await page.waitForFunction(
        () => !document.documentElement.matches(':active-view-transition'),
      );
      await planet(page, 'mars').click({ force: true });
      await expect(flight(page)).toHaveCount(1);
      await page.keyboard.press('Enter');
      await expectLanded(page, 'experience');
      await goHome(page);
    }
  });

  test('a hop leaves from the planet you are on', async ({ page }) => {
    await ready(page);
    await flyFromSpace(page, 'experience');
    await page.locator('.landing__hops').getByRole('link', { name: 'Projects' }).click();
    await expect(page.locator('.flight__route')).toHaveText(/Mars\s*→\s*Saturn/);
    await expect(page.locator('.flight [role=status]')).toContainText('from Mars');
  });

  test('after a deep link, the first trip leaves from that planet', async ({ page }) => {
    await page.goto('/#saturn');
    await expectLanded(page, 'projects');
    await page.locator('.landing__hops').getByRole('link', { name: 'Contact' }).click();
    await expect(page.locator('.flight__route')).toHaveText(/Saturn\s*→\s*Mercury/);
  });

  test('going home flies from the planet to the Moon, and parks there', async ({ page }) => {
    await ready(page);
    await flyFromSpace(page, 'contact');
    await page.locator('.landing__back').click();
    await expect(page.locator('.flight__route')).toHaveText(/Mercury\s*→\s*the Moon/);
    await page.keyboard.press('Enter');
    await expectInSpace(page);
    await expect(page.locator('.space-scene .craft')).toHaveAttribute('data-parked', 'true');
  });

  test('the ship stands on every world it lands on', async ({ page }) => {
    for (const s of Object.keys(SECTIONS) as Section[]) {
      await page.goto(`/#${SECTIONS[s].planet}`);
      await expectLanded(page, s);
      await expect(page.locator('.landing .landing__ship')).toBeVisible();
    }
  });
});

test.describe('the cockpit', () => {
  for (const [w, h] of [
    [390, 844],
    [812, 375],
    [1280, 800],
  ])
    test(`its readout fits on its screen at ${w}×${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await ready(page, '/?ff=0.4');
      await planet(page, 'saturn').click({ force: true });
      await page.locator('.flight__surface').waitFor();
      await page.waitForTimeout(300);
      const fit = await page.locator('.flight__dash').evaluate((el) => ({
        x: el.scrollWidth - el.clientWidth,
        y: el.scrollHeight - el.clientHeight,
      }));
      expect(fit.x).toBeLessThanOrEqual(1);
      expect(fit.y).toBeLessThanOrEqual(1);
    });
});

test.describe('the résumé', () => {
  for (const [w, h] of [
    [1280, 800],
    [390, 844],
  ])
    test(`reads in place on Mars, nothing downloaded, at ${w}×${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      const downloads: string[] = [];
      page.on('download', (d) => downloads.push(d.suggestedFilename()));
      await page.goto('/#mars');
      await expectLanded(page, 'experience');
      await page.getByRole('button', { name: 'View résumé' }).click();
      const viewer = page.getByRole('dialog', { name: /Résumé/ });
      await expect(viewer).toBeVisible();
      await expect(viewer.getByRole('button', { name: /Close/ })).toBeFocused();
      // its pages are drawn, and their text is there for screen readers
      await expect(viewer.locator('canvas.resume-viewer__page').first()).toBeVisible({
        timeout: 10_000,
      });
      await expect(viewer).toContainText('Alex Shim');
      const page1 = await viewer.locator('canvas').first().boundingBox();
      expect(page1!.width).toBeGreaterThan(w > 600 ? 600 : 330);
      // the bar's controls stay on one line
      const bar = await viewer.locator('.resume-viewer__bar').boundingBox();
      expect(bar!.height).toBeLessThan(70);
      expect(await new AxeBuilder({ page }).include('.resume-viewer').analyze()).toHaveProperty(
        'violations',
        [],
      );
      // Escape closes the viewer, not the landing
      await page.keyboard.press('Escape');
      await expect(viewer).toBeHidden();
      await expect(page).toHaveURL(/#mars$/);
      await expect(landing(page)).toBeVisible();
      await expect(page.getByRole('button', { name: 'View résumé' })).toBeFocused();
      expect(downloads).toEqual([]);
    });

  test('also reads in place on the plain page', async ({ page }) => {
    await page.goto('/#experience');
    await page.getByRole('button', { name: 'View résumé' }).click();
    await expect(page.locator('canvas.resume-viewer__page').first()).toBeVisible({
      timeout: 10_000,
    });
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
    await goHome(page);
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
    // Escape flies home: the skip button takes focus, Enter lands on the Moon
    await page.keyboard.press('Escape');
    await expect(page.locator('.flight__skip')).toBeFocused();
    await page.keyboard.press('Enter');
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
    await expect(flight(page)).toBeVisible();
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
