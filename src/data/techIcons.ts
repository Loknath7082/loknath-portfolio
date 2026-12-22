/**
 * Production Stack brand icons.
 *
 * Icons are generated from the locally installed `simple-icons` package at
 * Astro build time and inlined statically — zero external URLs, zero runtime
 * JS, zero runtime dependencies, CSP safe.
 *
 * Playwright and Semgrep marks are not included in simple-icons v16.41.0, so
 * those two remain local offline SVGs in `src/assets/icons/` and are
 * normalized to the exact same inline structure and classes as the rest.
 */

import {
  siAstro,
  siBurpsuite,
  siCloudflare,
  siCloudflareworkers,
  siDocker,
  siGithubactions,
  siHono,
  siNextdotjs,
  siNodedotjs,
  siOwasp,
  siPostgresql,
  siPrisma,
  siPython,
  siReact,
  siSanity,
  siTailwindcss,
  siTypescript,
  siUpstash,
  siVercel,
  siVitest,
  siZod,
} from 'simple-icons';
import playwrightSvg from '../assets/icons/playwright.svg?raw';
import semgrepSvg from '../assets/icons/semgrep.svg?raw';

export interface TechIcon {
  name: string;
  svg: string; // inline SVG ready for use (20x20 rendered size)
  color: string; // Primary brand hex tuned for contrast on dark cards
  darkColor?: string; // Convenience alias for light-on-dark overrides
}

const ICON_SIZE = 20;
const ICON_CLASS = 'tech-icon w-5 h-5 shrink-0';
const DARK_SURFACE_INK = '#F5F7F6';

interface SimpleIcon {
  path: string;
  hex: string;
}

/** Build an inline SVG from a simple-icons export with uniform classes. */
function fromSimpleIcon(icon: SimpleIcon, fill: string): string {
  return (
    `<svg class="${ICON_CLASS}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" ` +
    `width="${ICON_SIZE}" height="${ICON_SIZE}" fill="${fill}" aria-hidden="true" focusable="false">` +
    `<path d="${icon.path}"/></svg>`
  );
}

/**
 * Normalize a local fallback SVG file for inline use: ensure the rendered
 * size matches the stack tag icons, strip any root width/height/class/style
 * attributes, and apply the same uniform classes + decorative ARIA flags.
 */
function inlineLocalIcon(raw: string, fill: string): string {
  const trimmed = raw.trim();
  return trimmed.replace(/<svg\b([^>]*)>/, (_match, attrs: string) => {
    const cleaned = attrs
      .replace(/\s(?:class|width|height|fill|aria-hidden|focusable)="[^"]*"/g, '')
      .trim();
    return (
      `<svg class="${ICON_CLASS}" ${cleaned} width="${ICON_SIZE}" height="${ICON_SIZE}" ` +
      `fill="${fill}" aria-hidden="true" focusable="false">`
    );
  });
}

export const techIcons: Record<string, TechIcon> = {
  // Full-Stack
  typescript: {
    name: 'TypeScript',
    svg: fromSimpleIcon(siTypescript, '#3178C6'),
    color: '#3178C6',
  },
  react: {
    name: 'React',
    svg: fromSimpleIcon(siReact, '#61DAFB'),
    color: '#61DAFB',
  },
  nextjs: {
    name: 'Next.js',
    svg: fromSimpleIcon(siNextdotjs, DARK_SURFACE_INK),
    color: DARK_SURFACE_INK,
    darkColor: DARK_SURFACE_INK,
  },
  astro: {
    name: 'Astro',
    svg: fromSimpleIcon(siAstro, '#FF5D01'),
    color: '#FF5D01',
  },
  nodejs: {
    name: 'Node.js',
    svg: fromSimpleIcon(siNodedotjs, '#5FA04E'),
    color: '#5FA04E',
  },
  python: {
    name: 'Python',
    svg: fromSimpleIcon(siPython, '#4B8BBE'),
    color: '#4B8BBE',
  },
  hono: {
    name: 'Hono',
    svg: fromSimpleIcon(siHono, '#E36002'),
    color: '#E36002',
  },
  tailwind: {
    name: 'Tailwind CSS',
    svg: fromSimpleIcon(siTailwindcss, '#06B6D4'),
    color: '#06B6D4',
  },
  zod: {
    name: 'Zod',
    svg: fromSimpleIcon(siZod, '#408AFF'),
    color: '#408AFF',
  },
  sanity: {
    name: 'Sanity CMS',
    svg: fromSimpleIcon(siSanity, DARK_SURFACE_INK),
    color: DARK_SURFACE_INK,
    darkColor: DARK_SURFACE_INK,
  },

  // Data & Cloud
  postgresql: {
    name: 'PostgreSQL',
    svg: fromSimpleIcon(siPostgresql, '#4169E1'),
    color: '#4169E1',
  },
  prisma: {
    name: 'Prisma ORM',
    svg: fromSimpleIcon(siPrisma, '#818CF8'),
    color: '#818CF8',
  },
  'cloudflare-workers': {
    name: 'Cloudflare Workers',
    svg: fromSimpleIcon(siCloudflareworkers, '#F38020'),
    color: '#F38020',
  },
  cloudflare: {
    name: 'Cloudflare D1/KV',
    svg: fromSimpleIcon(siCloudflare, '#F38020'),
    color: '#F38020',
  },
  upstash: {
    name: 'Upstash Redis',
    svg: fromSimpleIcon(siUpstash, '#00E9A3'),
    color: '#00E9A3',
  },
  vercel: {
    name: 'Vercel',
    svg: fromSimpleIcon(siVercel, DARK_SURFACE_INK),
    color: DARK_SURFACE_INK,
    darkColor: DARK_SURFACE_INK,
  },
  docker: {
    name: 'Docker',
    svg: fromSimpleIcon(siDocker, '#2496ED'),
    color: '#2496ED',
  },

  // Testing & AppSec
  playwright: {
    name: 'Playwright',
    svg: inlineLocalIcon(playwrightSvg, '#2EAD33'),
    color: '#2EAD33',
  },
  vitest: {
    name: 'Vitest',
    svg: fromSimpleIcon(siVitest, '#00FF74'),
    color: '#00FF74',
  },
  semgrep: {
    name: 'Semgrep',
    svg: inlineLocalIcon(semgrepSvg, '#13BF95'),
    color: '#13BF95',
  },
  burp: {
    name: 'Burp Suite',
    svg: fromSimpleIcon(siBurpsuite, '#FF6633'),
    color: '#FF6633',
  },
  owasp: {
    name: 'OWASP Top 10',
    svg: fromSimpleIcon(siOwasp, DARK_SURFACE_INK),
    color: DARK_SURFACE_INK,
    darkColor: DARK_SURFACE_INK,
  },
  githubactions: {
    name: 'GitHub Actions',
    svg: fromSimpleIcon(siGithubactions, '#2088FF'),
    color: '#2088FF',
  },
};
