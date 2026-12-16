# Architecture & Verification Specification (Human-Locked)

## Stack & Hosting
- Framework: **Astro** (static output, zero React/Vue runtime overhead).
- Styling: **Tailwind CSS** + CSS custom properties in `src/styles/global.css`.
- Fonts: Self-hosted (`@fontsource/inter`, `@fontsource/jetbrains-mono`) so zero third-party font requests are needed.
- Images: Astro `<Image />` component using `src/assets/profile_pic.jpg` (auto WebP, explicit width/height, `loading="eager"` for hero avatar).
- Hosting: **Cloudflare Pages** (`dist/` output directory).

## Security Headers (`public/_headers`)
Must ship a strict Cloudflare Pages `_headers` file targeting HeaderVane A+ (100/100):
- `Content-Security-Policy`: strict `default-src 'self'`, no `'unsafe-inline'` for scripts (keep copy-email & modal interactions in a tiny bundled Astro `<script>` module or external file so `script-src 'self'` passes cleanly; self-hosted fonts keep `font-src 'self'`).
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

## Automated Verification (Playwright UI Suite)
Install `@playwright/test` and write `tests/portfolio.spec.ts` running against `astro preview`:
1. **Desktop (`1440x900`) & Mobile (`390x844`):**
   - Zero console errors and zero page errors.
   - Zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`).
   - Hero avatar image loads cleanly (`complete === true && naturalWidth > 0`).
   - All key headings, 5 project cards, Dev.to article card, and stack groups are visible and not clipped.
   - Interactive copy-email button updates label to `Copied!` on click.
   - Project case-study modal opens on card click and closes on `Escape` and Close button.
2. **Build & Type Check:** `npm run build` and `npx astro check` must pass with 0 errors.
