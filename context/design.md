# Design Specification - Editorial Poster v2 (Loknath Patel Portfolio)

## Visual Direction
Dark editorial poster layout inspired by magazine-cover typography and precision engineering sites. Zero floating multiplayer cursors, zero generic Linktree centered hero, zero rounded pill clutter.

## Color System (CSS Variables in src/styles/global.css)
- `--bg`: `#0A0A0A` (deep obsidian canvas)
- `--surface`: `#111111` (`--surface-hover`: `#171616`)
- `--border`: `#22201F` (`--border-strong`: `#332F2D`)
- `--text`: `#F5F2EB` (warm off-white, softened so headings never glare)
- `--text-muted`: `#9B9590` | `--text-dim`: `#66615D`
- `--accent`: `#F05432` (Vermilion Orange-Red; `--accent-hover`: `#FF6B4A`, `--accent-glow`: `rgba(240, 84, 50, 0.22)`)
- Note: All colors must use CSS variables so palette swaps require editing only `:root`.

## Self-Hosted Typography (Strict CSP Safe - Zero External Font CDNs)
- Display Headlines: `@fontsource/anton` (tall condensed uppercase, line-height 0.88 to 0.92)
- Body Copy: `@fontsource/inter` (400, 500, 600)
- Eyebrows, Metrics, CLI Proof: `@fontsource/jetbrains-mono` (400, 500, 600)

## 6-Section Layout Architecture
1. **Top Floating Pill Nav**: Centered minimal dark pill with circular `[L]` accent mark and links (`Work`, `Audits`, `Stack`, `Contact`).
2. **Editorial Poster Hero (3-Zone Desktop Grid)**:
   - Background layer (`z-index: 1`): Edge-to-edge giant condensed `PORTFOLIO` in vertical-fading accent gradient (`#F05432` fading into transparent dark) with a subtle slow CSS gradient sheen (respecting `prefers-reduced-motion`).
   - Center layer (`z-index: 10`): `src/assets/profile_cutout.png` rendered in high-contrast monochrome (`filter: grayscale(100%) contrast(1.08)`), positioned HIGH enough so the head and shoulders cleanly overlap and partially hide the middle letters of `PORTFOLIO`, with a smooth bottom fade into `--bg`.
   - Left column (`z-index: 20`): Subtle italic `Hello, I'm`, stacked condensed `LOKNATH` / `PATEL.` in `#F5F2EB` (with accent square dot and subtle dark text-shadow for clean readability over the background), accent condensed role `FULL-STACK & APPSEC ENGINEER`, 3-line bio, crisp rectangular accent CTA `VIEW WORK`, secondary `COPY EMAIL` button, and mono meta `REMOTE WORLDWIDE · INDORE, INDIA`.
   - Right column (`z-index: 20`): 3 vertical stacked real verified metrics in accent condensed numerals (`1,123+` Automated Tests, `A+` Live CSP Score, `07` Semgrep SAST Rules).
3. **Selected Work (`WORK THAT SHIPS.`)**:
   - Asymmetric split header (giant two-tone display title on left; 2-line intro + 3 horizontal stats `05.`, `02.`, `1,123.` on right).
   - 2-column numbered project cards (`01` to `05`) with `01` HeaderVane spanning 2 columns on desktop alongside an embedded live A+ security header proof box. Crisp 1px borders (`border-radius: 4px`), accent index numerals, 3 proof bullets, tech list, and `INSPECT PROOF` modal + `LIVE` / `REPO` links.
4. **Tech Stack Marquee (`STACK I SHIP WITH`)**:
   - Smooth CSS-only infinite horizontal marquee of verified tools separated by accent squares (pauses on hover, stops on `prefers-reduced-motion`).
5. **Track Record & Writing (`BUILT FAST. AUDITED REAL.`)**:
   - Split 2-column layout: Left has giant title + `1,123+` hero stat; Right has hairline-separated proof rows (Dev.to AI Code Audit `4 FLAWS`, HeaderVane `100/100`, Semgrep Rules `7/7 CI`, TraceDrop `259 TESTS`).
6. **Philosophy & Stack (`NOT JUST CODE. CODE THAT HOLDS UP.`) + Contact Footer (`LET'S WORK TOGETHER.`)**:
   - 3-column grid: Categorized verified stack table + 3 left-bordered engineering principles + 1 solid accent (`#F05432`) manifesto pull-quote card with dark condensed text (`SHIP THE FEATURE, THEN AUDIT IT LIKE AN ATTACKER BEFORE USERS DO.`).
   - Footer: `LET'S WORK TOGETHER.` + Copy Email button on left, hairline-separated direct links in middle, `SHIP IT FOR REAL.` sign-off on right.

## Strict Production & Responsive Rules
- Strict CSP (`public/_headers`): 0 inline `style=` attributes, 0 inline `on*=` handlers, 0 inline `<script>` tags, 0 external Google Fonts CDN calls.
- Mobile `360x800` and `390x844`: Stack cleanly in 1 column, portrait above intro, zero horizontal clipping, modal and its `x` close button strictly inside viewport bounds.
