# Tasks, Progress & Append-Only Engineering Log

## Milestones
- [ ] **M1: Scaffold & Tooling** - Initialize Astro + TypeScript + Tailwind CSS + `@fontsource/inter` + `@fontsource/jetbrains-mono` + Playwright test runner.
- [ ] **M2: Design System & Core Layout** - Implement `src/styles/global.css` (60-30-10 CSS variables), SEO/OG meta tags, `BaseLayout.astro`, and Hero with optimized `src/assets/profile_pic.jpg`.
- [ ] **M3: Bento Proof Cards & Sections** - Implement HeaderVane scorecard card, Semgrep CLI card, TraceDrop card, compact repos, Technical Writing, Verified Stack, interactive Case Study modal, and Footer.
- [ ] **M4: Security Headers & Verification** - Add `public/_headers`, run `npx astro check`, `npm run build`, and pass all Playwright Desktop (`1440x900`) + Mobile (`390x844`) tests with 0 errors.

## Changelog (Append-Only - Never Delete History)
- `16 Dec 2026`: Created 5-file spec-driven architecture (`AGENTS.md` + `context/*.md`) and locked Warm Charcoal + Copper 60-30-10 design tokens.

## Gotchas & Fixes (Append-Only - Never Delete History)
- `16 Dec 2026`: Self-host Inter and JetBrains Mono via `@fontsource` instead of Google Fonts CDN to keep `public/_headers` CSP strict (`font-src 'self'`) for HeaderVane A+ (100/100).
