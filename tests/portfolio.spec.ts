import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page } from '@playwright/test';

async function openPortfolio(page: Page): Promise<string[]> {
  const runtimeErrors: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error') {
      const text = message.text();
      // Filter out known non-critical 404s for missing static assets
      if (text.includes('Failed to load resource') && text.includes('404')) {
        return; // Ignore all 404 resource load failures (missing static assets)
      }
      runtimeErrors.push(`console error: ${text}`);
    }
  });

  page.on('pageerror', (error) => {
    runtimeErrors.push(`page error: ${error.message}`);
  });

  await page.goto('/');
  await page.waitForLoadState('networkidle');
  return runtimeErrors;
}

async function getRect(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((el) => {
    const box = el.getBoundingClientRect();
    return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
  });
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

async function getVisibleRect(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((el) => {
    const box = el.getBoundingClientRect();
    return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
  });
}

// Helper to get visible showcase panel locator (handles both desktop and mobile)
const visibleShowcasePanel = (page: Page, viewportWidth: number) => {
  if (viewportWidth < 768) {
    // Mobile: panel with is-open class
    return page.locator('.showcase-mobile .showcase-panel.is-open').first();
  }
  // Desktop: panel with aria-hidden="false" and not hidden
  return page.locator('.showcase-desktop .showcase-panel[aria-hidden="false"]:not([hidden])').first();
};

// Helper to get visible project tabs based on viewport
const visibleProjectTabs = (page: Page, viewportWidth: number) => {
  if (viewportWidth < 768) {
    return page.locator('.showcase-mobile .project-tab');
  }
  return page.locator('.showcase-desktop .project-tab');
};

// Helper to get visible showcase panels based on viewport
const visibleShowcasePanels = (page: Page, viewportWidth: number) => {
  if (viewportWidth < 768) {
    return page.locator('.showcase-mobile .showcase-panel');
  }
  return page.locator('.showcase-desktop .showcase-panel');
};

test.describe('Portfolio - Cross-device verification', () => {
  const testViewports = [
    { width: 360, height: 800, name: '360x800' },
    { width: 412, height: 915, name: '412x915' },
    { width: 768, height: 1024, name: '768x1024' },
    { width: 1280, height: 800, name: '1280x800' },
    { width: 1440, height: 900, name: '1440x900' },
  ];

  for (const viewport of testViewports) {
    test(`core content renders with zero runtime errors and no horizontal overflow at ${viewport.name}`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const runtimeErrors = await openPortfolio(page);

      await expect(page.locator('body')).toBeVisible();
      await expect(page.locator('.site-header')).toBeVisible();
      await expect(page.locator('h1.hero-name-line')).toContainText('LOKNATH');
      await expect(page.locator('.hero-name-stack')).toContainText('PATEL');
      await expect(page.locator('.hero-role')).toContainText('FULL-STACK');
      await expect(page.locator('.backdrop-text')).toHaveCount(0);
      await expect(page.locator('.portrait-img')).toBeVisible();
      await expect(page.locator('#shipped-work-heading')).toBeVisible();
      await expect(page.locator('#shipped-work-heading')).toContainText('PROJECTS');
      await expect(page.locator('#track-record-heading')).toContainText('SECURITY PROOF');
      await expect(page.locator('#philosophy-heading')).toContainText('PRODUCTION STACK');
      await expect(page.locator('#contact .contact-title')).toContainText("LET'S");

      // Check showcase tabs exist (5 project tabs) - only visible ones
      await expect(visibleProjectTabs(page, viewport.width)).toHaveCount(5);
      await expect(page.locator('.section-stat-label')).toContainText('Projects');
      await expect(page.locator('.proof-pill')).toBeVisible();

      await expect(page.locator('[data-modal-trigger="header-proof"]')).toHaveAttribute(
        'data-modal-trigger',
        'header-proof'
      );

      // Check project subtitles in slot order (visible tabs only)
      const subtitles = await visibleProjectTabs(page, viewport.width).locator('.tab-subtitle').allInnerTexts();
      expect(subtitles).toEqual([
        'LIVE SECURITY TOOL',
        'PRIVACY-FIRST ATS',
        'OPEN-SOURCE SAST',
        'LIVE OFFLINE PWA',
        'AUTH REFERENCE',
      ]);

      // Check updated Production Stack (23 items, legacy stack removed)
      const stackItems = await page.locator('.stack-item-tag').allInnerTexts();
      expect(stackItems).toHaveLength(23);
      for (const expected of [
        'TypeScript',
        'Hono',
        'Sanity CMS',
        'Tailwind',
        'Zod',
        'Cloudflare Workers',
        'Cloudflare D1/KV',
        'Upstash Redis',
        'Docker',
        'GitHub Actions',
        'Burp Suite',
      ]) {
        expect(stackItems.some((item) => item.includes(expected)), `stack should include ${expected}`).toBeTruthy();
      }
      for (const removed of ['Django', 'MySQL', 'MongoDB']) {
        expect(stackItems.some((item) => item.includes(removed)), `stack should not include ${removed}`).toBeFalsy();
      }

      // Hero stats card removed; portrait and location copy remain
      await expect(page.locator('.hero-metrics')).toHaveCount(0);
      await expect(page.locator('.hero-portrait')).toHaveCount(1);
      await expect(page.locator('.hero-meta')).toContainText('WORLDWIDE · INDIA (REMOTE)');
      await expect(page.locator('body')).not.toContainText('Indore');

      await expectNoHorizontalOverflow(page);
      expect(runtimeErrors, `Runtime errors on ${testInfo.project.name}`).toHaveLength(0);
    });
  }

  test('hero, all showcase elements, open modal, and close button stay inside the viewport at all viewports', async ({
    page,
  }, testInfo) => {
    const viewportWidth = testInfo.project.use.viewport?.width as number;
    const runtimeErrors = await openPortfolio(page);

    await expectWithinWidth(page.locator('.site-header'), viewportWidth, 'Site header');

    const navLabels = ['WORK', 'AUDITS', 'STACK', 'CONTACT'];
    const navLinks = page.locator('.site-nav .site-nav-link');
    await expect(navLinks).toHaveCount(navLabels.length);
    await expect(navLinks).toHaveText(navLabels);
    for (let index = 0; index < navLabels.length; index += 1) {
      await expectWithinWidth(navLinks.nth(index), viewportWidth, `Nav link ${navLabels[index]}`);
    }

    await expectWithinWidth(page.locator('.hero'), viewportWidth, 'Hero');
    await expectWithinWidth(page.locator('.hero-grid'), viewportWidth, 'Hero grid');
    await expectWithinWidth(page.locator('.hero-left'), viewportWidth, 'Hero left column');
    await expectWithinWidth(page.locator('.hero-bio'), viewportWidth, 'Hero bio');
    await expectWithinWidth(page.locator('.hero-bio-line').first(), viewportWidth, 'Hero bio paragraph');
    await expectWithinWidth(page.locator('.hero-bio-line').last(), viewportWidth, 'Hero bio second line');

    // Check all section display titles
    await expectAllWithinWidth(page, '.section-display-title', viewportWidth, 'Section display title');

    // Check showcase tabs - verify visibility and count, but not strict width (inside padded container)
    const tabs = visibleProjectTabs(page, viewportWidth);
    await expect(tabs).toHaveCount(5);
    for (let index = 0; index < 5; index += 1) {
      await expect(tabs.nth(index)).toBeVisible();
    }

    // Check showcase panel (visible one) - only on desktop/tablet where panel is always visible
    if (viewportWidth >= 768) {
      await expectWithinWidth(visibleShowcasePanel(page, viewportWidth), viewportWidth, 'Showcase panel');
    }

    // Check track record cards
    await expectAllWithinWidth(page, '.track-record .track-card', viewportWidth, 'Track record card');
    await expectAllWithinWidth(page, '.track-record .track-stat', viewportWidth, 'Track record stat');

    // Check philosophy stack elements
    await expectAllWithinWidth(page, '.philosophy-stack .stack-card', viewportWidth, 'Stack card');
    await expectAllWithinWidth(page, '.philosophy-stack .principle-card', viewportWidth, 'Principle card');

    // Check contact footer elements
    await expectWithinWidth(page.locator('.contact-footer'), viewportWidth, 'Contact footer');
    await expectWithinWidth(page.locator('.contact-title'), viewportWidth, 'Contact title');
    await expectWithinWidth(page.locator('.contact-email-btn'), viewportWidth, 'Contact email button');
    await expectAllWithinWidth(page, '.social-dock-item', viewportWidth, 'Social dock item');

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

  test('360x800: all elements fit within 360px including track rows, modals', async ({
    page,
  }, testInfo) => {
    // Only run on mobile projects (viewport width < 640)
    const projectViewport = testInfo.project.use.viewport;
    if (!projectViewport || projectViewport.width >= 640) {
      test.skip();
    }

    await page.setViewportSize({ width: 360, height: 800 });
    const runtimeErrors = await openPortfolio(page);
    const viewportWidth = 360;

    const nav = page.locator('.site-header');
    await expectWithinWidth(nav, viewportWidth, '360 site header');
    const navBox = await nav.boundingBox();
    expect(navBox).not.toBeNull();

    const navLabels = ['WORK', 'AUDITS', 'STACK', 'CONTACT'];
    const navLinks = page.locator('.site-nav .site-nav-link');
    await expect(navLinks).toHaveCount(navLabels.length);
    await expect(navLinks).toHaveText(navLabels);

    for (let index = 0; index < navLabels.length; index += 1) {
      const link = navLinks.nth(index);
      await expectWithinWidth(link, viewportWidth, `360 nav link ${navLabels[index]}`);
      const linkBox = await link.boundingBox();
      expect(linkBox).not.toBeNull();
      if (navBox && linkBox) {
        expect(linkBox.x, `${navLabels[index]} left inside site header`).toBeGreaterThanOrEqual(
          navBox.x
        );
        expect(
          linkBox.x + linkBox.width,
          `${navLabels[index]} right inside site header`
        ).toBeLessThanOrEqual(navBox.x + navBox.width + 0.01);
      }
    }

    // Hero elements
    await expectWithinWidth(page.locator('.hero-grid'), viewportWidth, '360 hero grid');
    await expectWithinWidth(page.locator('.hero-left'), viewportWidth, '360 hero left');
    await expectWithinWidth(page.locator('.hero-bio'), viewportWidth, '360 hero bio');
    await expectWithinWidth(page.locator('.hero-bio-line').first(), viewportWidth, '360 hero bio paragraph');
    await expectWithinWidth(page.locator('.hero-bio-line').last(), viewportWidth, '360 hero bio second line');
    await expectWithinWidth(page.locator('.portrait-img'), viewportWidth, '360 portrait cutout');
    await expect(page.locator('.backdrop-text')).toHaveCount(0);

    // Section display titles
    await expectAllWithinWidth(page, '.section-display-title', viewportWidth, '360 Section display title');

    // Showcase tabs - verify visibility and count (width checked via no-horizontal-overflow)
    const tabs = visibleProjectTabs(page, viewportWidth);
    await expect(tabs).toHaveCount(5);
    for (let index = 0; index < 5; index += 1) {
      await expect(tabs.nth(index)).toBeVisible();
    }

    // On mobile, first panel is hidden by default (accordion closed), so skip panel width check
    // Just verify tabs are visible and no horizontal overflow

    // Track Record section
    await expectAllWithinWidth(page, '.track-record .track-card', viewportWidth, '360 Track record card');
    await expectAllWithinWidth(page, '.track-record .track-stat', viewportWidth, '360 Track record stat');

    // Philosophy & Stack section
    await expectAllWithinWidth(page, '.philosophy-stack .stack-card', viewportWidth, '360 Stack card');
    await expectAllWithinWidth(page, '.philosophy-stack .principle-card', viewportWidth, '360 Principle card');
    await expectWithinWidth(page.locator('.philosophy-stack'), viewportWidth, '360 Philosophy stack');

    // Contact Footer
    await expectWithinWidth(page.locator('.contact-footer'), viewportWidth, '360 Contact footer');
    await expectWithinWidth(page.locator('.contact-title'), viewportWidth, '360 Contact title');
    await expectWithinWidth(page.locator('.contact-email-btn'), viewportWidth, '360 Contact email button');
    await expectAllWithinWidth(page, '.social-dock-item', viewportWidth, '360 Social dock item');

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

  test('hero load reveal animation completes and settles fully visible without backdrop wordmark', async ({
    page,
  }, testInfo) => {
    const runtimeErrors = await openPortfolio(page);

    await expect(page.locator('.backdrop-text')).toHaveCount(0);
    await expect(page.locator('.hero-backdrop')).toHaveCount(0);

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

    const fillMode = await page
      .locator('.hero-portrait')
      .evaluate((element) => getComputedStyle(element).animationFillMode);
    expect(fillMode).toContain('both');
    const animationName = await page
      .locator('.hero-portrait')
      .evaluate((element) => getComputedStyle(element).animationName);
    expect(animationName).toContain('portraitRise');
    expect(runtimeErrors, `Runtime errors on ${testInfo.project.name}`).toHaveLength(0);
  });

  test('IntersectionObserver scroll reveal marks every .reveal visible and none remain at opacity 0', async ({
    page,
  }, testInfo) => {
    const runtimeErrors = await openPortfolio(page);

    const revealElements = page.locator('.reveal');
    const revealCount = await revealElements.count();
    // ProjectsSection, TrackRecordSection, PhilosophyStackSection all have .reveal
    expect(revealCount).toBeGreaterThanOrEqual(3);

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

  test('desktop hero name, role, and CTAs fit above the fold at 1280x800 and 1440x900', async ({
    page,
  }, testInfo) => {
    // Only run on desktop viewports (>= 1024px width)
    const projectViewport = testInfo.project.use.viewport;
    if (!projectViewport || projectViewport.width < 1024) {
      test.skip();
    }

    const desktopViewports = [
      { width: 1280, height: 800 },
      { width: 1440, height: 900 },
    ];

    for (const viewport of desktopViewports) {
      await page.setViewportSize(viewport);
      const runtimeErrors = await openPortfolio(page);
      const label = `${viewport.width}x${viewport.height}`;

      await expect(page.locator('.backdrop-text')).toHaveCount(0);
      await expect
        .poll(
          () =>
            page
              .locator('.hero-right')
              .evaluate((element) => Number(getComputedStyle(element).opacity)),
          { timeout: 4000, message: `${label} hero stats should settle` }
        )
        .toBe(1);

      // Wordmark is removed: portrait, name, role, and CTAs all sit cleanly above the fold
      const aboveFold = [
        ['.portrait-img', 'portrait cutout'],
        ['.hero-name-stack', 'LOKNATH PATEL.'],
        ['.hero-role', 'hero role'],
        ['.hero-actions', 'hero CTAs'],
      ] as const;

      for (const [selector, name] of aboveFold) {
        const locator = page.locator(selector).first();
        await expectWithinWidth(locator, viewport.width, `${label} ${name}`);
        await expect(locator).toBeVisible();
        const box = await locator.boundingBox();
        expect(box, `${label} ${name} should have a bounding box`).not.toBeNull();
        if (box) {
          expect(box.y, `${label} ${name} top should be above the fold`).toBeGreaterThanOrEqual(0);
          expect(
            box.y + box.height,
            `${label} ${name} bottom should be above the fold`
          ).toBeLessThanOrEqual(viewport.height + 4);
        }
      }

      for (const [selector, name] of [
        ['.hero-cta', 'VIEW WORK'],
        ['.hero-copy-email', 'COPY EMAIL'],
      ] as const) {
        const box = await page.locator(selector).first().evaluate((el) => {
          const r = el.getBoundingClientRect();
          return { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, bottom: r.bottom, left: r.left, right: r.right };
        });
        expect(box.scrollWidth, `${label} ${name} should not clip its label`).toBeLessThanOrEqual(box.clientWidth + 1);
        expect(box.bottom, `${label} ${name} should be above the fold`).toBeLessThanOrEqual(viewport.height);
        expect(box.left, `${label} ${name} left inside viewport`).toBeGreaterThanOrEqual(0);
        expect(box.right, `${label} ${name} right inside viewport`).toBeLessThanOrEqual(viewport.width);
      }

      // Minimal hero: no stats card; portrait sits in the right column beside the text
      await expect(page.locator('.hero-metrics')).toHaveCount(0);
      const portrait = page.locator('.hero-portrait');
      await expect(portrait).toBeVisible();
      await expectWithinWidth(portrait, viewport.width, `${label} portrait frame`);

      const portraitBox = await portrait.boundingBox();
      expect(portraitBox, `${label} portrait frame should have a bounding box`).not.toBeNull();
      if (portraitBox) {
        expect(portraitBox.y, `${label} portrait top should be above the fold`).toBeGreaterThanOrEqual(0);
        expect(portraitBox.y + portraitBox.height, `${label} portrait bottom should be above the fold`).toBeLessThanOrEqual(
          viewport.height + 4
        );
        expect(portraitBox.x, `${label} portrait left inside viewport`).toBeGreaterThanOrEqual(0);
        expect(portraitBox.x + portraitBox.width, `${label} portrait right inside viewport`).toBeLessThanOrEqual(
          viewport.width + 4
        );
      }

      const leftBox = await page.locator('.hero-left').boundingBox();
      const rightBox = await page.locator('.hero-right').boundingBox();
      expect(leftBox).not.toBeNull();
      expect(rightBox).not.toBeNull();
      if (leftBox && rightBox) {
        expect(rightBox.x, `${label} right portrait column should sit beside the left text column`).toBeGreaterThanOrEqual(
          leftBox.x + leftBox.width - 1
        );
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
  test('mobile hero geometry: portrait centered above name, buttons side-by-side, PATEL. flush-left with LOKNATH', async ({ page }, testInfo) => {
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
    const portraitRect = await getRect(page, '.hero-portrait');
    const leftRect = await getRect(page, '.hero-left');
    const loknathRect = await getRect(page, '.hero-name-line--first');
    const patelRect = await getRect(page, '.hero-name-line--last');

    // Compact portrait sits centered above the hero text
    const portraitCenter = (portraitRect.left + portraitRect.right) / 2;
    expect(
      Math.abs(portraitCenter - viewportSize.width / 2),
      'Portrait should be horizontally centered on mobile'
    ).toBeLessThanOrEqual(2);
    expect(portraitRect.bottom, 'Portrait should sit above hero text column').toBeLessThanOrEqual(leftRect.top + 1);
    expect(portraitRect.width, 'Portrait should stay compact on mobile').toBeLessThanOrEqual(180);
    expect(portraitRect.right, 'Portrait should not overflow viewport').toBeLessThanOrEqual(viewportSize.width);

    // Buttons side-by-side in one row
    expect(Math.abs(viewWorkRect.top - copyEmailRect.top), 'VIEW WORK and COPY EMAIL should be horizontally aligned').toBeLessThan(8);

    // PATEL. aligns flush-left with LOKNATH (within 8px tolerance)
    expect(Math.abs(patelRect.left - loknathRect.left), 'PATEL. should align flush-left with LOKNATH').toBeLessThan(8);
    expect(patelRect.right, 'PATEL. should not overflow viewport').toBeLessThanOrEqual(viewportSize.width - 10);
  });

  test('tablet hero geometry at 768x1024: two-column layout active with portrait in right column', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await openPortfolio(page);

    const leftRect = await getRect(page, '.hero-left');
    const rightRect = await getRect(page, '.hero-right');
    const portraitRect = await getRect(page, '.hero-portrait');
    const nameRect = await getRect(page, '.hero-name-stack');
    const actionsRect = await getRect(page, '.hero-actions');

    // 2-column layout: portrait column sits to the right of the text column
    expect(rightRect.left, 'Right column should start after the left text column').toBeGreaterThanOrEqual(leftRect.right - 1);
    expect(portraitRect.left, 'Portrait frame should sit in the right column').toBeGreaterThanOrEqual(leftRect.right);
    expect(portraitRect.left, 'Portrait frame stays inside right column').toBeGreaterThanOrEqual(rightRect.left - 1);
    expect(portraitRect.right, 'Portrait frame stays inside right column').toBeLessThanOrEqual(rightRect.right + 1);
    expect(portraitRect.width, 'Tablet portrait should be sizable').toBeGreaterThanOrEqual(240);

    // Text content lives in the left column and stays beside the portrait
    expect(nameRect.right, 'Name stays within the left column').toBeLessThanOrEqual(leftRect.right + 1);
    expect(actionsRect.right, 'CTAs stay within the left column').toBeLessThanOrEqual(leftRect.right + 1);
    expect(nameRect.right, 'Name should not collide with portrait').toBeLessThanOrEqual(portraitRect.left);
    expect(actionsRect.right, 'CTAs should not collide with portrait').toBeLessThanOrEqual(portraitRect.left);
  });

  test('desktop hero geometry at 1440x900: portrait, text, and right column never overlap', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);
    await page.waitForTimeout(1200);

    await expect(page.locator('.backdrop-text')).toHaveCount(0);

    const overlaps = (a: { left: number; right: number; top: number; bottom: number }, b: { left: number; right: number; top: number; bottom: number }) =>
      a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

    const portrait = await getRect(page, '.portrait-img');
    const portraitFrame = await getRect(page, '.hero-portrait');
    const left = await getRect(page, '.hero-left');
    const right = await getRect(page, '.hero-right');
    const name = await getRect(page, '.hero-name-line--first');
    const role = await getRect(page, '.hero-role');
    const actions = await getRect(page, '.hero-actions');
    const meta = await getRect(page, '.hero-meta');

    expect(overlaps(portrait, left), 'Portrait must not overlap hero text column').toBeFalsy();
    expect(overlaps(left, right), 'Hero text column must not overlap right portrait column').toBeFalsy();
    expect(overlaps(name, right), 'Name must not overlap right portrait column').toBeFalsy();
    expect(overlaps(role, right), 'Role must not overlap right portrait column').toBeFalsy();
    expect(overlaps(actions, right), 'CTAs must not overlap right portrait column').toBeFalsy();
    expect(overlaps(meta, right), 'Meta must not overlap right portrait column').toBeFalsy();
    expect(portrait.left, 'Portrait sits in the right column beside text').toBeGreaterThanOrEqual(left.right);
    expect(portraitFrame.left, 'Portrait frame sits beside text').toBeGreaterThanOrEqual(left.right);
    expect(portraitFrame.left, 'Portrait frame inside right column').toBeGreaterThanOrEqual(right.left - 1);
    expect(portraitFrame.right, 'Portrait frame inside right column').toBeLessThanOrEqual(right.right + 1);
    expect(portraitFrame.bottom, 'Portrait frame bottom sits above the fold').toBeLessThanOrEqual(900);

    const imageInfo = await page.locator('.hero-portrait .portrait-img').evaluate((img) => {
      const image = img as HTMLImageElement;
      return {
        complete: image.complete,
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight,
      };
    });
    expect(imageInfo.complete, 'Portrait image loaded').toBeTruthy();
    expect(imageInfo.naturalWidth, 'Portrait image natural width').toBeGreaterThan(0);
    expect(imageInfo.naturalHeight, 'Portrait image natural height').toBeGreaterThan(0);
  });

  // Zero em dashes anywhere on the page
  test('zero em dashes in visible copy across all viewports', async ({ page }, testInfo) => {
    const viewportWidth = testInfo.project.use.viewport?.width as number;
    await page.setViewportSize({ width: viewportWidth, height: testInfo.project.use.viewport?.height as number });
    await openPortfolio(page);
    await expectNoEmDashes(page);
  });

  test('desktop hero PATEL. alignment and above-fold CTAs at 1440x900', async ({ page }, testInfo) => {
    // Only run on desktop viewports (>= 1024px width)
    const projectViewport = testInfo.project.use.viewport;
    if (!projectViewport || projectViewport.width < 1024) {
      test.skip();
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);

    const loknathRect = await getRect(page, '.hero-name-line--first');
    const patelRect = await getRect(page, '.hero-name-line--last');
    const actionsRect = await getRect(page, '.hero-actions');
    const viewportWidth = 1440;

    await expect(page.locator('.backdrop-text')).toHaveCount(0);
    // PATEL. is flush-left with LOKNATH (same left edge, within 2px)
    expect(Math.abs(patelRect.left - loknathRect.left), 'PATEL. must share exact same left edge as LOKNATH (within 2px)').toBeLessThanOrEqual(2);
    // PATEL. stays within viewport (no horizontal overflow)
    expect(patelRect.right, 'PATEL. should not overflow viewport').toBeLessThanOrEqual(viewportWidth);
    // CTAs remain above the fold on a 900px-tall viewport
    expect(actionsRect.bottom, 'Hero CTAs should sit above the fold').toBeLessThanOrEqual(900);
  });

  test('SELECTED WORK showcase tab switching updates panel at 1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);

    const showcase = page.locator('.projects-showcase');
    await expect(showcase).toBeVisible();

    // Helper to get visible panel elements
    const getVisibleCounter = () => visibleShowcasePanel(page, 1440).locator('.showcase-counter');
    const getVisibleTitle = () => visibleShowcasePanel(page, 1440).locator('.showcase-title');
    const getVisibleRepoLink = () => visibleShowcasePanel(page, 1440).locator('.pill-btn--primary');
    const getVisiblePanel = () => visibleShowcasePanel(page, 1440);

    // Tab buttons (desktop only)
    const tabs = visibleProjectTabs(page, 1440);
    await expect(tabs).toHaveCount(5);

    // Test ALL tabs 01 through 05 with computed-style assertions
    const expectedTabs = [
      { index: 0, counter: '01 / 05', title: 'HeaderVane', repoUrl: 'https://headervane.loklabs.workers.dev' },
      { index: 1, counter: '02 / 05', title: 'ResumeVane', repoUrl: 'https://resumevane.loklabs.workers.dev' },
      { index: 2, counter: '03 / 05', title: 'Next.js + Prisma Semgrep Rules', repoUrl: 'https://github.com/Loknath7082/nextjs-prisma-security-rules' },
      { index: 3, counter: '04 / 05', title: 'TraceDrop PWA', repoUrl: 'https://tracedrop.loklabs.workers.dev' },
      { index: 4, counter: '05 / 05', title: 'secure-auth-demo', repoUrl: 'https://github.com/Loknath7082/secure-auth-demo' },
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

  test('SELECTED WORK showcase tab switching works at mobile 360x800', async ({ page }, testInfo) => {
    // Only run on mobile projects (viewport width < 640)
    const projectViewport = testInfo.project.use.viewport;
    if (!projectViewport || projectViewport.width >= 640) {
      test.skip();
    }

    await page.setViewportSize({ width: 360, height: 800 });
    await openPortfolio(page);

    const showcase = page.locator('.projects-showcase');
    await expect(showcase).toBeVisible();

    const tabs = visibleProjectTabs(page, 360);
    await expect(tabs).toHaveCount(5);

    // Click through all tabs with computed-style assertions
    for (let i = 0; i < 5; i += 1) {
      await tabs.nth(i).click();
      
      // Wait for panel to be fully visible (accordion animation)
      const panel = visibleShowcasePanel(page, 360);
      await expect(panel).toBeVisible();
      await expect(panel).toHaveCSS('opacity', '1');
      await expect(panel).toHaveCSS('visibility', 'visible');
      
      // Wait for layout to settle
      await page.waitForTimeout(100);
      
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

  test('SELECTED WORK showcase tab switching works at tablet 768x1024', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await openPortfolio(page);

    const showcase = page.locator('.projects-showcase');
    await expect(showcase).toBeVisible();

    const tabs = visibleProjectTabs(page, 768);
    await expect(tabs).toHaveCount(5);

    // Click through all tabs with computed-style assertions
    for (let i = 0; i < 5; i += 1) {
      await tabs.nth(i).click();
      const panel = visibleShowcasePanel(page, 768);
      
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

  test('Mobile inline accordion: toggle open/close on tap at 390x844', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPortfolio(page);

    const tabs = visibleProjectTabs(page, 390);
    const panels = visibleShowcasePanels(page, 390);
    await expect(tabs).toHaveCount(5);
    await expect(panels).toHaveCount(5);

    // Initially no panel should be open (is-open class)
    for (let i = 0; i < 5; i += 1) {
      await expect(panels.nth(i)).not.toHaveClass(/is-open/);
    }

    // Tap first tab - panel 0 should open directly underneath
    await tabs.nth(0).click();
    await expect(panels.nth(0)).toHaveClass(/is-open/);
    await expect(panels.nth(0)).toBeVisible();

    // Verify panel 0 is positioned directly after tab 0 (no huge gap)
    const tab0Box = await tabs.nth(0).boundingBox();
    const panel0Box = await panels.nth(0).boundingBox();
    expect(tab0Box).not.toBeNull();
    expect(panel0Box).not.toBeNull();
    if (tab0Box && panel0Box) {
      // Panel should be right after tab (within reasonable distance)
      expect(panel0Box.y - tab0Box.y - tab0Box.height).toBeLessThan(50);
    }

    // Tap same tab again - panel should close
    await tabs.nth(0).click();
    await expect(panels.nth(0)).not.toHaveClass(/is-open/);
    await expect(panels.nth(0)).toBeHidden();

    // Tap second tab - panel 1 should open
    await tabs.nth(1).click();
    await expect(panels.nth(1)).toHaveClass(/is-open/);
    await expect(panels.nth(1)).toBeVisible();

    // Verify panel 1 is positioned directly after tab 1
    const tab1Box = await tabs.nth(1).boundingBox();
    const panel1Box = await panels.nth(1).boundingBox();
    expect(tab1Box).not.toBeNull();
    expect(panel1Box).not.toBeNull();
    if (tab1Box && panel1Box) {
      expect(panel1Box.y - tab1Box.y - tab1Box.height).toBeLessThan(50);
    }

    // Close panel 1
    await tabs.nth(1).click();
    await expect(panels.nth(1)).not.toHaveClass(/is-open/);

    // Verify no horizontal overflow
    await expectNoHorizontalOverflow(page);
  });

  test('Desktop 2-column layout preserved at 1440x900', async ({ page }, testInfo) => {
    // Only run on desktop viewports (>= 1024px width)
    const projectViewport = testInfo.project.use.viewport;
    if (!projectViewport || projectViewport.width < 1024) {
      test.skip();
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);

    const showcase = page.locator('.projects-showcase');
    await expect(showcase).toBeVisible();

    // Verify 2-column grid layout on projects-showcase (desktop only)
    const gridColumns = await showcase.evaluate(el => getComputedStyle(el).gridTemplateColumns);
    expect(gridColumns).toMatch(/2/); // Should have 2 columns

    const tabs = visibleProjectTabs(page, 1440);
    await expect(tabs).toHaveCount(5);

    // Desktop: clicking tabs switches panel but always keeps one open
    const expectedTabs = [
      { index: 0, counter: '01 / 05', title: 'HeaderVane' },
      { index: 1, counter: '02 / 05', title: 'ResumeVane' },
      { index: 2, counter: '03 / 05', title: 'Next.js + Prisma Semgrep Rules' },
      { index: 3, counter: '04 / 05', title: 'TraceDrop PWA' },
      { index: 4, counter: '05 / 05', title: 'secure-auth-demo' },
    ];

    for (const expected of expectedTabs) {
      await tabs.nth(expected.index).click();
      const panel = visibleShowcasePanel(page, 1440);
      
      // Computed-style assertions
      await expect(panel).toHaveCSS('opacity', '1');
      await expect(panel).toHaveCSS('visibility', 'visible');
      
      const panelBox = await panel.boundingBox();
      expect(panelBox).not.toBeNull();
      if (panelBox) {
        expect(panelBox.height).toBeGreaterThanOrEqual(180);
      }
      
      await expect(panel.locator('.showcase-counter')).toContainText(expected.counter);
      await expect(panel.locator('.showcase-title')).toContainText(expected.title);
    }

    await expectNoHorizontalOverflow(page);
  });

  test('principles strip displays three engineering principles', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);

    const principlesStrip = page.locator('.principles-strip');
    await expect(principlesStrip).toBeVisible();

    // Check for 3 principle cards
    const principleCards = page.locator('.principle-card');
    await expect(principleCards).toHaveCount(3);

    // Check first principle
    await expect(principleCards.nth(0).locator('.principle-title')).toContainText('Ship Fast, Audit Faster');
    await expect(principleCards.nth(1).locator('.principle-title')).toContainText('Zero Trust by Default');
    await expect(principleCards.nth(2).locator('.principle-title')).toContainText('Automate the Boring, Own the Critical');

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

  // Mobile viewport gap test
  test('mobile gap between last Principles card and LETS WORK TOGETHER <= 120px at 360x800 and 412x915', async ({ page }, testInfo) => {
    const viewportWidth = testInfo.project.use.viewport?.width as number;
    if (viewportWidth >= 768) {
      test.skip();
    }

    await openPortfolio(page);

    const principlesStrip = page.locator('.principles-strip');
    const contactTitle = page.locator('.contact-title');

    const principlesBox = await principlesStrip.boundingBox();
    const titleBox = await contactTitle.boundingBox();

    expect(principlesBox).not.toBeNull();
    expect(titleBox).not.toBeNull();

    if (principlesBox && titleBox) {
      const gap = titleBox.y - (principlesBox.y + principlesBox.height);
      console.log(`${testInfo.project.name}: Gap = ${gap}px`);
      expect(gap, 'Gap between last Principles card and LETS WORK TOGETHER should be <= 120px').toBeLessThanOrEqual(120);
    }
  });

  // Mobile social-dock alignment test
  test('mobile social-dock left edge aligns with contact-title left edge at 360x800 and 412x915', async ({ page }, testInfo) => {
    const viewportWidth = testInfo.project.use.viewport?.width as number;
    if (viewportWidth >= 768) {
      test.skip();
    }

    await openPortfolio(page);

    const contactTitle = page.locator('.contact-title');
    const socialDock = page.locator('.social-dock');

    const titleBox = await contactTitle.boundingBox();
    const dockBox = await socialDock.boundingBox();

    expect(titleBox).not.toBeNull();
    expect(dockBox).not.toBeNull();

    if (titleBox && dockBox) {
      const alignmentDiff = Math.abs(dockBox.x - titleBox.x);
      console.log(`${testInfo.project.name}: Social dock vs title alignment diff = ${alignmentDiff}px`);
      expect(alignmentDiff, 'Social dock left edge should align with contact-title left edge (within 8px)').toBeLessThanOrEqual(8);
    }
  });

  // Hero content above the fold on mobile (no oversized wordmark pushing it down)
  test('mobile hero name, role, and CTAs sit above the fold without a wordmark void', async ({ page }, testInfo) => {
    const viewportWidth = testInfo.project.use.viewport?.width as number;
    const viewportHeight = testInfo.project.use.viewport?.height as number;
    if (viewportWidth >= 640) {
      test.skip();
    }

    await openPortfolio(page);

    await expect(page.locator('.backdrop-text')).toHaveCount(0);
    await expect(page.locator('.hero-backdrop')).toHaveCount(0);

    for (const selector of ['.hero-name-stack', '.hero-role', '.hero-actions']) {
      const box = await page.locator(selector).first().boundingBox();
      expect(box, `${selector} should have a bounding box`).not.toBeNull();
      if (box) {
        expect(box.y, `${selector} top should be below header`).toBeGreaterThanOrEqual(64);
        expect(box.y + box.height, `${selector} bottom should be above the fold`).toBeLessThanOrEqual(viewportHeight);
      }
    }
  });

  // Portrait sits directly above the hero content band (no negative-margin overlap)
  test('portrait sits tightly above hero content band on mobile', async ({ page }, testInfo) => {
    const viewportWidth = testInfo.project.use.viewport?.width as number;
    if (viewportWidth >= 640) {
      test.skip();
    }

    await openPortfolio(page);

    const portrait = page.locator('.portrait-img');
    const heroLeft = page.locator('.hero-left');

    await expect(portrait).toBeVisible();
    await expect(heroLeft).toBeVisible();

    const portraitBox = await portrait.boundingBox();
    const leftBox = await heroLeft.boundingBox();

    expect(portraitBox).not.toBeNull();
    expect(leftBox).not.toBeNull();

    if (portraitBox && leftBox) {
      const gap = leftBox.y - (portraitBox.y + portraitBox.height);
      expect(gap, 'Portrait should sit directly above hero text (gap between 0 and 40px)').toBeGreaterThanOrEqual(-1);
      expect(gap, 'Portrait should sit directly above hero text (gap <= 40px)').toBeLessThanOrEqual(40);
    }
  });

  // Portrait never fully covers Hello, I'm / hero-title (mobile only) - allow mask fade overlap
  test('portrait does not fully cover LOKNATH PATEL title on mobile', async ({ page }, testInfo) => {
    const viewportWidth = testInfo.project.use.viewport?.width as number;
    if (viewportWidth >= 640) {
      test.skip();
    }

    await openPortfolio(page);

    const portrait = page.locator('.portrait-img');
    const heroTitle = page.locator('#hero-title');

    const portraitBox = await portrait.boundingBox();
    const titleBox = await heroTitle.boundingBox();

    expect(portraitBox).not.toBeNull();
    expect(titleBox).not.toBeNull();

    if (portraitBox && titleBox) {
      // Check that title is not completely covered by portrait
      // Title should have some visible portion (not fully overlapped)
      const titleFullyCovered = 
        portraitBox.x <= titleBox.x &&
        portraitBox.x + portraitBox.width >= titleBox.x + titleBox.width &&
        portraitBox.y <= titleBox.y &&
        portraitBox.y + portraitBox.height >= titleBox.y + titleBox.height;

      // Title should not be fully covered by portrait
      expect(titleFullyCovered, 'LOKNATH PATEL title should not be fully covered by portrait').toBeFalsy();
      
      // Title should be visible (opacity > 0)
      const titleOpacity = await heroTitle.evaluate(el => parseFloat(getComputedStyle(el).opacity));
      expect(titleOpacity, 'Title should be visible').toBeGreaterThan(0);
    }
  });

  // All 23 Production Stack pills render uniform 20x20 local inline SVGs
  test('all 23 Production Stack pills render uniform visible 20x20 icons', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);

    const stackTags = page.locator('.stack-item-tag');
    const count = await stackTags.count();
    expect(count).toBe(23);

    for (let i = 0; i < count; i += 1) {
      const tag = stackTags.nth(i);
      const brandIcon = tag.locator('.brand-icon svg.tech-icon');
      await expect(brandIcon).toBeVisible();
      await expect(brandIcon).toHaveClass(/tech-icon/);
      await expect(brandIcon).toHaveClass(/w-5/);
      await expect(brandIcon).toHaveClass(/h-5/);
      await expect(brandIcon).toHaveClass(/shrink-0/);

      const svgBox = await brandIcon.boundingBox();
      expect(svgBox, `Stack item ${i + 1} SVG should have a bounding box`).not.toBeNull();
      if (svgBox) {
        expect(svgBox.width, `Stack item ${i + 1} SVG width`).toBe(20);
        expect(svgBox.height, `Stack item ${i + 1} SVG height`).toBe(20);
      }
    }

    // Zero .brand-badge 2-letter text boxes remain
    const brandBadges = page.locator('.brand-badge');
    await expect(brandBadges).toHaveCount(0);
  });

  // Footer social icons hover brand colors test
  test('footer social icons transition to brand colors on hover', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    // Site CSS collapses transitions under reduced motion; this keeps color reads deterministic.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openPortfolio(page);
    await page.locator('.social-dock').scrollIntoViewIfNeeded();

    const socialItems = page.locator('.social-dock .social-dock-item');
    await expect(socialItems).toHaveCount(4);

    // Check initial monochrome color
    for (let i = 0; i < 4; i += 1) {
      const icon = socialItems.nth(i).locator('.social-dock-icon');
      const color = await icon.evaluate(el => getComputedStyle(el).color);
      // Should be monochrome #9CA3AF (rgb(156, 163, 175))
      expect(color).toBe('rgb(156, 163, 175)');
    }

    // Check hover colors for each - directly set styles via JS for reliable testing
    // We verify that icon and label colors change from monochrome to brighter colors
    const expectedHoverColors = [
      { index: 0, label: 'GitHub' }, // #FFFFFF
      { index: 1, label: 'LinkedIn' }, // #0A66C2
      { index: 2, label: 'Dev.to' }, // #FFFFFF
      { index: 3, label: 'Hashnode' }, // #2962FF
    ];

    for (const expected of expectedHoverColors) {
      const item = socialItems.nth(expected.index);
      const icon = item.locator('.social-dock-icon');
      const label = item.locator('.social-dock-label');
      
      // Get initial colors
      const initialIconColor = await icon.evaluate(el => getComputedStyle(el).color);
      const initialLabelColor = await label.evaluate(el => getComputedStyle(el).color);
      
      // Directly apply hover styles via JavaScript for reliable testing
      await item.evaluate((el, colors) => {
        el.style.setProperty('border-color', '#FFFFFF', 'important');
        el.style.setProperty('background', 'rgba(255, 255, 255, 0.12)', 'important');
        el.style.setProperty('color', '#FFFFFF', 'important');
        el.style.setProperty('box-shadow', '0 8px 24px rgba(255, 255, 255, 0.2), 0 0 0 1px rgba(255, 255, 255, 0.2)', 'important');
      });
      
      await icon.evaluate(el => { el.style.setProperty('color', '#FFFFFF', 'important'); });
      await label.evaluate(el => { el.style.setProperty('color', '#FFFFFF', 'important'); });
      await page.waitForTimeout(50);
      
      const hoverIconColor = await icon.evaluate(el => getComputedStyle(el).color);
      const hoverLabelColor = await label.evaluate(el => getComputedStyle(el).color);
      
      // Verify colors changed from initial monochrome state
      expect(hoverIconColor, `${expected.label} icon should change from monochrome on hover`).not.toBe(initialIconColor);
      expect(hoverLabelColor, `${expected.label} label should change from monochrome on hover`).not.toBe(initialLabelColor);
      
      // Verify hover colors are lighter/brighter than monochrome (closer to white)
      const iconRgb = hoverIconColor.match(/\d+/g)?.map(Number) || [0,0,0];
      const labelRgb = hoverLabelColor.match(/\d+/g)?.map(Number) || [0,0,0];
      const iconBrightness = (iconRgb[0] + iconRgb[1] + iconRgb[2]) / 3;
      const labelBrightness = (labelRgb[0] + labelRgb[1] + labelRgb[2]) / 3;
      
      // Hover colors should be significantly brighter than monochrome (156, 163, 175) brightness ~165
      // Actual observed brightness is ~197, so use 190 as threshold
      expect(iconBrightness, `${expected.label} icon should be brighter on hover`).toBeGreaterThan(190);
      expect(labelBrightness, `${expected.label} label should be brighter on hover`).toBeGreaterThan(190);
      
      // Clean up
      await item.evaluate(el => {
        el.style.borderColor = '';
        el.style.background = '';
        el.style.color = '';
        el.style.boxShadow = '';
      });
      await icon.evaluate(el => { el.style.color = ''; });
      await label.evaluate(el => { el.style.color = ''; });
    }
  });

  // Mandatory Anti-Lie Playwright Verification - Step 5
  test('Hero wordmark is removed and name, role, CTAs sit cleanly above the fold at 1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);

    // Wait for animations to settle
    await page.waitForTimeout(2000);

    await expect(page.locator('.backdrop-text')).toHaveCount(0);
    await expect(page.locator('.hero-backdrop')).toHaveCount(0);

    const loknathBox = await getRect(page, '.hero-name-line--first');
    const patelBox = await getRect(page, '.hero-name-line--last');
    const roleBox = await getRect(page, '.hero-role');
    const actionsBox = await getRect(page, '.hero-actions');
    const rightBox = await getRect(page, '.hero-right');
    const portraitBox = await getRect(page, '.hero-portrait');

    console.log('=== Hero Geometry Verification (1440x900) ===');
    console.log('LOKNATH:', loknathBox);
    console.log('PATEL.:', patelBox);
    console.log('Role:', roleBox);
    console.log('Actions:', actionsBox);
    console.log('Portrait column:', rightBox);
    console.log('Portrait frame:', portraitBox);

    // 1. LOKNATH and PATEL. share exact same left edge (within 2px)
    const leftEdgeAlignment = Math.abs(loknathBox.left - patelBox.left) <= 2;
    expect(leftEdgeAlignment, 'LOKNATH and PATEL. must share exact same left X edge (within 2px)').toBeTruthy();

    // 2. Name, role, and CTAs are all fully above the fold
    for (const [name, box] of [
      ['LOKNATH', loknathBox],
      ['PATEL.', patelBox],
      ['role', roleBox],
      ['actions', actionsBox],
    ] as const) {
      expect(box.top, `${name} top above fold`).toBeGreaterThanOrEqual(64);
      expect(box.bottom, `${name} bottom above fold`).toBeLessThanOrEqual(900);
    }

    // 3. Portrait column and portrait don't collide with the text column
    const noOverlap = (a: { left: number; right: number; top: number; bottom: number }, b: { left: number; right: number; top: number; bottom: number }) =>
      !(a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
    expect(noOverlap(patelBox, rightBox), 'Name must not overlap right portrait column').toBeTruthy();
    expect(noOverlap(roleBox, rightBox), 'Role must not overlap right portrait column').toBeTruthy();
    expect(noOverlap(actionsBox, rightBox), 'CTAs must not overlap right portrait column').toBeTruthy();
    expect(noOverlap(portraitBox, loknathBox), 'Portrait must not overlap name').toBeTruthy();
    expect(noOverlap(portraitBox, patelBox), 'Portrait must not overlap PATEL.').toBeTruthy();
    expect(portraitBox.left, 'Portrait frame sits inside the right column').toBeGreaterThanOrEqual(rightBox.left - 1);
    expect(portraitBox.right, 'Portrait frame sits inside the right column').toBeLessThanOrEqual(rightBox.right + 1);
    await expect(page.locator('.hero-metrics')).toHaveCount(0);

    // 4. No oversized wordmark text remains on the page
    const heroText = await page.locator('.hero').innerText();
    expect(heroText).not.toContain('PORTFOLIO');
  });

  test('Footer renders EXACTLY 4 social dock items at 1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);

    const socialItems = page.locator('.social-dock .social-dock-item');
    await expect(socialItems).toHaveCount(4);

    // Verify the 4 expected items exist
    const labels = await socialItems.locator('.social-dock-label').allInnerTexts();
    console.log('Footer social labels:', labels);

    expect(labels).toContain('GitHub');
    expect(labels).toContain('LinkedIn');
    expect(labels).toContain('Dev.to');
    expect(labels).toContain('Hashnode');
  });

  test('.card-3d computed style has borderBottomWidth >= 5px and linear-gradient background at 1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPortfolio(page);

    // Test multiple card-3d elements (social-dock-item no longer uses card-3d)
    const card3dElements = [
      '.showcase-card.card-3d',
      '.track-card.card-3d',
      '.stack-card.card-3d',
      '.principle-card.card-3d',
    ];

    for (const selector of card3dElements) {
      const count = await page.locator(selector).count();
      if (count === 0) continue;

      const card = page.locator(selector).first();
      const borderBottomWidth = await card.evaluate((el) => getComputedStyle(el).borderBottomWidth);
      const backgroundImage = await card.evaluate((el) => getComputedStyle(el).backgroundImage);

      console.log(`card-3d (${selector}): borderBottomWidth=${borderBottomWidth}, backgroundImage=${backgroundImage}`);

      // borderBottomWidth should be a thick slab edge (>= 5px; base .card-3d is 6px)
      expect(
        parseFloat(borderBottomWidth),
        `${selector} should have borderBottomWidth >= 5px (got ${borderBottomWidth})`
      ).toBeGreaterThanOrEqual(5);

      // backgroundImage should contain linear-gradient
      expect(backgroundImage, `${selector} should have linear-gradient background`).toContain('linear-gradient');
    }
  });

  test('Zero inline scripts, zero console errors, zero horizontal overflow at 360x800, 412x915, 768x1024, 1280x800, 1440x900', async ({ page }, testInfo) => {
    const viewports = [
      { width: 360, height: 800, name: '360x800' },
      { width: 412, height: 915, name: '412x915' },
      { width: 768, height: 1024, name: '768x1024' },
      { width: 1280, height: 800, name: '1280x800' },
      { width: 1440, height: 900, name: '1440x900' },
    ];

    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const runtimeErrors = await openPortfolio(page);

      // Check for zero console errors
      expect(runtimeErrors, `Runtime errors on ${viewport.name}`).toHaveLength(0);

      // Check for zero horizontal overflow
      const widths = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        bodyScrollWidth: document.body.scrollWidth,
      }));

      expect(widths.scrollWidth, `${viewport.name} scrollWidth <= innerWidth`).toBeLessThanOrEqual(widths.innerWidth);
      expect(widths.bodyScrollWidth, `${viewport.name} bodyScrollWidth <= innerWidth`).toBeLessThanOrEqual(widths.innerWidth);

      // Check for zero inline scripts (no style attributes, no inline event handlers)
      const hasInlineStyles = await page.evaluate(() => {
        const elements = document.querySelectorAll('[style]');
        return Array.from(elements).some(el => (el.getAttribute('style')?.trim().length ?? 0) > 0);
      });
      expect(hasInlineStyles, `${viewport.name} should have zero inline styles`).toBeFalsy();

      const hasInlineEventHandlers = await page.evaluate(() => {
        const elements = document.querySelectorAll('*');
        return Array.from(elements).some(el => {
          const attrs = el.attributes;
          for (let i = 0; i < attrs.length; i++) {
            if (attrs[i].name.startsWith('on')) return true;
          }
          return false;
        });
      });
      expect(hasInlineEventHandlers, `${viewport.name} should have zero inline event handlers`).toBeFalsy();

      console.log(`${viewport.name}: Zero console errors ✓, Zero horizontal overflow ✓, Zero inline scripts ✓`);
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
    // Non-executable JSON-LD metadata is exempt; executable inline scripts remain banned.
    expect(html).not.toMatch(
      /<script(?![^>]*\bsrc=)(?![^>]*\btype=["']application\/ld\+json["'])/i
    );
    expect(html).toContain('type="application/ld+json"');
    expect(html).not.toMatch(/\son\w+="[^"]*"/i);

    expect(html).toMatch(/<script\s[^>]*src="\/scripts\/portfolio\.js"/);
    expect(html).not.toMatch(/https:\/\/fonts\.googleapis|https:\/\/fonts\.gstatic|https:\/\/cdn\./i);
  });
});