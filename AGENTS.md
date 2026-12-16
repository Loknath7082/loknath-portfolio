# AGENTS.md - Loknath Patel Portfolio

## Mandatory Reading Order
Before writing any code or running commands, read these files in exact order:
1. `AGENTS.md` (this file)
2. `context/spec.md`
3. `context/design.md`
4. `context/architecture.md`
5. `context/tasks.md`

## Human-Locked vs Agent-Updatable Rules
- **HUMAN-LOCKED (READ-ONLY):** `AGENTS.md`, `context/spec.md`, `context/design.md`, `context/architecture.md`. NEVER modify these files without stopping and asking the user first.
- **AGENT-UPDATABLE:** `context/tasks.md` ONLY. Update checkboxes (`[ ]` -> `[x]`) strictly after running and passing verification commands.
- **APPEND-ONLY HISTORY:** In `context/tasks.md`, NEVER delete or overwrite prior Changelog or Gotchas entries. Always append new dated entries using `DD MMM YYYY` format (e.g., `16 Dec 2026`).

## Hard Engineering Constraints
- Environment: Windows PowerShell 5.1 (never chain commands with `&&`; use separate lines and check `$LASTEXITCODE`).
- Always consult official docs (via Context7 MCP if available) for Astro, Tailwind CSS, and Playwright before configuring.
- Zero em dashes (`—`) anywhere in public copy, code comments, or README.
- Zero fake metrics, zero placeholder links, zero "Open to Work" needy badges.
- Never claim a completed degree; focus strictly on shipped engineering & AppSec work.
- All colors must live in CSS custom properties in `src/styles/global.css` so the palette can be changed in one place.
