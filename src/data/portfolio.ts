export type IconName = 'github' | 'linkedin' | 'devto' | 'hashnode' | 'mail' | 'twitter' | 'external';

export interface SiteMeta {
  name: string;
  title: string;
  description: string;
  canonicalOrigin: string;
  email: string;
  github: string;
  linkedin: string;
  devto: string;
  hashnode: string;
  headerVaneUrl: string;
  headerVaneRepoUrl: string;
  semgrepRepoUrl: string;
  auditUrl: string;
  traceDropUrl: string;
  traceDropRepoUrl: string;
  secureAuthRepoUrl: string;
  nodePerfRepoUrl: string;
}

export const site: SiteMeta = {
  name: 'Loknath Patel',
  title: 'Loknath Patel · Full-Stack & AppSec Engineer',
  description:
    'Shipping web tools. Breaking AI-generated code. Building production TypeScript & Node.js apps, custom Semgrep SAST rules, and privacy-first browser tools.',
  canonicalOrigin: 'https://loknath-portfolio.loklabs.workers.dev',
  email: 'ploknath174@gmail.com',
  github: 'https://github.com/Loknath7082',
  linkedin: 'https://www.linkedin.com/in/loknath-patel',
  devto: 'https://dev.to/loknath7082',
  hashnode: 'https://loknath-codes.hashnode.dev',
  headerVaneUrl: 'https://headervane.loklabs.workers.dev',
  headerVaneRepoUrl: 'https://github.com/Loknath7082/headervane',
  semgrepRepoUrl: 'https://github.com/Loknath7082/nextjs-prisma-security-rules',
  auditUrl:
    'https://dev.to/loknath7082/i-audited-my-ai-built-nextjs-prisma-app-like-an-attacker-4-security-flaws-scanners-missed-10j0',
  traceDropUrl: 'https://tracedrop.loklabs.workers.dev',
  traceDropRepoUrl: 'https://github.com/Loknath7082/tracedrop',
  secureAuthRepoUrl: 'https://github.com/Loknath7082/secure-auth-demo',
  nodePerfRepoUrl: 'https://github.com/Loknath7082/nodejs-perf-mistakes',
};

export interface SocialLink {
  label: string;
  url: string;
  icon: IconName;
}

export interface HeroContent {
  greeting: string;
  nameLines: string[];
  role: string;
  bioLines: string[];
  meta: string[];
  ctaLabel: string;
  copyEmailLabel: string;
  metrics: HeroMetric[];
}

export interface HeroMetric {
  value: string;
  label: string;
}

export const hero: HeroContent = {
  greeting: 'Hello, I\'m',
  nameLines: ['LOKNATH', 'PATEL.'],
  role: 'FULL-STACK & APPSEC ENGINEER',
  bioLines: [
    'Shipping web tools. Breaking AI-generated code.',
    'Building production TypeScript & Node.js apps,',
    'custom Semgrep SAST rules, and privacy-first browser tools.',
  ],
  meta: ['REMOTE WORLDWIDE', 'INDORE, INDIA'],
  ctaLabel: 'VIEW WORK',
  copyEmailLabel: 'COPY EMAIL',
  metrics: [
    { value: '1,123+', label: 'Automated Tests' },
    { value: 'A+', label: 'Live CSP Score' },
    { value: '7', label: 'Semgrep SAST Rules' },
  ],
};

export interface ScorecardData {
  domain: string;
  grade: string;
  score: string;
  csp: string;
  tests: string;
  tools: string;
}

export interface CliData {
  command: string;
  result: string;
  detail: string;
  findings: string[];
}

export interface ProjectLink {
  label: string;
  url: string;
  modalLabel: string;
  primary?: boolean;
}

export type ProjectVisual = 'scorecard' | 'cli' | 'badges' | 'compact';

export interface Project {
  id: string;
  title: string;
  subtitle?: string;
  visual: ProjectVisual;
  index: number;
  scorecard?: ScorecardData;
  cli?: CliData;
  badges?: string[];
  summary: string;
  tags: string[];
  links: ProjectLink[];
  flagshipWide?: boolean;
}

export const projects: Project[] = [
  {
    id: 'headervane',
    title: 'HeaderVane',
    subtitle: 'LIVE SECURITY TOOL',
    visual: 'scorecard',
    index: 1,
    flagshipWide: true,
    scorecard: {
      domain: 'headervane.loklabs.workers.dev',
      grade: 'A+',
      score: '100/100',
      csp: 'Strict',
      tests: '864 Pass',
      tools: '5 Free',
    },
    summary:
      'Web security header & CSP analyzer on Cloudflare Workers with 5 free tools and an A+ live self-scan.',
    tags: ['TypeScript', '414 Vitest', '450 Playwright'],
    links: [
      {
        label: 'Live',
        url: site.headerVaneUrl,
        modalLabel: 'VIEW LIVE',
        primary: true,
      },
      {
        label: 'Repo',
        url: site.headerVaneRepoUrl,
        modalLabel: 'VIEW REPO',
      },
    ],
  },
  {
    id: 'semgrep-rules',
    title: 'Next.js + Prisma Semgrep Rules',
    subtitle: 'OPEN-SOURCE SAST',
    visual: 'cli',
    index: 2,
    cli: {
      command: '$ semgrep --test rules/',
      result: 'CI 7/7 PASS',
      detail: 'All 7 TypeScript SAST rules validated',
      findings: [
        '! prisma-unscoped-tenant-mutation',
        '! nextjs-server-action-missing-auth',
      ],
    },
    summary:
      'Open-source SAST ruleset catching cross-tenant IDOR, mass assignment, and unprotected Server Actions.',
    tags: ['SAST / AppSec', 'Semgrep', 'Next.js + Prisma'],
    links: [
      {
        label: 'Repo',
        url: site.semgrepRepoUrl,
        modalLabel: 'VIEW REPO',
        primary: true,
      },
      {
        label: 'Audit',
        url: site.auditUrl,
        modalLabel: 'READ AUDIT',
      },
    ],
  },
  {
    id: 'tracedrop',
    title: 'TraceDrop PWA',
    subtitle: 'LIVE OFFLINE PWA',
    visual: 'badges',
    index: 3,
    badges: ['0 Server Requests', '259 Tests'],
    summary:
      '100% browser-only offline PWA extracting & cleaning WhatsApp/Telegram links with Android Share Target.',
    tags: ['PWA', 'TypeScript', 'Vitest'],
    links: [
      {
        label: 'Live',
        url: site.traceDropUrl,
        modalLabel: 'VIEW LIVE',
        primary: true,
      },
      {
        label: 'Repo',
        url: site.traceDropRepoUrl,
        modalLabel: 'VIEW REPO',
      },
    ],
  },
  {
    id: 'secure-auth',
    title: 'secure-auth-demo',
    subtitle: 'AUTH REFERENCE',
    visual: 'compact',
    index: 4,
    summary:
      'Node.js & TypeScript session auth reference with HttpOnly cookies and CSRF protection.',
    tags: ['Node.js', 'TypeScript', 'Auth'],
    links: [
      {
        label: 'Repo',
        url: site.secureAuthRepoUrl,
        modalLabel: 'VIEW REPO',
        primary: true,
      },
    ],
  },
  {
    id: 'nodejs-perf',
    title: 'nodejs-perf-mistakes',
    subtitle: 'PERF BENCHMARKS',
    visual: 'compact',
    index: 5,
    summary:
      'Reproducible Node.js API performance bottlenecks and clean production fixes.',
    tags: ['Node.js', 'Performance', 'API'],
    links: [
      {
        label: 'Repo',
        url: site.nodePerfRepoUrl,
        modalLabel: 'VIEW REPO',
        primary: true,
      },
    ],
  },
];

export interface PlatformLink {
  name: string;
  url: string;
}

export interface WritingContent {
  title: string;
  url: string;
  excerpt: string;
  platforms: PlatformLink[];
}

export const writing: WritingContent = {
  title:
    'I Audited My AI-Built Next.js + Prisma App Like an Attacker: 4 Security Flaws Scanners Missed',
  url: site.auditUrl,
  excerpt:
    'A full attack-surface audit of an AI-generated Next.js + Prisma application revealing cross-tenant IDOR, mass assignment, unprotected Server Actions, and authorization bypasses that automated scanners missed.',
  platforms: [
    { name: 'Dev.to', url: site.devto },
    { name: 'Hashnode', url: site.hashnode },
  ],
};

export interface StackGroup {
  category: string;
  items: StackItem[];
}

export interface StackItem {
  name: string;
  icon?: string;
}

export const stackGroups: StackGroup[] = [
  {
    category: 'Full-Stack',
    items: [
      { name: 'TypeScript', icon: 'typescript' },
      { name: 'React', icon: 'react' },
      { name: 'Next.js', icon: 'nextjs' },
      { name: 'Astro', icon: 'astro' },
      { name: 'Node.js', icon: 'nodejs' },
      { name: 'Python', icon: 'python' },
      { name: 'Django', icon: 'django' },
      { name: 'Tailwind CSS', icon: 'tailwind' },
      { name: 'Zod', icon: 'zod' },
    ],
  },
  {
    category: 'Data & Cloud',
    items: [
      { name: 'PostgreSQL', icon: 'postgresql' },
      { name: 'MySQL', icon: 'mysql' },
      { name: 'Prisma ORM', icon: 'prisma' },
      { name: 'Cloudflare Workers', icon: 'cloudflare' },
      { name: 'Vercel', icon: 'vercel' },
      { name: 'Docker', icon: 'docker' },
      { name: 'MongoDB', icon: 'mongodb' },
    ],
  },
  {
    category: 'Testing & AppSec',
    items: [
      { name: 'Playwright', icon: 'playwright' },
      { name: 'Vitest', icon: 'vitest' },
      { name: 'Semgrep', icon: 'semgrep' },
      { name: 'Burp Suite', icon: 'burp' },
      { name: 'OWASP Top 10', icon: 'owasp' },
    ],
  },
];

export interface ProofRow {
  name: string;
  detail: string;
  stat: string;
}

export const proofRows: ProofRow[] = [
  {
    name: 'Dev.to AI Code Audit',
    detail: 'Cross-tenant IDOR, mass assignment, unprotected Server Actions, auth bypass',
    stat: '4 FLAWS',
  },
  {
    name: 'HeaderVane Self-Scan',
    detail: 'CSP, HSTS, Permissions-Policy, Referrer-Policy, X-Frame-Options all strict',
    stat: '100/100',
  },
  {
    name: 'Semgrep Rules CI',
    detail: '7 TypeScript SAST rules validated across Next.js + Prisma patterns',
    stat: '7/7 CI',
  },
  {
    name: 'TraceDrop PWA',
    detail: 'Offline-first, zero server requests, Android Share Target integration',
    stat: '259 TESTS',
  },
];

export interface Principle {
  title: string;
  desc: string;
}

export const principles: Principle[] = [
  {
    title: 'Ship Fast, Audit Faster',
    desc: 'Every feature ships with a threat model. If you can\'t break it, you don\'t understand it.',
  },
  {
    title: 'Zero Trust by Default',
    desc: 'No implicit trust: not between services, not between tenants, not between your code and an LLM.',
  },
  {
    title: 'Automate the Boring, Own the Critical',
    desc: 'Tests, linting, scans run on every push. Human review focuses on architecture and abuse cases.',
  },
];

export interface ProofModalContent {
  id: string;
  title: string;
  lead: string;
  headers: string[];
}

export const securityProof: ProofModalContent = {
  id: 'header-proof',
  title: 'Planned Security Headers',
  lead: 'Targeting HeaderVane A+ (100/100) with this CSP configuration:',
  headers: [
    "Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    'Strict-Transport-Security: max-age=63072000; includeSubDomains; preload',
    'X-Content-Type-Options: nosniff',
    'X-Frame-Options: DENY',
    'Referrer-Policy: strict-origin-when-cross-origin',
    'Permissions-Policy: camera=(), microphone=(), geolocation=()',
  ],
};

export const footer = {
  builtWith: 'Built with Astro ·',
  linkLabel: 'Verify Headers on HeaderVane',
  linkUrl: site.headerVaneUrl,
};

export const navLinks = [
  { label: 'WORK', href: '#shipped-work' },
  { label: 'AUDITS', href: '#writing' },
  { label: 'STACK', href: '#philosophy' },
  { label: 'CONTACT', href: '#contact' },
];