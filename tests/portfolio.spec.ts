import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page } from '@playwright/test';

async function openPortfolio(page: Page): Promise<string[]> {
  const runtimeErrors: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error') {
      runtimeErrors.push(`console error: ${message.text()}`);
    }
  });

  page.on('pageerror', (error) => {
    runtimeErrors.push(`page error: ${error.message}`);
  });

  await page.goto('/');
  await page.waitForLoadState('networkidle');
  return runtimeErrors;
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const widths = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }));

  expect(widths.scrollWidth).toBeLessThanOrEqual(widths.innerWidth);
  expect(widths.bodyScrollWidth).toBeLessThanOrEqual(widths.innerWidth);
}

async function expectNoEmDashes(page: Page): Promise<void> {
  const bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toContain('—');
}

async function expectWithinWidth(
  locator: Locator,
  viewportWidth: number,
  label: string
): Promise<void> {
  const rect = await locator.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return {
      left: box.left,
      right: box.right,
      width: box.width,
      height: box.height,
    };
  });

  expect(rect.width, `${label} should have a visible width`).toBeGreaterThan(0);
  expect(rect.height, `${label} should have a visible height`).toBeGreaterThan(0);
  expect(rect.left, `${label} rect.left should be >= 0`).toBeGreaterThanOrEqual(-0.01);
  expect(rect.right, `${label} rect.right should be <= ${viewportWidth}`).toBeLessThanOrEqual(
    viewportWidth + 0.01
  );
}

async function expectAllWithinWidth(
  page: Page,
  selector: string,
  viewportWidth: number,
  label: string
): Promise<void> {
  const count = await page.locator(selector).count();
  for (let i = 0; i < count; i += 1) {
    await expectWithinWidth(page.locator(selector).nth(i), viewportWidth, `${label} ${i + 1}`);
  }
}

async function getRect(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((el) => {
    const box = el.getBoundingClientRect();
    return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
  });
}

async function getVisibleRect(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((el) => {
    const box = el.getBoundingClientRect();
    return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
  });
}

test.describe('Portfolio - Cross-device verification', () => {
  const testViewports = [
    { width: 360, height: 800, name: '360x800' },
    { width: 390, height: 844, name: '390x844' },
    { width: 768, height: 1024, name: '768x1024' },
    { width: 1366, height: 768, name: '1366x768' },
    { width: 1440, height: 900, name: '1440x900' },
  ];

  // Helper to get visible showcase panel locator
  const visibleShowcasePanel = (page: Page) => page.locator('.showcase-panel[aria-hidden="false"]');

  for (const viewport of testViewports) {
    test(`core content renders with zero runtime errors and no horizontal overflow at ${viewport.name}`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const runtimeErrors = await openPortfolio(page);

      await expect(page.locator('body')).toBeVisible();
      await expect(page.locator('.nav-pill')).toBeVisible();
      await expect(page.locator('h1.hero-name-line')).toContainText('LOKNATH');
      await expect(page.locator('.hero-name-stack')).toContainText('PATEL');
      await expect(page.locator('.hero-role')).toContainText('FULL-STACK');
      await expect(page.locator('.backdrop-text')).toContainText('PORTFOLIO');
      await expect(page.locator('.portrait-img')).toBeVisible();
      await expect(page.locator('#shipped-work-heading')).toBeVisible();
      await expect(page.locator('#stack-heading')).toContainText('STACK I');
      await expect(page.locator('#track-record-heading')).toContainText('BUILT');
      await expect(page.locator('#philosophy-heading')).toContainText('NOT JUST CODE');
      await expect(page.locator('#contact .contact-title')).toContainText("LET'S");

      // Check showcase tabs exist (5 project tabs)
      await expect(page.locator('.project-tab')).toHaveCount(5);
      await expect(page.locator('.proof-pill')).toBeVisible();

      await expect(page.locator('[data-modal-trigger="header-proof"]')).toHaveAttribute(
        'data-modal-trigger',
        'header-proof'
      );

      await expectNoHorizontalOverflow(page);
      expect(runtimeErrors, `Runtime errors on ${testInfo.project.name}`).toHaveLength(0);
    });
  }

  test('hero, all showcase elements, open modal, and close button stay inside the viewport at all viewports', async ({
    page,
  }, testInfo) => {
    const viewportWidth = testInfo.project.use.viewport?.width as number;
    const runtimeErrors = await openPortfolio(page);

    await expectWithinWidth(page.locator('.nav-pill'), viewportWidth, 'Top nav pill');

    const navLabels = ['WORK', 'AUDITS', 'STACK', 'CONTACT'];
    const navLinks = page.locator('.nav-pill .nav-link');
    await expect(navLinks).toHaveCount(navLabels.length);
    await expect(navLinks).toHaveText(navLabels);
    for (let index = 0; index < navLabels.length; index += 1) {
      await expectWithinWidth(navLinks.nth(index), viewportWidth, `Nav link ${navLabels[index]}`);
    }

    await expectWithinWidth(page.locator('.hero'), viewportWidth, 'Hero');
    await expectWithinWidth(page.locator('.hero-grid'), viewportWidth, 'Hero grid');
    await expectWithinWidth(page.locator('.hero-left'), viewportWidth, 'Hero left column');
    await expectWithinWidth(page.locator('.hero-bio'), viewportWidth, 'Hero bio');
    await expectWithinWidth(page.locator('.hero-bio-line'), viewportWidth, 'Hero bio paragraph');

    // Check all section display titles
    await expectAllWithinWidth(page, '.section-display-title', viewportWidth, 'Section display title');

    // Check showcase tabs
    const tabs = page.locator('.project-tab');
    await expect(tabs).toHaveCount(5);
    for (let index = 0; index < 5; index += 1) {
      await expectWithinWidth(tabs.nth(index), viewportWidth, `Showcase tab ${index + 1}`);
    }

    // Check showcase panel (visible one)
    await expectWithinWidth(visibleShowcasePanel(page), viewportWidth, 'Showcase panel');

    // Check track record rows
    await expectAllWithinWidth(page, '.track-record .proof-row', viewportWidth, 'Track record row');
    await expectAllWithinWidth(page, '.track-record .proof-stat', viewportWidth, 'Track record stat');

    // Check manifesto card
    await expectWithinWidth(page.locator('.manifesto-card'), viewportWidth, 'Manifesto card');

    // Check philosophy stack elements
    await expectAllWithinWidth(page, '.philosophy-stack .stack-category-row', viewportWidth, 'Stack category row');
    await expectAllWithinWidth(page, '.philosophy-stack .principle', viewportWidth, 'Principle');

    // Check contact footer elements
    await expectWithinWidth(page.locator('.contact-footer'), viewportWidth, 'Contact footer');
    await expectWithinWidth(page.locator('.contact-title'), viewportWidth, 'Contact title');
    await expectWithinWidth(page.locator('.contact-email-btn'), viewportWidth, 'Contact email button');
    await expectAllWithinWidth(page, '.contact-link', viewportWidth, 'Contact link');
    await expectWithinWidth(page.locator('.contact-signoff'), viewportWidth, 'Contact signoff');

    // Check stack marquee
    await expectWithinWidth(page.locator('.stack-marquee'), viewportWidth, 'Stack marquee');

    const trigger = page.locator('[data-modal-trigger="header-proof"]');
    await trigger.click();

    const modal = page.locator('.modal-overlay');
    await expect(modal).toBeVisible();
    await expect(page.locator('.modal-content')).toBeVisible();

    await expectWithinWidth(page.locator('.modal-content'), viewportWidth, 'Open modal');
    await expectWithinWidth(page.locator('.modal-close'), viewportWidth, 'Close button');

    await expectNoHorizontalOverflow(page);

    await page.locator('.modal-close').click();
    await expect(modal).not.toBeVisible();

    expect(runtimeErrors, `Runtime errors on ${testInfo.project.name}`).toHaveLength(0);
  });

  test('360x800: all elements fit within 360px including track rows, manifesto, modals', async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const runtimeErrors = await openPortfolio(page);
    const viewportWidth = 360;

    const nav = page.locator('.nav-pill');
    await expectWithinWidth(nav, viewportWidth, '360 nav pill');
    const navBox = await nav.boundingBox();
    expect(navBox).not.toBeNull();

    const navLabels = ['WORK', 'AUDITS', 'STACK', 'CONTACT'];
    const navLinks = page.locator('.nav-pill .nav-link');
    await expect(navLinks).toHaveCount(navLabels.length);
    await expect(navLinks).toHaveText(navLabels);

    for (let index = 0; index < navLabels.length; index += 1) {
      const link = navLinks.nth(index);
      await expectWithinWidth(link, viewportWidth, `360 nav link ${navLabels[index]}`);
      const linkBox = await link.boundingBox();
      expect(linkBox).not.toBeNull();
      if (navBox && linkBox) {
        expect(linkBox.x, `${navLabels[index]} left inside nav pill`).toBeGreaterThanOrEqual(
          navBox.x
        );
        expect(
          linkBox.x + linkBox.width,
          `${navLabels[index]} right inside nav pill`
        ).toBeLessThanOrEqual(navBox.x + navBox.width + 0.01);
      }
    }

    // Hero elements
    await expectWithinWidth(page.locator('.hero-grid'), viewportWidth, '360 hero grid');
    await expectWithinWidth(page.locator('.hero-left'), viewportWidth, '360 hero left');
    await expectWithinWidth(page.locator('.hero-bio'), viewportWidth, '360 hero bio');
    await expectWithinWidth(page.locator('.hero-bio-line'), viewportWidth, '360 hero bio paragraph');
    await expectWithinWidth(page.locator('.backdrop-text'), viewportWidth, '360 PORTFOLIO backdrop');

    // Section display titles
    await expectAllWithinWidth(page, '.section-display-title', viewportWidth, '360 Section display title');

    // Showcase tabs
    const tabs = page.locator('.project-tab');
    await expect(tabs).toHaveCount(5);
    for (let index = 0; index < 5; index += 1) {
      await expectWithinWidth(tabs.nth(index), viewportWidth, `360 showcase tab ${index + 1}`);
    }

    // Showcase panel
    await expectWithinWidth(visibleShowcasePanel(page), viewportWidth, '360 showcase panel');

    // Track Record section
    await expectAllWithinWidth(page, '.track-record .proof-row', viewportWidth, '360 Track record row');
    await expectAllWithinWidth(page, '.track-record .proof-stat', viewportWidth, '360 Track record stat');
    await expectWithinWidth(page.locator('.track-title'), viewportWidth, '360 Track title');
    await expectWithinWidth(page.locator('.track-hero-stat'), viewportWidth, '360 Track hero stat');

    // Philosophy & Stack section
    await expectWithinWidth(page.locator('.manifesto-card'), viewportWidth, '360 Manifesto card');
    await expectAllWithinWidth(page, '.philosophy-stack .stack-category-row', viewportWidth, '360 Stack category row');
    await expectAllWithinWidth(page, '.philosophy-stack .principle', viewportWidth, '360 Principle');
    await expectWithinWidth(page.locator('.philosophy-stack'), viewportWidth, '360 Philosophy stack');

    // Stack Marquee
    await expectWithinWidth(page.locator('.stack-marquee'), viewportWidth, '360 Stack marquee');

    // Contact Footer
    await expectWithinWidth(page.locator('.contact-footer'), viewportWidth, '360 Contact footer');
    await expectWithinWidth(page.locator('.contact-title'), viewportWidth, '360 Contact title');
    await expectWithinWidth(page.locator('.contact-email-btn'), viewportWidth, '360 Contact email button');
    await expectAllWithinWidth(page, '.contact-link', viewportWidth, '360 Contact link');
    await expectWithinWidth(page.locator('.contact-signoff'), viewportWidth, '360 Contact signoff');

    // Open modal and check
    await page.locator('[data-modal-trigger="header-proof"]').click();
    const modal = page.locator('.modal-overlay');
    await expect(modal).toBeVisible();
    await expectWithinWidth(page.locator('.modal-content'), viewportWidth, '360 open modal');
    await expectWithinWidth(page.locator('.modal-close'), viewportWidth, '360 close button');
    await expectWithinWidth(page.locator('.modal-title'), viewportWidth, '360 Modal title');
    await expectWithinWidth(page.locator('.modal-lead'), viewportWidth, '360 Modal lead');
    await expectAllWithinWidth(page, '.stat-card', viewportWidth, '360 Stat card');
    await expectAllWithinWidth(page, '.modal-actions a', viewportWidth, '360 Modal action');

    await page.locator('.modal-close').click();
    await expect(modal).not.toBeVisible();

    await expectNoHorizontalOverflow(page);
    expect(runtimeErrors, `Runtime errors on ${testInfo.project.name}`).toHaveLength(0);
  });

  test('PORTFOLIO load reveal animation completes and settles fully visible', async ({
    page,
  }, testInfo) => {
    const runtimeErrors = await openPortfolio(page);

    const backdrop = page.locator('.backdrop-text');
    await expect(backdrop).toBeVisible();

    const animationName = await backdrop.evaluate(
      (element) => getComputedStyle(element).animationName
    );
    expect(animationName).toContain('portfolioReveal');

    await expect
      .poll(
        () =>
          backdrop.evaluate((element) => Number(getComputedStyle(element).opacity)),
        { timeout: 4000 }
      )
      .toBe(1);

    for (const selector of ['.hero-left', '.hero-portrait', '.hero-right']) {
      await expect
        .poll(
          () =>
            page
              .locator(selector)
              .evaluate((element) => Number(getComputedStyle(element).opacity)),
          { timeout: 4000, message: `${selector} should finish its fade-up animation` }
        )
        .toBe(1);
    }

    const fillMode = await backdrop.evaluate(
      (element) => getComputedStyle(element).animationFillMode
    );
    expect(fillMode).toContain('forwards');
    expect(runtimeErrors, `Runtime errors on ${testInfo.project.name}`).toHaveLength(0);
  });

  test('IntersectionObserver scroll reveal marks every .reveal visible and none remain at opacity 0', async ({
    page,
  }, testInfo) => {
    const runtimeErrors = await openPortfolio(page);

    const revealElements = page.locator('.reveal');
    const revealCount = await revealElements.count();
    // Only the ProjectsSection has .reveal class now (ProjectCard was replaced with showcase)
    expect(revealCount).toBeGreaterThanOrEqual(1);

    for (let index = 0; index < revealCount; index += 1) {
      const reveal = revealElements.nth(index);
      await reveal.scrollIntoViewIfNeeded();
      await expect(reveal).toHaveClass(/is-visible/);
      await expect
        .poll(
          () => reveal.evaluate((element) => Number(getComputedStyle(element).opacity)),
          { timeout: 3000, message: `reveal ${index} should fade in to opacity 1` }
        )
        .toBe(1);
    }

    await page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
    });

    await expect(page.locator('.reveal:not(.is-visible)')).toHaveCount(0);
    await expect
      .poll(
        () =>
          page
            .locator('.reveal')
            .evaluateAll((elements) =>
              Math.min(...elements.map((element) => Number(getComputedStyle(element).opacity)))
            ),
        { timeout: 3000 }
      )
      .toBe(1);

    expect(runtimeErrors, `Runtime errors on ${testInfo.project.name}`).toHaveLength(0);
  });

  test('desktop hero fits above the fold at 1366x768 and 1440x900 without colliding with PORTFOLIO', async ({
    page,
  }, testInfo) => {
    const desktopViewports = [
      { width: 1366, height: 768 },
      { width: 1440, height: 900 },
    ];

    for (const viewport of desktopViewports) {
      await page.setViewportSize(viewport);
      const runtimeErrors = await openPortfolio(page);
      const label = `${viewport.width}x${viewport.height}`;

      const backdrop = page.locator('.backdrop-text');
      await expect
        .poll(
          () =>
            backdrop.evaluate((element) => Number(getComputedStyle(element).opacity)),
          { timeout: 4000, message: `${label} PORTFOLIO reveal should settle` }
        )
        .toBe(1);
      await expect
        .poll(
          () =>
            page
              .locator('.hero-right')
              .evaluate((element) => Number(getComputedStyle(element).opacity)),
          { timeout: 4000, message: `${label} hero stats should settle` }
        )
        .toBe(1);

      const requiredAboveFold = [
        ['.hero-name-stack', 'LOKNATH PATEL.'],
        ['.hero-cta', 'VIEW WORK'],
        ['.hero-meta', 'REMOTE WORLDWIDE'],
        ['.portrait-img', 'portrait cutout'],
      ] as const;

      for (const [selector, name] of requiredAboveFold) {
        const locator = page.locator(selector).first();
        await expectWithinWidth(locator, viewport.width, `${label} ${name}`);
        const box = await locator.boundingBox();
        expect(box, `${label} ${name} should have a bounding box`).not.toBeNull();
        if (box) {
          expect(box.y, `${label} ${name} top should be above the fold`).toBeGreaterThanOrEqual(0);
          expect(
            box.y + box.height,
            `${label} ${name} bottom should be above the fold`
          ).toBeLessThanOrEqual(viewport.height);
        }
      }

      const metrics = page.locator('.hero-metrics .metric');
      await expect(metrics).toHaveCount(3);
      for (let index = 0; index < 3; index += 1) {
        const metric = metrics.nth(index);
        await expectWithinWidth(metric, viewport.width, `${label} stat ${index + 1}`);
        const box = await metric.boundingBox();
        expect(box, `${label} stat ${index + 1} should have a bounding box`).not.toBeNull();
        if (box) {
          expect(
            box.y + box.height,
            `${label} stat ${index + 1} bottom should be above the fold`
          ).toBeLessThanOrEqual(viewport.height);
        }
      }

      const metricsBox = await page.locator('.hero-metrics').boundingBox();
      const backdropBox = await backdrop.boundingBox();
      expect(metricsBox).not.toBeNull();
      expect(backdropBox).not.toBeNull();
      if (metricsBox && backdropBox) {
        expect(
          metricsBox.y,
          `${label} stats should sit below the PORTFOLIO backdrop baseline`
        ).toBeGreaterThanOrEqual(backdropBox.y + backdropBox.height - 0.5);
      }

      expect(runtimeErrors, `${label} runtime errors`).toHaveLength(0);
    }
  });

  test('copy email button updates label and restores it', async ({ page }, testInfo) => {
    const runtimeErrors = await openPortfolio(page);

    const emailButton = page.locator('.hero-copy-email[data-copy-email]');
    await expect(emailButton).toBeVisible();
    await expect(emailButton).toContainText('COPY EMAIL');

    await emailButton.click();
    await expect(emailButton).toContainText('COPIED!');

    await page.waitForTimeout(2100);
    await expect(emailButton).toContainText('COPY EMAIL');

    expect(runtimeErrors, `Runtime errors on ${testInfo.project.name}`).toHaveLength(0);
  });

  test('contact footer copy email button works', async ({ page }, testInfo) => {
    const runtimeErrors = await openPortfolio(page);

    const emailButton = page.locator('.contact-email-btn[data-copy-email]');
    await expect(emailButton).toBeVisible();
    await expect(emailButton).toContainText('COPY EMAIL');

    await emailButton.click();
    await expect(emailButton).toContainText('COPIED!');

    await page.waitForTimeout(2100);
    await expect(emailButton).toContainText('COPY EMAIL');

    expect(runtimeErrors, `Runtime errors on ${testInfo.project.name}`).toHaveLength(0);
  });

  // Mandatory geometry assertions to prevent visual regressions
  test('mobile hero geometry: buttons side-by-side, metrics horizontal, PATEL. indented after H', async ({ page }, testInfo) => {
    // Only run on mobile projects (viewport width < 640)
    const projectViewport = testInfo.project.use.viewport;
    if (!projectViewport || projectViewport.width >= 640) {
      test.skip();
    }

    await openPortfolio(page);
    const viewportSize = page.viewportSize();
    if (!viewportSize) throw new Error('Viewport size not available');

    const viewWorkRect = await getRect(page, '.hero-cta');
    const copyEmailRect = await getRect(page, '.hero-copy-email');
    const stat1Rect = await getRect(page, '.hero-metrics .metric:nth-child(1)');
    const stat3Rect = await getRect(page, '.hero-metrics .metric:nth-child(3)');
    const loknathRect = await getRect(page, '.hero-name-line--first');
    const patelRect = await getRect(page, '.hero-name-line--last');

    // Buttons side-by-side in one row
    expect(Math.abs(viewWorkRect.top - copyEmailRect.top), 'VIEW WORK and COPY EMAIL should be horizontally aligned').toBeLessThan(8);

    // All 3 metrics in one horizontal row
    expect(Math.abs(stat1Rect.top - stat3Rect.top), 'All 3 metrics should be in one horizontal row').toBeLessThan(10);

    // PATEL. starts after H of LOKNATH (at least 80px indent) and stays within viewport
    expect(patelRect.left, 'PATEL. should start at least 80px right of LOKNATH').toBeGreaterThanOrEqual(loknathRect.left + 80);
    expect(patelRect.right, 'PATEL. should not overflow viewport').toBeLessThanOrEqual(viewportSize.width - 10);
  });

  test('tablet hero geometry at 820x1180: no huge gap below portrait, 2-column layout active', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await openPortfolio(page);

    const helloRect = await getRect(page, '.hero-greeting');
    const portraitRect = await getRect(page, '.portrait-img');
    const metricsContainerRect = await getRect(page, '.hero-metrics');
    const bioRect = await getRect(page, '.hero-bio');

    // No huge vertical black gap between portrait and Hello, I'm (under 100px)
    expect(helloRect.top - portraitRect.bottom, 'Gap between portrait and greeting should be under 100px').toBeLessThan(100);

    // 2-column layout: metrics container in right column beside bio
    expect(metricsContainerRect.left, 'Metrics should be in right column (left > bio.left + 150)').toBeGreaterThan(bioRect.left + 150);
  });

  test('desktop hero geometry at 1440x900: LOKNATH does not collide with PORTFOLIO backdrop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);

    const loknathRect = await getRect(page, '.hero-name-line--first');
    const backdropTextRect = await getRect(page, '.backdrop-text');

    // LOKNATH should sit cleanly below PORTFOLIO baseline (bottom of LOKNATH >= bottom of PORTFOLIO)
    const belowBaseline = loknathRect.bottom >= backdropTextRect.bottom - 8;

    expect(belowBaseline, 'LOKNATH must sit below PORTFOLIO baseline').toBeTruthy();
  });

  // Zero em dashes anywhere on the page
  test('zero em dashes in visible copy across all viewports', async ({ page }, testInfo) => {
    const viewportWidth = testInfo.project.use.viewport?.width as number;
    await page.setViewportSize({ width: viewportWidth, height: testInfo.project.use.viewport?.height as number });
    await openPortfolio(page);
    await expectNoEmDashes(page);
  });

  test('desktop hero PATEL. indent and no PORTFOLIO collision at 1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);

    const loknathRect = await getRect(page, '.hero-name-line--first');
    const patelRect = await getRect(page, '.hero-name-line--last');
    const backdropTextRect = await getRect(page, '.backdrop-text');
    const viewportWidth = 1440;

    // PATEL. starts visually right at/after the H of LOKNATH (within 15px of LOKNATH's right edge)
    expect(patelRect.left, 'PATEL. should start at/after H of LOKNATH').toBeGreaterThanOrEqual(loknathRect.right - 15);
    // PATEL. stays within viewport (no horizontal overflow)
    expect(patelRect.right, 'PATEL. should not overflow viewport').toBeLessThanOrEqual(viewportWidth);
    // PORTFOLIO backdrop is centered; vertical separation is tested in 'desktop hero fits above the fold'
    // Horizontal overlap with centered PORTFOLIO is expected due to layering design (text-shadow on PATEL., gradient on PORTFOLIO)
    // Verify LOKNATH sits below PORTFOLIO baseline (vertical separation)
    expect(loknathRect.bottom, 'LOKNATH should sit below PORTFOLIO baseline').toBeGreaterThanOrEqual(backdropTextRect.bottom - 8);
  });

  test('WORK THAT SHIPS showcase tab switching updates panel at 1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);

    const showcase = page.locator('.work-showcase');
    await expect(showcase).toBeVisible();

    // Helper to get visible panel elements
    const getVisibleCounter = () => visibleShowcasePanel(page).locator('.showcase-counter');
    const getVisibleTitle = () => visibleShowcasePanel(page).locator('.showcase-title');
    const getVisibleRepoLink = () => visibleShowcasePanel(page).locator('.showcase-link--primary');
    const getVisiblePanel = () => visibleShowcasePanel(page);

    // Tab buttons
    const tabs = page.locator('.project-tab');
    await expect(tabs).toHaveCount(5);

    // Test ALL tabs 01 through 05 with computed-style assertions
    const expectedTabs = [
      { index: 0, counter: '01 / 05', title: 'HeaderVane', repoUrl: 'https://headervane.loklabs.workers.dev' },
      { index: 1, counter: '02 / 05', title: 'Next.js + Prisma Semgrep Rules', repoUrl: 'https://github.com/Loknath7082/nextjs-prisma-security-rules' },
      { index: 2, counter: '03 / 05', title: 'TraceDrop PWA', repoUrl: 'https://tracedrop.loklabs.workers.dev' },
      { index: 3, counter: '04 / 05', title: 'secure-auth-demo', repoUrl: 'https://github.com/Loknath7082/secure-auth-demo' },
      { index: 4, counter: '05 / 05', title: 'nodejs-perf-mistakes', repoUrl: 'https://github.com/Loknath7082/nodejs-perf-mistakes' },
    ];

    for (const expected of expectedTabs) {
      await tabs.nth(expected.index).click();

      const panel = getVisiblePanel();
      
      // Computed-style assertions for full visibility
      await expect(panel).toHaveCSS('opacity', '1');
      await expect(panel).toHaveCSS('visibility', 'visible');
      
      const panelBox = await panel.boundingBox();
      expect(panelBox, `Panel ${expected.counter} should have height >= 180`).not.toBeNull();
      if (panelBox) {
        expect(panelBox.height, `Panel ${expected.counter} height`).toBeGreaterThanOrEqual(180);
        expect(panelBox.width, `Panel ${expected.counter} width`).toBeGreaterThanOrEqual(260);
      }

      // Content assertions
      await expect(getVisibleCounter()).toContainText(expected.counter);
      await expect(getVisibleTitle()).toContainText(expected.title);
      await expect(getVisibleRepoLink()).toHaveAttribute('href', expected.repoUrl);
    }

    // Verify no horizontal overflow
    await expectNoHorizontalOverflow(page);
  });

  test('WORK THAT SHIPS showcase tab switching works at mobile 360x800', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await openPortfolio(page);

    const showcase = page.locator('.work-showcase');
    await expect(showcase).toBeVisible();

    const tabs = page.locator('.project-tab');
    await expect(tabs).toHaveCount(5);

    // Click through all tabs with computed-style assertions
    for (let i = 0; i < 5; i += 1) {
      await tabs.nth(i).click();
      const panel = visibleShowcasePanel(page);
      
      // Computed-style assertions
      await expect(panel).toHaveCSS('opacity', '1');
      await expect(panel).toHaveCSS('visibility', 'visible');
      
      const panelBox = await panel.boundingBox();
      expect(panelBox, `Panel ${i + 1} should have height >= 180`).not.toBeNull();
      if (panelBox) {
        expect(panelBox.height, `Panel ${i + 1} height`).toBeGreaterThanOrEqual(180);
        expect(panelBox.width, `Panel ${i + 1} width`).toBeGreaterThanOrEqual(260);
      }
      
      const counter = panel.locator('.showcase-counter');
      await expect(counter).toContainText(`${String(i + 1).padStart(2, '0')} / 05`);
    }

    await expectNoHorizontalOverflow(page);
  });

  test('WORK THAT SHIPS showcase tab switching works at tablet 768x1024', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await openPortfolio(page);

    const showcase = page.locator('.work-showcase');
    await expect(showcase).toBeVisible();

    const tabs = page.locator('.project-tab');
    await expect(tabs).toHaveCount(5);

    // Click through all tabs with computed-style assertions
    for (let i = 0; i < 5; i += 1) {
      await tabs.nth(i).click();
      const panel = visibleShowcasePanel(page);
      
      // Computed-style assertions
      await expect(panel).toHaveCSS('opacity', '1');
      await expect(panel).toHaveCSS('visibility', 'visible');
      
      const panelBox = await panel.boundingBox();
      expect(panelBox, `Panel ${i + 1} should have height >= 180`).not.toBeNull();
      if (panelBox) {
        expect(panelBox.height, `Panel ${i + 1} height`).toBeGreaterThanOrEqual(180);
        expect(panelBox.width, `Panel ${i + 1} width`).toBeGreaterThanOrEqual(260);
      }
      
      const counter = panel.locator('.showcase-counter');
      await expect(counter).toContainText(`${String(i + 1).padStart(2, '0')} / 05`);
    }

    await expectNoHorizontalOverflow(page);
  });

  test('manifesto card restyled as elevated dark card with SECURITY PRINCIPLE tag', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);

    const manifestoCard = page.locator('.manifesto-card');
    await expect(manifestoCard).toBeVisible();

    // Check for SECURITY PRINCIPLE tag
    const tag = page.locator('.manifesto-tag');
    await expect(tag).toBeVisible();
    await expect(tag).toContainText('SECURITY PRINCIPLE');

    // Check for accent bar
    const accentBar = page.locator('.manifesto-accent-bar');
    await expect(accentBar).toBeVisible();

    // Check quote is present
    const quote = page.locator('.manifesto-quote');
    await expect(quote).toContainText('SHIP THE FEATURE');

    // Verify no horizontal overflow
    await expectNoHorizontalOverflow(page);
  });

  test('compact vertical gap between #philosophy content and footer divider at 1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);

    // Get bottom of philosophy content (last principle or manifesto card)
    const philosophySection = page.locator('#philosophy');
    const philosophyBox = await philosophySection.boundingBox();
    expect(philosophyBox).not.toBeNull();

    // Get top of footer divider (contact-footer has border-top)
    const footer = page.locator('.contact-footer');
    const footerBox = await footer.boundingBox();
    expect(footerBox).not.toBeNull();

    if (philosophyBox && footerBox) {
      const gap = footerBox.y - (philosophyBox.y + philosophyBox.height);
      // Gap should be compact: 64px to 140px (not 250px+)
      expect(gap, 'Gap between philosophy content and footer divider should be <= 140px').toBeLessThanOrEqual(140);
      expect(gap, 'Gap should be reasonable (>= 64px)').toBeGreaterThanOrEqual(64);
    }
  });
});

test.describe('CSP Compliance', () => {
  test('production build serves strict CSP and keeps the built HTML clean', async ({}, testInfo) => {
    const html = readFileSync('dist/index.html', 'utf-8');
    const headers = readFileSync('public/_headers', 'utf-8');

    expect(headers).toContain("Content-Security-Policy: default-src 'self'");
    expect(headers).toContain("script-src 'self'");
    expect(headers).toContain("style-src 'self'");
    expect(headers).toContain('X-Frame-Options: DENY');

    expect(html).not.toMatch(/\sstyle="/);
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)/i);
    expect(html).not.toMatch(/\son\w+="[^"]*"/i);

    expect(html).toMatch(/<script\s[^>]*src="\/scripts\/portfolio\.js"/);
    expect(html).not.toMatch(/https:\/\/fonts\.googleapis|https:\/\/fonts\.gstatic|https:\/\/cdn\./i);
  });
});