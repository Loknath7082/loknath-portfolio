# Design Specification (Human-Locked)

## Visual Direction
Linear / Raycast dark product-showcase Bento grid. Zero resume-wall text blocks, zero generic Matrix green, zero skill percentage bars, zero stock photos.

## 60-30-10 Color System (Defined via CSS Variables in `src/styles/global.css`)
- **60% Canvas:** `--bg-canvas: #111010` (Warm Espresso-Charcoal) with subtle architectural dot-grid (`rgba(245, 242, 235, 0.045)`, 24px spacing) and faint top-right copper radial glow (`rgba(224, 122, 95, 0.08)`).
- **30% Surfaces & Text:**
  - `--bg-surface: #191817` (cards), `--bg-surface-hover: #211F1D`, `--bg-elevated: #141312` (embedded proof panels)
  - `--border-subtle: rgba(245, 242, 235, 0.09)`, `--border-hover: rgba(224, 122, 95, 0.45)`
  - `--text-primary: #F5F2EB`, `--text-secondary: #A8A29E`, `--text-muted: #78716C`
- **10% Accents:**
  - Primary Accent: `--accent: #E07A5F` (Warm Copper), `--accent-hover: #EB8D74`, `--accent-soft: rgba(224, 122, 95, 0.13)`, `--accent-on: #140B08`
  - Audit Warning Accent (Semgrep findings only): `--warn: #EAB308`, `--warn-soft: rgba(234, 179, 8, 0.12)`

## Typography & Motion
- Sans: `Inter` (self-hosted via `@fontsource/inter` or clean system fallback so CSP stays strict with zero external font trackers).
- Mono: `JetBrains Mono` (self-hosted via `@fontsource/jetbrains-mono`).
- Motion: Pure CSS subtle transitions only (`translateY(-2px)` + border highlight on card hover). Respect `prefers-reduced-motion`.
- Accessibility: WCAG AA contrast on all text, visible keyboard focus rings, semantic HTML5 landmarks (`header`, `main`, `section`, `article`, `footer`).
