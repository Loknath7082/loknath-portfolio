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
  }));

  expect(widths.scrollWidth).toBeLessThanOrEqual(widths.innerWidth);
}

async function expectWithinWidth(
  locator: Locator,
  viewportWidth: number,
  label: string
): Promise<void> {
  const box = await locator.boundingBox();
  expect(box, `${label} should have a bounding box`).not.toBeNull();
  if (!box) {
    return;
  }

  expect(box.x, `${label} should start within the viewport`).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, `${label} should end within the viewport`).toBeLessThanOrEqual(
    viewportWidth
  );
}

test.describe('Portfolio - Cross-device verification', () => {
  test('core content renders with zero runtime errors and no horizontal overflow', async ({
    page,
  }, testInfo) => {
    const viewportWidth = testInfo.project.use.viewport?.width as number;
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

    await expect(page.locator('article.project-card')).toHaveCount(5);
    await expect(page.locator('.proof-pill')).toBeVisible();

    await expect(page.locator('[data-modal-trigger="header-proof"]')).toHaveAttribute(
      'data-modal-trigger',
      'header-proof'
    );

    await expectNoHorizontalOverflow(page);
    expect(runtimeErrors, `Runtime errors on ${testInfo.project.name}`).toHaveLength(0);
  });

  test('hero, all cards, open modal, and close button stay inside the viewport', async ({
    page,
  }, testInfo) => {
    const viewportWidth = testInfo.project.use.viewport?.width as number;
    const runtimeErrors = await openPortfolio(page);

    await expectWithinWidth(page.locator('.hero'), viewportWidth, 'Hero');

    const cards = page.locator('.project-card');
    await expect(cards).toHaveCount(5);
    const cardCount = await cards.count();

    for (let index = 0; index < cardCount; index += 1) {
      await expectWithinWidth(cards.nth(index), viewportWidth, `Card ${index + 1}`);
    }

    const trigger = page.locator('[data-project-id="headervane"]');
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
