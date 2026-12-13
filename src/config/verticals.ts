import type { IntelligenceVertical, VerticalSlug } from '@/types/domain';

export const INTELLIGENCE_VERTICALS: readonly IntelligenceVertical[] = [
  {
    id: 1,
    slug: 'business-startups',
    code: '01',
    name: 'Business & Startups',
    shortLabel: 'Startups',
    summary:
      'Indian venture rounds, unit-economics breakdowns, corporate restructurings, M&A filings, and founder execution.',
    coverageFocus: ['Series A–Growth Capital', 'DPIIT & SEBI Filings', 'Enterprise SaaS & D2C'],
    accentTone: 'cyan',
  },
  {
    id: 2,
    slug: 'stock-markets',
    code: '02',
    name: 'Stock Markets & Financial Updates',
    shortLabel: 'Markets',
    summary:
      'NSE/BSE equity flows, RBI monetary policy liquidity, quarterly earnings quality, and domestic institutional trends.',
    coverageFocus: ['NIFTY & Sector Rotations', 'RBI Rates & Bond Yields', 'IPO & Block Deal Trackers'],
    accentTone: 'emerald',
  },
  {
    id: 3,
    slug: 'technology-ai',
    code: '03',
    name: 'Technology & AI Developments',
    shortLabel: 'Tech & AI',
    summary:
      'Foundation models, sovereign AI compute infrastructure, semiconductor fabrication, and enterprise automation across India.',
    coverageFocus: ['IndiaAI & GPU Clusters', 'Enterprise LLM Deployments', 'Semiconductor Supply Chains'],
    accentTone: 'indigo',
  },
  {
    id: 4,
    slug: 'government-policies',
    code: '04',
    name: 'Government Schemes & Policies',
    shortLabel: 'Policy',
    summary:
      'Union budgets, PLI production incentives, regulatory circulars, digital public infrastructure, and compliance shifts.',
    coverageFocus: ['PLI & Capex Incentives', 'DPDP & Digital Governance', 'Ministry Gazettes & Tenders'],
    accentTone: 'amber',
  },
  {
    id: 5,
    slug: 'upcoming-launches',
    code: '05',
    name: 'Upcoming Launches & Projects',
    shortLabel: 'Launches',
    summary:
      'Infrastructure corridors, commercial real estate flagships, EV platforms, fintech product rollouts, and industrial parks.',
    coverageFocus: ['Expressways & Logistics Hubs', 'Flagship Commercial Assets', 'EV & Deep-Tech Rollouts'],
    accentTone: 'rose',
  },
  {
    id: 6,
    slug: 'developer-ecosystem',
    code: '06',
    name: 'Developer Ecosystem & Open Source',
    shortLabel: 'Developers',
    summary:
      'Open-source releases from Indian engineering teams, ONDC/UPI protocol updates, tooling benchmarks, and developer communities.',
    coverageFocus: ['OSS Frameworks & SDKs', 'DPI / ONDC Protocols', 'Engineering Benchmarks'],
    accentTone: 'sky',
  },
  {
    id: 7,
    slug: 'future-markets',
    code: '07',
    name: 'Future Markets & Industry Research',
    shortLabel: 'Research',
    summary:
      'Deep primary sector reports spanning green hydrogen, space-tech, defense manufacturing, and multi-year capital theses.',
    coverageFocus: ['Clean Energy & Storage', 'Space & Defense Tech', 'Macro Supply-Chain Shifts'],
    accentTone: 'violet',
  },
] as const;

export function getVerticalBySlug(slug: string): IntelligenceVertical | undefined {
  return INTELLIGENCE_VERTICALS.find((vertical) => vertical.slug === (slug as VerticalSlug));
}
