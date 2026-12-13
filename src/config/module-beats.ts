import type { ArticleItem } from '@/types/content';
import type { VerticalSlug } from '@/types/domain';

export interface ModuleBeatDefinition {
  slug: string;
  label: string;
  shortLabel: string;
  description: string;
  keywords: readonly string[];
}

export const BUSINESS_BEATS: readonly ModuleBeatDefinition[] = [
  {
    slug: 'startup-launches',
    label: 'Startup Launches',
    shortLabel: 'Launches',
    description: 'New venture incorporation, deep-tech spinouts, and product debuts across India.',
    keywords: ['startup', 'launch', 'spinout', 'founder', 'seed'],
  },
  {
    slug: 'funding-announcements',
    label: 'Funding Announcements',
    shortLabel: 'Funding',
    description: 'Venture equity rounds, Series A–D raises, institutional debt, and cap-table milestones.',
    keywords: ['funding', 'series', 'raise', 'venture capital', 'investment', 'round'],
  },
  {
    slug: 'acquisitions',
    label: 'Acquisitions',
    shortLabel: 'Acquisitions',
    description: 'Strategic buyouts, majority stake deals, distressed asset takeovers, and CCI filings.',
    keywords: ['acquisition', 'acquire', 'buyout', 'stake purchase', 'takeover'],
  },
  {
    slug: 'mergers',
    label: 'Mergers',
    shortLabel: 'Mergers',
    description: 'NCLT-approved schemes of arrangement, conglomerate combinations, and demergers.',
    keywords: ['merger', 'amalgamation', 'nclt', 'demerger', 'consolidat'],
  },
  {
    slug: 'company-expansions',
    label: 'Company Expansions',
    shortLabel: 'Expansions',
    description: 'Manufacturing plants, tier-2 GCC hubs, retail rollouts, and international market entries.',
    keywords: ['expansion', 'facility', 'capacity', 'gcc', 'export hub', 'rollout'],
  },
  {
    slug: 'business-developments',
    label: 'Business Developments',
    shortLabel: 'Developments',
    description: 'Board restructurings, joint ventures, enterprise partnerships, and unit-economics shifts.',
    keywords: ['joint venture', 'partnership', 'earnings', 'msme', 'fintech', 'corporate'],
  },
] as const;

export const TECHNOLOGY_BEATS: readonly ModuleBeatDefinition[] = [
  {
    slug: 'artificial-intelligence',
    label: 'Artificial Intelligence',
    shortLabel: 'AI',
    description: 'Foundational LLMs, sovereign Indic AI compute clusters, and agentic systems.',
    keywords: ['artificial intelligence', 'indiaai', 'llm', 'generative ai', 'gpu'],
  },
  {
    slug: 'machine-learning',
    label: 'Machine Learning',
    shortLabel: 'ML',
    description: 'Domain-tuned inference models, forecasting pipelines, MLOps, and retrieval architectures.',
    keywords: ['machine learning', 'training', 'benchmark', 'fine-tuning', 'predictive'],
  },
  {
    slug: 'robotics',
    label: 'Robotics',
    shortLabel: 'Robotics',
    description: 'Warehouse automation, surgical bots, humanoid prototypes, and industrial cobots.',
    keywords: ['robotics', 'autonomous', 'automation', 'actuator', 'warehouse bot'],
  },
  {
    slug: 'cloud-computing',
    label: 'Cloud Computing',
    shortLabel: 'Cloud',
    description: 'Sovereign cloud regions, Kubernetes platforms, GPU colocation, and distributed systems.',
    keywords: ['cloud', 'colocation', 'data center', 'kubernetes', 'hyperscale'],
  },
  {
    slug: 'cybersecurity',
    label: 'Cybersecurity',
    shortLabel: 'Cybersecurity',
    description: 'CERT-In advisories, zero-trust enterprise defense, OT security, and post-quantum crypto.',
    keywords: ['cybersecurity', 'cert-in', 'zero-trust', 'vulnerability', 'threat'],
  },
  {
    slug: 'semiconductors',
    label: 'Semiconductors',
    shortLabel: 'Semiconductors',
    description: 'ATMP/OSAT fabs, RISC-V silicon IP, DLI design teams, and compound semiconductor wafers.',
    keywords: ['semiconductor', 'fab', 'osat', 'risc-v', 'silicon', 'dli'],
  },
  {
    slug: 'emerging-technologies',
    label: 'Emerging Technologies',
    shortLabel: 'Emerging Tech',
    description: 'Quantum computing, spatial interfaces, synthetic biology, and next-gen telecom (6G).',
    keywords: ['quantum', 'emerging', 'photonics', 'spacetech', '6g', 'biotech'],
  },
] as const;

export function getModuleBeatsForVertical(vertical: VerticalSlug | string): readonly ModuleBeatDefinition[] {
  if (vertical === 'business-startups') return BUSINESS_BEATS;
  if (vertical === 'technology-ai') return TECHNOLOGY_BEATS;
  return [];
}

export function findBeatBySlug(
  vertical: VerticalSlug | string,
  beatSlug: string | null | undefined
): ModuleBeatDefinition | undefined {
  if (!beatSlug) return undefined;
  return getModuleBeatsForVertical(vertical).find((b) => b.slug === beatSlug);
}

export function matchesArticleBeat(
  article: Pick<ArticleItem, 'moduleBeat' | 'tags' | 'title' | 'summary' | 'categorySlug'>,
  beatSlug: string | null | undefined
): boolean {
  if (!beatSlug || beatSlug === 'all') return true;
  if (article.moduleBeat === beatSlug) return true;

  const beat = findBeatBySlug(article.categorySlug, beatSlug);
  if (!beat) return true;

  const tagMatch = article.tags.some(
    (t) =>
      t.toLowerCase() === beat.label.toLowerCase() ||
      t.toLowerCase().replace(/[^a-z0-9]+/g, '-') === beat.slug
  );
  if (tagMatch) return true;

  const haystack = `${article.title} ${article.summary} ${article.tags.join(' ')}`.toLowerCase();
  return beat.keywords.some((kw) => haystack.includes(kw));
}
