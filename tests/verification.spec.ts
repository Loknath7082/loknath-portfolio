import { test, expect, type Page } from '@playwright/test';

const EXPECTED_TITLE = 'Loknath Patel | Full-Stack & Automation Engineer';
const RESUME_VANE_SUMMARY =
  'Privacy-first ATS resume checker & AI tailor with sandboxed client-side PDF/DOCX parsing, Aho-Corasick scoring, SHA-256 Magic Pass auth, and KV rate limiting.';

const VIEWPORTS = [
  { name: 'mobile 375x812', width: 375, height: 812 },
  { name: 'tablet 768x1024', width: 768, height: 1024 },
  { name: 'desktop 1440x900', width: 1440, height: 900 },
] as const;

type Rect = { left: number; right: number; top: number; bottom: number; width: number; height: number };

async function rectOf(page: Page, selector: string): Promise<Rect> {
  const rect = await page.locator(selector).first().evaluate((el) => {
    const b = el.getBoundingClientRect();
    return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height };
  });
  expect(rect.width, `${selector} should have a visible width`).toBeGreaterThan(0);
  expect(rect.height, `${selector} should have a visible height`).toBeGreaterThan(0);
  return rect;
}

function overlaps(a: Rect, b: Rect, tolerance = 1): boolean {
  return (
    a.left < b.right - tolerance &&
    a.right > b.left + tolerance &&
    a.top < b.bottom - tolerance &&
    a.bottom > b.top + tolerance
  );
}

for (const viewport of VIEWPORTS) {
  test(`verification ${viewport.name}: metadata, content, layout, assets, and zero runtime errors`, async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    const badResponses: string[] = [];

    page.on('console', (message) => {
      if (message.type() === 'error') {
        consoleErrors.push(`console error: ${message.text()}`);
      }
    });
    page.on('pageerror', (error) => {
      consoleErrors.push(`page error: ${error.message}`);
    });
    page.on('response', (response) => {
      if (response.status() >= 400) {
        badResponses.push(`${response.status()} ${response.url()}`);
      }
    });
    page.on('requestfailed', (req) => {
      badResponses.push(`request failed: ${req.url()} (${req.failure()?.errorText ?? 'unknown'})`);
    });

    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1800);

    // ---------- 1. Document metadata, Open Graph, Twitter, canonical ----------
    await expect(page).toHaveTitle(EXPECTED_TITLE);
    const meta = await page.evaluate(() => {
      const get = (selector: string) => document.querySelector(selector)?.getAttribute('content') ?? '';
      return {
        description: get('meta[name="description"]'),
        ogTitle: get('meta[property="og:title"]'),
        ogDescription: get('meta[property="og:description"]'),
        ogImage: get('meta[property="og:image"]'),
        ogImageWidth: get('meta[property="og:image:width"]'),
        ogImageHeight: get('meta[property="og:image:height"]'),
        ogImageType: get('meta[property="og:image:type"]'),
        ogImageAlt: get('meta[property="og:image:alt"]'),
        twitterTitle: get('meta[name="twitter:title"]'),
        twitterImage: get('meta[name="twitter:image"]'),
        twitterImageAlt: get('meta[name="twitter:image:alt"]'),
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '',
        faviconSvg: document.querySelector('link[rel="icon"][type="image/svg+xml"]')?.getAttribute('href') ?? '',
        faviconIco: document.querySelector('link[rel="icon"][type="image/x-icon"]')?.getAttribute('href') ?? '',
        jsonLd: document.querySelector('script[type="application/ld+json"]')?.textContent ?? '',
      };
    });

    expect(meta.description.length).toBeGreaterThan(20);
    expect(meta.ogTitle).toBe(EXPECTED_TITLE);
    expect(meta.ogDescription).toBe(meta.description);
    expect(meta.twitterTitle).toBe(EXPECTED_TITLE);
    expect(meta.ogImage).toMatch(/^https?:\/\/.+\/og-image\.png$/);
    expect(meta.ogImageWidth).toBe('1200');
    expect(meta.ogImageHeight).toBe('630');
    expect(meta.ogImageType).toBe('image/png');
    expect(meta.ogImageAlt).toContain('Full-Stack & Automation Engineer');
    expect(meta.twitterImage).toBe(meta.ogImage);
    expect(meta.twitterImageAlt).toContain('Full-Stack & Automation Engineer');
    expect(meta.canonical).toMatch(/^https?:\/\/.+\/$/);
    expect(meta.faviconSvg).toBe('/favicon.svg');
    expect(meta.faviconIco).toBe('/favicon.ico');

    const jsonLd = JSON.parse(meta.jsonLd) as {
      jobTitle?: string;
      address?: { addressLocality?: string; addressRegion?: string; addressCountry?: string };
    };
    expect(jsonLd.jobTitle).toBe('Full-Stack & Automation Engineer');
    expect(jsonLd.address?.addressLocality).toBeUndefined();
    expect(jsonLd.address?.addressRegion).toBeUndefined();
    expect(jsonLd.address?.addressCountry).toBe('IN');

    // ---------- 2. Local OG image, favicons, and stylesheet ----------
    const ogPath = `${new URL(meta.ogImage).pathname}${new URL(meta.ogImage).search}`;
    const ogResponse = await request.get(ogPath);
    expect(ogResponse.status(), 'og-image.png should return 200').toBe(200);
    expect(ogResponse.headers()['content-type']).toContain('image/png');
    const ogBody = await ogResponse.body();
    expect(ogBody.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(ogBody.readUInt32BE(16), 'OG image width').toBe(1200);
    expect(ogBody.readUInt32BE(20), 'OG image height').toBe(630);

    const svgResponse = await request.get('/favicon.svg');
    expect(svgResponse.status()).toBe(200);
    const svgBody = await svgResponse.text();
    expect(svgBody).toContain('#0f172a');
    expect(svgBody.toLowerCase()).toContain('#ffffff');
    expect(svgBody).not.toContain('M50.4 78.5'); // default Astro mark removed

    const icoResponse = await request.get('/favicon.ico');
    expect(icoResponse.status()).toBe(200);
    const icoBody = await icoResponse.body();
    expect(icoBody.length).toBeGreaterThan(200);
    expect(icoBody.readUInt16LE(0)).toBe(0);
    expect(icoBody.readUInt16LE(2)).toBe(1); // ICO type
    expect(icoBody.readUInt16LE(4)).toBeGreaterThanOrEqual(1); // at least one image

    const cssHref = await page.locator('link[rel="stylesheet"]').first().getAttribute('href');
    expect(cssHref).toBeTruthy();
    const cssResponse = await request.get(cssHref as string);
    expect(cssResponse.status()).toBe(200);
    const cssText = await cssResponse.text();
    expect(cssText).not.toMatch(/#f05432|#ff6b4a|240,\s*84,\s*50/i);
    expect(cssText.toLowerCase()).toContain('#3b82f6');

    // Accent token is cobalt/steel blue and applied to the role text
    const accentToken = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().toLowerCase()
    );
    expect(accentToken).toBe('#3b82f6');
    const roleColor = await page.locator('.hero-role').evaluate((el) => getComputedStyle(el).color);
    expect(roleColor).toBe('rgb(59, 130, 246)');

    // ---------- 3. Hero copy, wordmark removal, and content sync ----------
    const heroText = await page.locator('.hero').innerText();
    expect(heroText).not.toContain('PORTFOLIO');
    await expect(page.locator('.backdrop-text')).toHaveCount(0);
    await expect(page.locator('.hero-backdrop')).toHaveCount(0);
    await expect(page.locator('.hero-name-stack')).toContainText('LOKNATH');
    await expect(page.locator('.hero-name-stack')).toContainText('PATEL');
    await expect(page.locator('.hero-role')).toContainText('FULL-STACK & APPSEC ENGINEER');
    await expect(page.locator('.hero-actions')).toContainText('VIEW WORK');
    await expect(page.locator('.hero-actions')).toContainText('COPY EMAIL');

    // Hero stats card is removed; the pitch renders as two clean lines
    await expect(page.locator('.hero-metrics')).toHaveCount(0);
    const heroBioLines = await page.locator('.hero-bio-line').allInnerTexts();
    expect(heroBioLines).toEqual([
      'Shipping web tools. Breaking AI-generated code.',
      'Building production TypeScript & Node.js apps, custom Semgrep SAST rules, and privacy-first browser tools.',
    ]);
    for (const removedStat of [
      'Live Production Apps',
      'Passing Unit Tests',
      'SSRF, CSP & Next.js SAST',
      '1,000+',
      'AppSec',
    ]) {
      expect(heroText, `hero should not include removed stat copy: ${removedStat}`).not.toContain(removedStat);
    }
    const heroMeta = await page.locator('.hero-meta').innerText();
    expect(heroMeta).toContain('WORLDWIDE · INDIA (REMOTE)');
    expect(heroMeta).not.toContain('REMOTE WORLDWIDE');

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toContain('Indore');
    expect(bodyText).not.toContain('1,123');
    await expect(page.locator('.contact-availability')).toContainText('India (Remote)');

    // ---------- 4. Projects: 5 slots in order, links, copy, badges ----------
    const isMobile = viewport.width < 768;
    const tabs = page.locator(isMobile ? '.showcase-mobile .project-tab' : '.showcase-desktop .project-tab');
    await expect(tabs).toHaveCount(5);
    const tabTitles = await tabs.locator('.tab-title').allInnerTexts();
    expect(tabTitles).toEqual([
      'HeaderVane',
      'ResumeVane',
      'Next.js + Prisma Semgrep Rules',
      'TraceDrop PWA',
      'secure-auth-demo',
    ]);
    const tabIndexes = await tabs.locator('.tab-index').allInnerTexts();
    expect(tabIndexes).toEqual(['01', '02', '03', '04', '05']);

    const expectedPanels = [
      {
        title: 'HeaderVane',
        counter: '01 / 05',
        descIncludes: ['SSRF defenses', '5 HTTP security header tools'],
        metrics: ['React 19', 'Hono', '417 Vitest', 'A+ 100/100'],
        links: [
          { label: 'VIEW LIVE', href: 'https://headervane.loklabs.workers.dev' },
          { label: 'VIEW REPO', href: 'https://github.com/Loknath7082/headervane' },
        ],
      },
      {
        title: 'ResumeVane',
        counter: '02 / 05',
        descExact: RESUME_VANE_SUMMARY,
        metrics: ['Astro 5', 'Cloudflare D1/KV', '615 Vitest', 'A+ 100/100'],
        links: [{ label: 'VIEW LIVE', href: 'https://resumevane.loklabs.workers.dev' }],
      },
      {
        title: 'Next.js + Prisma Semgrep Rules',
        counter: '03 / 05',
        descIncludes: ['cross-tenant IDOR', 'mass assignment', 'unprotected Server Actions', 'auth bypass'],
        metrics: ['CI 7/7 PASS'],
        links: [
          { label: 'VIEW REPO', href: 'https://github.com/Loknath7082/nextjs-prisma-security-rules' },
          { label: 'READ AUDIT', href: 'https://dev.to/loknath7082/i-audited-my-ai-built-nextjs-prisma-app-like-an-attacker-4-security-flaws-scanners-missed-10j0' },
        ],
      },
      {
        title: 'TraceDrop PWA',
        counter: '04 / 05',
        descIncludes: ['offline PWA'],
        metrics: ['React 19', '259 Tests', 'Offline PWA'],
        links: [
          { label: 'VIEW LIVE', href: 'https://tracedrop.loklabs.workers.dev' },
          { label: 'VIEW REPO', href: 'https://github.com/Loknath7082/tracedrop' },
        ],
      },
      {
        title: 'secure-auth-demo',
        counter: '05 / 05',
        descIncludes: ['HttpOnly cookies', 'CSRF protection'],
        metrics: [],
        links: [{ label: 'VIEW REPO', href: 'https://github.com/Loknath7082/secure-auth-demo' }],
      },
    ];

    for (let i = 0; i < expectedPanels.length; i += 1) {
      const expected = expectedPanels[i];
      await tabs.nth(i).scrollIntoViewIfNeeded();
      await tabs.nth(i).click();
      await expect(tabs.nth(i)).toHaveAttribute('aria-selected', 'true');

      const panelScope = isMobile ? '.showcase-mobile' : '.showcase-desktop';
      const panel = page.locator(`${panelScope} .showcase-panel[data-project-index="${i}"]`);
      await expect(panel).toBeVisible();
      await expect(panel.locator('.showcase-title')).toHaveText(expected.title);
      await expect(panel.locator('.showcase-counter')).toContainText(expected.counter);

      const desc = (await panel.locator('.showcase-desc').innerText()).trim();
      if ('descExact' in expected && expected.descExact) {
        expect(desc, `${expected.title} description must match exactly`).toBe(expected.descExact);
      }
      for (const phrase of expected.descIncludes ?? []) {
        expect(desc.toLowerCase(), `${expected.title} description should mention ${phrase}`).toContain(phrase.toLowerCase());
      }

      const panelMetrics = await panel.locator('.showcase-metric').allInnerTexts();
      expect(panelMetrics, `${expected.title} badges`).toEqual(expected.metrics);
      expect(panelMetrics.length, `${expected.title} should show at most 4 badges`).toBeLessThanOrEqual(4);

      if (!isMobile) {
        // Let the panel fade-in transform settle before measuring geometry
        await page.waitForTimeout(300);
        const projectLayout = await page.evaluate((projectIndex) => {
          const tabs = document.querySelector('.showcase-desktop .showcase-tabs') as HTMLElement;
          const lastTab = tabs.querySelectorAll('.project-tab')[4] as HTMLElement;
          const activePanel = document.querySelector(
            `.showcase-desktop .showcase-panel[data-project-index="${projectIndex}"]`
          ) as HTMLElement;
          const card = activePanel.querySelector('.showcase-card') as HTMLElement;
          const metricTops = Array.from(activePanel.querySelectorAll('.showcase-metric')).map(
            (metric) => metric.getBoundingClientRect().top
          );
          return {
            lastTabBottom: lastTab.getBoundingClientRect().bottom,
            cardBottom: card.getBoundingClientRect().bottom,
            metricRows: new Set(metricTops.map((top) => Math.round(top))).size,
          };
        }, i);

        expect(
          Math.abs(projectLayout.cardBottom - projectLayout.lastTabBottom),
          `${expected.title} detail card should end on the same line as project 05`
        ).toBeLessThanOrEqual(1.5);

        if (viewport.width >= 1024 && panelMetrics.length > 0) {
          expect(
            projectLayout.metricRows,
            `${expected.title} badges should sit on a single row at ${viewport.name}`
          ).toBe(1);
        }
      }

      const links = panel.locator('.showcase-actions a');
      await expect(links, `${expected.title} link count`).toHaveCount(expected.links.length);
      for (let l = 0; l < expected.links.length; l += 1) {
        await expect(links.nth(l)).toHaveAttribute('href', expected.links[l].href);
        await expect(links.nth(l).locator('.pill-btn-label')).toHaveText(expected.links[l].label);
      }
      if (expected.title === 'ResumeVane') {
        const allHrefs = await panel.locator('a').evaluateAll((els) => els.map((el) => el.getAttribute('href') ?? ''));
        expect(allHrefs.some((href) => href.includes('github.com')), 'ResumeVane must not link to a private repo').toBeFalsy();
        expect(allHrefs.filter((href) => href.includes('github.com'))).toHaveLength(0);
      }
    }

    // ---------- 5. Production Stack: 23 local simple-icons marks, uniform sizing ----------
    const stackTags = page.locator('.stack-item-tag');
    await expect(stackTags).toHaveCount(23);
    const stackLabels = await stackTags.allInnerTexts();
    for (const removed of ['Django', 'MySQL', 'MongoDB']) {
      expect(stackLabels.some((label) => label.includes(removed)), `${removed} should be removed`).toBeFalsy();
    }
    for (const added of [
      'Hono',
      'Cloudflare D1/KV',
      'Upstash Redis',
      'GitHub Actions',
      'Sanity CMS',
      'Burp Suite',
    ]) {
      expect(stackLabels.some((label) => label.includes(added)), `${added} should be in stack`).toBeTruthy();
    }

    const iconAudit = await page.locator('.stack-item-tag').evaluateAll((tags) =>
      tags.map((tag) => {
        const svg = tag.querySelector('.brand-icon svg');
        const box = svg?.getBoundingClientRect();
        return {
          label: tag.textContent?.trim() ?? '',
          hasSvg: !!svg,
          classes: svg?.getAttribute('class') ?? '',
          width: box?.width ?? 0,
          height: box?.height ?? 0,
          hasPath: !!svg?.querySelector('path'),
          fill: svg?.getAttribute('fill') ?? '',
          hasExternalRef: /(?:href|src)\s*=\s*["']https?:|url\(\s*["']?https?:/i.test(tag.innerHTML),
        };
      })
    );
    expect(iconAudit).toHaveLength(23);
    for (const icon of iconAudit) {
      expect(icon.hasSvg, `${icon.label} should have an inline SVG`).toBeTruthy();
      expect(icon.hasPath, `${icon.label} SVG should have a path`).toBeTruthy();
      expect(icon.classes, `${icon.label} uniform classes`).toContain('tech-icon');
      expect(icon.classes).toContain('w-5');
      expect(icon.classes).toContain('h-5');
      expect(icon.classes).toContain('shrink-0');
      expect(icon.width, `${icon.label} icon width`).toBeCloseTo(20, 1);
      expect(icon.height, `${icon.label} icon height`).toBeCloseTo(20, 1);
      expect(icon.fill.length, `${icon.label} fill`).toBeGreaterThan(0);
      expect(icon.hasExternalRef, `${icon.label} must not reference external URLs`).toBeFalsy();
    }

    if (viewport.width >= 1024) {
      const stackCardGeometry = await page.locator('.stack-card').evaluateAll((cards) =>
        cards.map((card) => {
          const box = card.getBoundingClientRect();
          return { top: box.top, bottom: box.bottom, height: box.height };
        })
      );
      expect(stackCardGeometry).toHaveLength(3);
      for (const card of stackCardGeometry) {
        expect(
          Math.abs(card.height - stackCardGeometry[0].height),
          `stack cards should stretch to equal height at ${viewport.name}`
        ).toBeLessThanOrEqual(1);
        expect(
          Math.abs(card.bottom - stackCardGeometry[0].bottom),
          `stack card bottom edges should align at ${viewport.name}`
        ).toBeLessThanOrEqual(1);
      }
    }

    // ---------- 6. Layout: no horizontal overflow ----------
    const widths = await page.evaluate(() => ({
      docScrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(widths.innerWidth).toBe(viewport.width);
    expect(widths.docScrollWidth, 'documentElement.scrollWidth <= innerWidth').toBeLessThanOrEqual(widths.innerWidth);
    expect(widths.bodyScrollWidth, 'body.scrollWidth <= innerWidth').toBeLessThanOrEqual(widths.innerWidth);

    // ---------- 7. Above-the-fold hero and no overlapping hero elements ----------
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);

    const nameRect = await rectOf(page, '.hero-name-stack');
    const roleRect = await rectOf(page, '.hero-role');
    const bioRect = await rectOf(page, '.hero-bio');
    const actionsRect = await rectOf(page, '.hero-actions');
    const metaRect = await rectOf(page, '.hero-meta');
    const portraitFrameRect = await rectOf(page, '.hero-portrait');
    const portraitRect = await rectOf(page, '.portrait-img');
    const leftRect = await rectOf(page, '.hero-left');
    const rightRect = await rectOf(page, '.hero-right');

    for (const [label, rect] of [
      ['hero name', nameRect],
      ['hero role', roleRect],
      ['hero bio', bioRect],
      ['hero CTAs', actionsRect],
      ['hero portrait', portraitFrameRect],
    ] as const) {
      expect(rect.top, `${label} top within viewport`).toBeGreaterThanOrEqual(0);
      expect(rect.bottom, `${label} bottom should sit above the fold (${viewport.height}px)`).toBeLessThanOrEqual(
        viewport.height
      );
      expect(rect.left, `${label} left within viewport`).toBeGreaterThanOrEqual(0);
      expect(rect.right, `${label} right within viewport`).toBeLessThanOrEqual(viewport.width);
    }

    expect(metaRect.left, 'hero meta left within viewport').toBeGreaterThanOrEqual(0);
    expect(metaRect.right, 'hero meta right within viewport').toBeLessThanOrEqual(viewport.width);

    // Portrait image fills its frame and is loaded cleanly
    const portraitImage = await page.locator('.hero-portrait .portrait-img').evaluate((img) => {
      const image = img as HTMLImageElement;
      return {
        complete: image.complete,
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight,
      };
    });
    expect(portraitImage.complete, 'portrait image should finish loading').toBeTruthy();
    expect(portraitImage.naturalWidth, 'portrait image natural width').toBeGreaterThan(0);
    expect(portraitImage.naturalHeight, 'portrait image natural height').toBeGreaterThan(0);
    expect(portraitRect.left).toBeGreaterThanOrEqual(portraitFrameRect.left);
    expect(portraitRect.right).toBeLessThanOrEqual(portraitFrameRect.right);
    expect(portraitRect.top).toBeGreaterThanOrEqual(portraitFrameRect.top);
    expect(portraitRect.bottom).toBeLessThanOrEqual(portraitFrameRect.bottom);

    // Portrait never overlaps the text column; the two columns never overlap each other
    expect(overlaps(portraitRect, leftRect), 'Portrait overlaps hero text column').toBeFalsy();
    expect(overlaps(leftRect, rightRect), 'Hero text column overlaps right portrait column').toBeFalsy();
    expect(overlaps(nameRect, roleRect), 'Hero name overlaps role').toBeFalsy();
    expect(overlaps(roleRect, bioRect), 'Hero role overlaps pitch text').toBeFalsy();
    expect(overlaps(bioRect, actionsRect), 'Hero pitch text overlaps CTA buttons').toBeFalsy();
    expect(overlaps(actionsRect, metaRect), 'Hero CTAs overlap meta row').toBeFalsy();
    for (const [label, rect] of [
      ['hero name', nameRect],
      ['hero role', roleRect],
      ['hero bio', bioRect],
      ['hero CTAs', actionsRect],
      ['hero meta', metaRect],
    ] as const) {
      expect(overlaps(rect, rightRect), `${label} overlaps right portrait column`).toBeFalsy();
    }

    if (viewport.width < 768) {
      // Mobile: compact portrait centered above the text column
      expect(portraitFrameRect.bottom, 'Mobile portrait sits above hero text').toBeLessThanOrEqual(leftRect.top + 1);
      expect(rightRect.bottom, 'Mobile right column sits above hero text').toBeLessThanOrEqual(leftRect.top + 1);
      const portraitCenter = (portraitFrameRect.left + portraitFrameRect.right) / 2;
      expect(Math.abs(portraitCenter - viewport.width / 2), 'Mobile portrait should be horizontally centered').toBeLessThanOrEqual(2);
    } else {
      // Tablet/desktop: two-column grid with portrait inside the right column beside the text
      expect(rightRect.left, 'Right column starts after left text column').toBeGreaterThanOrEqual(leftRect.right - 1);
      expect(portraitFrameRect.left, 'Portrait sits in the right column beside text').toBeGreaterThanOrEqual(
        leftRect.right
      );
      expect(portraitFrameRect.left, 'Portrait frame inside right column (left)').toBeGreaterThanOrEqual(
        rightRect.left - 1
      );
      expect(portraitFrameRect.right, 'Portrait frame inside right column (right)').toBeLessThanOrEqual(
        rightRect.right + 1
      );
    }

    // ---------- 8. Buttons are not clipped ----------
    const buttonAudit = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button, a.pill-btn'));
      return buttons
        .filter((el) => {
          const r = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
        })
        .map((el) => {
          const r = el.getBoundingClientRect();
          return {
            label: (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40),
            left: r.left,
            right: r.right,
            top: r.top,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
            scrollWidth: el.scrollWidth,
            clientWidth: el.clientWidth,
            scrollHeight: el.scrollHeight,
            clientHeight: el.clientHeight,
          };
        });
    });
    expect(buttonAudit.length).toBeGreaterThan(0);
    for (const button of buttonAudit) {
      expect(button.width, `${button.label} width`).toBeGreaterThan(0);
      expect(button.height, `${button.label} height`).toBeGreaterThanOrEqual(24);
      expect(button.left, `${button.label} left edge inside viewport`).toBeGreaterThanOrEqual(-0.5);
      expect(button.right, `${button.label} right edge inside viewport`).toBeLessThanOrEqual(viewport.width + 0.5);
      expect(
        button.scrollWidth,
        `${button.label} horizontal content clipping (scrollWidth ${button.scrollWidth} > clientWidth ${button.clientWidth})`
      ).toBeLessThanOrEqual(button.clientWidth + 1);
      expect(
        button.scrollHeight,
        `${button.label} vertical content clipping (scrollHeight ${button.scrollHeight} > clientHeight ${button.clientHeight})`
      ).toBeLessThanOrEqual(button.clientHeight + 1);
    }

    // ---------- 9. Images and icons are loaded / visible ----------
    const imageAudit = await page.evaluate(() =>
      Array.from(document.images).map((img) => {
        const r = img.getBoundingClientRect();
        return {
          src: img.currentSrc || img.src,
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          width: r.width,
          height: r.height,
        };
      })
    );
    expect(imageAudit.length).toBeGreaterThan(0);
    for (const img of imageAudit) {
      expect(img.src, 'image should have a local src').toBeTruthy();
      expect(img.complete && img.naturalWidth > 0 && img.naturalHeight > 0, `broken image: ${img.src}`).toBeTruthy();
      expect(img.width, `image rendered width: ${img.src}`).toBeGreaterThan(0);
      expect(img.height, `image rendered height: ${img.src}`).toBeGreaterThan(0);
    }

    // Scroll through the page to trigger all reveal sections, then confirm all icons visible
    const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y <= scrollHeight; y += Math.floor(viewport.height * 0.8)) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(500);
    await expect(page.locator('.reveal:not(.is-visible)')).toHaveCount(0);

    const visibleIcons = await page.locator('svg.tech-icon').evaluateAll((svgs) =>
      svgs.map((svg) => {
        const r = svg.getBoundingClientRect();
        const style = getComputedStyle(svg);
        return { width: r.width, height: r.height, opacity: style.opacity, visibility: style.visibility, display: style.display };
      })
    );
    expect(visibleIcons).toHaveLength(23);
    for (const icon of visibleIcons) {
      expect(icon.width).toBeCloseTo(20, 1);
      expect(icon.height).toBeCloseTo(20, 1);
      expect(parseFloat(icon.opacity)).toBeGreaterThan(0.9);
      expect(icon.visibility).toBe('visible');
      expect(icon.display).not.toBe('none');
    }

    // Re-check horizontal overflow at the bottom of the page too
    const bottomWidths = await page.evaluate(() => ({
      docScrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(bottomWidths.docScrollWidth).toBeLessThanOrEqual(bottomWidths.innerWidth);

    // ---------- 10. Zero console/page errors and zero failed/4xx requests ----------
    expect(consoleErrors, `Console/page errors at ${viewport.name}`).toEqual([]);
    expect(badResponses, `Failed/4xx responses at ${viewport.name}`).toEqual([]);
  });
}
