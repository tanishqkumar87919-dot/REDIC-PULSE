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

export const GOVERNMENT_SCHEME_CATEGORIES: readonly ModuleBeatDefinition[] = [
  {
    slug: 'central-scheme',
    label: 'Central Government Schemes',
    shortLabel: 'Central Scheme',
    description: 'Union ministry welfare, industrial PLI, and flagship national programs.',
    keywords: ['union', 'central', 'ministry'],
  },
  {
    slug: 'state-scheme',
    label: 'State Government Schemes',
    shortLabel: 'State Scheme',
    description: 'State-level industrial policies, subsidies, and citizen initiatives.',
    keywords: ['state', 'maharashtra', 'karnataka', 'tamil nadu', 'gujarat'],
  },
  {
    slug: 'msme-initiative',
    label: 'MSME Initiatives',
    shortLabel: 'MSME',
    description: 'Credit guarantees, CGTMSE, Udyam registration incentives, and working-capital schemes.',
    keywords: ['msme', 'credit guarantee', 'udyam'],
  },
  {
    slug: 'startup-policy',
    label: 'Startup Policies',
    shortLabel: 'Startup Policy',
    description: 'DPIIT Fund of Funds, angel tax exemptions, deep-tech grants, and state startup missions.',
    keywords: ['startup', 'dpiit', 'dli', 'seed fund'],
  },
  {
    slug: 'education-policy',
    label: 'Education Policies',
    shortLabel: 'Education',
    description: 'Higher education fellowships, AICTE/NEP reforms, AI labs, and R&D grants.',
    keywords: ['education', 'university', 'fellowship', 'nep', 'skill'],
  },
  {
    slug: 'employment-opportunity',
    label: 'Employment Opportunities',
    shortLabel: 'Employment',
    description: 'National apprenticeship incentives, EPFO payroll subsidies, and public sector drives.',
    keywords: ['employment', 'apprentice', 'hiring', 'workforce', 'jobs'],
  },
  {
    slug: 'infrastructure-project',
    label: 'Infrastructure Projects',
    shortLabel: 'Infrastructure',
    description: 'PM Gati Shakti corridors, freight terminals, green grids, and industrial parks.',
    keywords: ['infrastructure', 'corridor', 'highway', 'port', 'rail', 'grid'],
  },
  {
    slug: 'budget-announcement',
    label: 'Budget Announcements',
    shortLabel: 'Budget',
    description: 'Union and State budget allocations, capex outlays, tax revisions, and customs schedules.',
    keywords: ['budget', 'finance act', 'capex', 'outlay', 'tax'],
  },
] as const;

export const DEVELOPER_ENTRY_TYPES: readonly ModuleBeatDefinition[] = [
  {
    slug: 'github-project',
    label: 'GitHub Projects',
    shortLabel: 'GitHub',
    description: 'Public repositories, SDKs, and DPI protocols hosted on GitHub.',
    keywords: ['github', 'repo'],
  },
  {
    slug: 'open-source-tool',
    label: 'Open-Source Tools',
    shortLabel: 'OSS Tool',
    description: 'CLI tools, linters, compilers, observability utilities, and local developer tools.',
    keywords: ['tool', 'cli', 'utility'],
  },
  {
    slug: 'api',
    label: 'APIs',
    shortLabel: 'API',
    description: 'Open financial, DPI, cloud, AI inference, and identity REST/GraphQL/gRPC interfaces.',
    keywords: ['api', 'endpoint', 'spec'],
  },
  {
    slug: 'framework',
    label: 'Frameworks',
    shortLabel: 'Framework',
    description: 'Web, agentic AI, data engineering, and UI application frameworks.',
    keywords: ['framework', 'sdk'],
  },
  {
    slug: 'programming-language',
    label: 'Programming Languages',
    shortLabel: 'Language',
    description: 'Compiler releases, language specifications, runtimes, and type system updates.',
    keywords: ['language', 'compiler', 'runtime', 'rust', 'typescript', 'python'],
  },
  {
    slug: 'developer-event',
    label: 'Developer Events',
    shortLabel: 'Dev Event',
    description: 'Engineering summits, open-source conferences, workshops, and ecosystem meetups.',
    keywords: ['summit', 'conference', 'meetup', 'event'],
  },
  {
    slug: 'hackathon',
    label: 'Hackathons',
    shortLabel: 'Hackathon',
    description: 'Verified national and institutional hackathons, bounties, and buildathons.',
    keywords: ['hackathon', 'bounty', 'buildathon'],
  },
  {
    slug: 'software-release',
    label: 'Software Releases',
    shortLabel: 'Release',
    description: 'Major GA releases, LTS upgrades, security patches, and developer changelogs.',
    keywords: ['release', 'version', 'changelog'],
  },
] as const;

export const UPCOMING_LAUNCH_TYPES: readonly ModuleBeatDefinition[] = [
  {
    slug: 'smartphones',
    label: 'Upcoming Smartphones',
    shortLabel: 'Smartphones',
    description: 'Confirmed flagship handsets, domestic hardware lines, and BIS-certified devices.',
    keywords: ['smartphone', 'handset', 'mobile'],
  },
  {
    slug: 'ai-tools',
    label: 'AI Tools',
    shortLabel: 'AI Tools',
    description: 'Officially announced AI copilots, Indic voice/LLM suites, and enterprise platforms.',
    keywords: ['ai tool', 'model', 'assistant'],
  },
  {
    slug: 'software-launches',
    label: 'Software Launches',
    shortLabel: 'Software',
    description: 'Major SaaS, developer suite, operating system, and cloud platform launches.',
    keywords: ['software', 'saas', 'platform'],
  },
  {
    slug: 'startup-launches',
    label: 'Startup Launches',
    shortLabel: 'Startup Launch',
    description: 'Officially announced venture product rollouts and fintech/deep-tech commercial debuts.',
    keywords: ['startup'],
  },
  {
    slug: 'business-projects',
    label: 'Business Projects',
    shortLabel: 'Business Project',
    description: 'Confirmed manufacturing plants, joint-venture facilities, and commercial capacity additions.',
    keywords: ['plant', 'factory', 'business'],
  },
  {
    slug: 'infrastructure-projects',
    label: 'Infrastructure Projects',
    shortLabel: 'Infrastructure',
    description: 'Freight corridors, subsea cable stations, megawatt EV hubs, and port expansions.',
    keywords: ['corridor', 'cargo', 'infrastructure', 'charging'],
  },
  {
    slug: 'technology-announcements',
    label: 'Technology Announcements',
    shortLabel: 'Tech Announcement',
    description: 'Confirmed silicon, telecom spectrum, satellite, and grid-storage deployments.',
    keywords: ['announcement', 'semiconductor', 'telecom', 'subsea'],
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
