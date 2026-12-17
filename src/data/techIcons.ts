/**
 * Production Stack brand icons.
 *
 * All 21 icons are stored as local SVG files in `src/assets/icons/` and inlined
 * statically at Astro build time via Vite `?raw` imports — zero external URLs,
 * zero runtime JS, zero runtime dependencies, CSP safe.
 *
 * Sources:
 * - 17 icons: devicon official marks (multi-color `-original` where available,
 *   with light-friendly recolors for dark #141817 cards on Next.js, Astro,
 *   Django, MySQL, Prisma, and Vercel).
 * - Zod, Burp Suite, OWASP Top 10: simple-icons official marks.
 * - Semgrep: official semgrep.dev mark paths.
 */

import astroSvg from '../assets/icons/astro.svg?raw';
import burpSvg from '../assets/icons/burp.svg?raw';
import cloudflareSvg from '../assets/icons/cloudflare.svg?raw';
import djangoSvg from '../assets/icons/django.svg?raw';
import dockerSvg from '../assets/icons/docker.svg?raw';
import mongodbSvg from '../assets/icons/mongodb.svg?raw';
import mysqlSvg from '../assets/icons/mysql.svg?raw';
import nextjsSvg from '../assets/icons/nextjs.svg?raw';
import nodejsSvg from '../assets/icons/nodejs.svg?raw';
import owaspSvg from '../assets/icons/owasp.svg?raw';
import playwrightSvg from '../assets/icons/playwright.svg?raw';
import postgresqlSvg from '../assets/icons/postgresql.svg?raw';
import prismaSvg from '../assets/icons/prisma.svg?raw';
import pythonSvg from '../assets/icons/python.svg?raw';
import reactSvg from '../assets/icons/react.svg?raw';
import semgrepSvg from '../assets/icons/semgrep.svg?raw';
import tailwindSvg from '../assets/icons/tailwind.svg?raw';
import typescriptSvg from '../assets/icons/typescript.svg?raw';
import vercelSvg from '../assets/icons/vercel.svg?raw';
import vitestSvg from '../assets/icons/vitest.svg?raw';
import zodSvg from '../assets/icons/zod.svg?raw';

export interface TechIcon {
  name: string;
  svg: string; // inline SVG ready for use (20x20 rendered size)
  color: string; // Primary brand hex tuned for contrast on dark cards
  darkColor?: string; // Convenience alias for light-on-dark overrides
}

const ICON_SIZE = 20;
const DARK_SURFACE_INK = '#F5F7F6';

/**
 * Normalize a local SVG file for inline use: ensure the rendered size matches
 * the stack tag icons, remove any root width/height attributes, and mark the
 * glyph as decorative (the adjacent tech name is the accessible label).
 */
function inlineIcon(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.replace(/<svg\b([^>]*)>/, (_match, attrs: string) => {
    const cleaned = attrs
      .replace(/\s(?:width|height|aria-hidden|focusable)="[^"]*"/g, '')
      .trim();
    return `<svg ${cleaned} width="${ICON_SIZE}" height="${ICON_SIZE}" aria-hidden="true" focusable="false">`;
  });
}

export const techIcons: Record<string, TechIcon> = {
  // Full-Stack
  typescript: {
    name: 'TypeScript',
    svg: inlineIcon(typescriptSvg),
    color: '#007ACC',
  },
  react: {
    name: 'React',
    svg: inlineIcon(reactSvg),
    color: '#61DAFB',
  },
  nextjs: {
    name: 'Next.js',
    svg: inlineIcon(nextjsSvg),
    color: DARK_SURFACE_INK,
    darkColor: DARK_SURFACE_INK,
  },
  astro: {
    name: 'Astro',
    svg: inlineIcon(astroSvg),
    color: '#FF5D01',
  },
  nodejs: {
    name: 'Node.js',
    svg: inlineIcon(nodejsSvg),
    color: '#5FA04E',
  },
  python: {
    name: 'Python',
    svg: inlineIcon(pythonSvg),
    color: '#3776AB',
  },
  django: {
    name: 'Django',
    svg: inlineIcon(djangoSvg),
    color: '#44B78B',
  },
  tailwind: {
    name: 'Tailwind CSS',
    svg: inlineIcon(tailwindSvg),
    color: '#38BDF8',
  },
  zod: {
    name: 'Zod',
    svg: inlineIcon(zodSvg),
    color: '#408AFF',
  },

  // Data & Cloud
  postgresql: {
    name: 'PostgreSQL',
    svg: inlineIcon(postgresqlSvg),
    color: '#336791',
  },
  mysql: {
    name: 'MySQL',
    svg: inlineIcon(mysqlSvg),
    color: '#5FA0D6',
  },
  prisma: {
    name: 'Prisma ORM',
    svg: inlineIcon(prismaSvg),
    color: '#818CF8',
  },
  cloudflare: {
    name: 'Cloudflare Workers',
    svg: inlineIcon(cloudflareSvg),
    color: '#F38020',
  },
  vercel: {
    name: 'Vercel',
    svg: inlineIcon(vercelSvg),
    color: DARK_SURFACE_INK,
    darkColor: DARK_SURFACE_INK,
  },
  docker: {
    name: 'Docker',
    svg: inlineIcon(dockerSvg),
    color: '#2496ED',
  },
  mongodb: {
    name: 'MongoDB',
    svg: inlineIcon(mongodbSvg),
    color: '#47A248',
  },

  // Testing & AppSec
  playwright: {
    name: 'Playwright',
    svg: inlineIcon(playwrightSvg),
    color: '#2EAD33',
  },
  vitest: {
    name: 'Vitest',
    svg: inlineIcon(vitestSvg),
    color: '#FCC72B',
  },
  semgrep: {
    name: 'Semgrep',
    svg: inlineIcon(semgrepSvg),
    color: '#13BF95',
  },
  burp: {
    name: 'Burp Suite',
    svg: inlineIcon(burpSvg),
    color: '#FF6633',
  },
  owasp: {
    name: 'OWASP Top 10',
    svg: inlineIcon(owaspSvg),
    color: DARK_SURFACE_INK,
    darkColor: DARK_SURFACE_INK,
  },
};
