import type {
  ArticleItem,
  DeveloperProjectItem,
  GovernmentSchemeItem,
  IndustryResearchItem,
  IpoItem,
  MarketUpdateItem,
  ResearchReportItem,
  UpcomingLaunchItem,
} from '@/types/content';

export const SAMPLE_ARTICLES: readonly ArticleItem[] = [
  {
    id: 'sample-art-01',
    slug: 'india-ai-compute-mission-expands-domestic-gpu-clusters',
    categorySlug: 'technology-ai',
    categoryName: 'Technology & AI Developments',
    categoryShortLabel: 'Tech & AI',
    title: 'IndiaAI Compute Allocation Expands With New Domestic GPU Procurement Window',
    subtitle: 'Subsidized compute tiers open for indigenous foundational models and academic labs',
    summary:
      'Sample briefing analyzing expanded domestic GPU cluster procurement under IndiaAI, pricing tiers per compute-hour, and enterprise adoption implications.',
    contentMarkdown: `### Executive Summary (Sample Development Article)

This sample article demonstrates the REDIC PULSE longform article layout and database schema mapping for **Technology & AI Developments**.

India's sovereign compute roadmap continues to prioritize subsidized H100/H200-class GPU access for domestic startups, multilingual model builders, and public-sector research consortia.

### Key Intelligence Signals
- **Compute Subsidization**: Tiered hourly pricing mechanisms reduce training costs for Indic-language foundational models.
- **Enterprise Workloads**: Financial services, telecom, and agritech deployments are shifting toward smaller domain-tuned models hosted within Indian data centers.
- **Data Residency**: Alignment with the Digital Personal Data Protection (DPDP) framework accelerates local colocation demand across Mumbai, Chennai, and Hyderabad.`,
    authorName: 'Rohan Deshmukh',
    authorTitle: 'Senior Technology & AI Correspondent',
    readTimeMinutes: 5,
    isFeatured: true,
    isBreaking: true,
    publishedAt: '2026-12-13T07:15:00+05:30',
    tags: ['IndiaAI', 'GPU Compute', 'Sovereign AI', 'Data Centers'],
    sources: [
      {
        name: 'MeitY IndiaAI Portal (Reference Placeholder)',
        url: 'https://indiaai.gov.in',
        type: 'government_portal',
        publishedLabel: 'Dec 2026',
        isPrimary: true,
      },
    ],
    isSample: true,
  },
  {
    id: 'sample-art-02',
    slug: 'rbi-liquidity-stance-keeps-short-term-bond-yields-anchored',
    categorySlug: 'stock-markets',
    categoryName: 'Stock Markets & Financial Updates',
    categoryShortLabel: 'Markets',
    title: 'RBI Liquidity Calibration Keeps Banking Margins and Short-End Yields Anchored',
    subtitle: 'Domestic institutional flows cushion foreign portfolio volatility across large-cap indices',
    summary:
      'Sample market commentary examining banking credit-deposit ratios, sovereign bond demand, and sectoral rotation across Indian equities.',
    contentMarkdown: `### Market Overview (Sample Development Article)

Banking liquidity management and steady domestic SIP inflows remain decisive buffers for Indian benchmark equities.

### Institutional Takeaways
- **Credit-Deposit Alignment**: Private and public sector banks continue balancing deposit mobilization with disciplined unsecured lending growth.
- **Fixed Income Anchor**: Sovereign 10-year yields reflect stable inflation expectations alongside prudent fiscal glidepaths.`,
    authorName: 'Meera Nair',
    authorTitle: 'Capital Markets Editor',
    readTimeMinutes: 4,
    isFeatured: true,
    isBreaking: true,
    publishedAt: '2026-12-13T06:40:00+05:30',
    tags: ['RBI', 'NSE', 'Banking', 'Fixed Income'],
    sources: [
      {
        name: 'Reserve Bank of India Bulletin',
        url: 'https://www.rbi.org.in',
        type: 'central_bank',
        publishedLabel: 'Dec 2026',
        isPrimary: true,
      },
    ],
    isSample: true,
  },
  {
    id: 'sample-art-03',
    slug: 'indian-enterprise-saas-founders-pivot-to-profitable-arr-growth',
    categorySlug: 'business-startups',
    categoryName: 'Business & Startups',
    categoryShortLabel: 'Startups',
    title: 'Indian B2B SaaS & Industrial Tech Startups Prioritize Cash-Efficient Expansion',
    subtitle: 'Series B and C founders tighten payback periods while scaling US and Middle East corridors',
    summary:
      'Sample venture report tracking capital discipline, unit-economics benchmarks, and domestic enterprise procurement among Indian Series B+ startups.',
    contentMarkdown: `### Venture Capital Landscape (Sample Development Article)

Late-stage domestic venture funds are rewarding repeatable gross margins and sub-14-month CAC payback across vertical SaaS and manufacturing automation startups.

### Key Benchmarks
- **Cross-Border GTM**: Bengaluru and Chennai product teams increasingly pair India R&D with regional commercial pods in Singapore, Dubai, and Austin.
- **Domestic Enterprise Adoption**: BFSI and logistics conglomerates represent faster enterprise ACV expansion than prior cycles.`,
    authorName: 'Vikramaditya Rao',
    authorTitle: 'Venture & Corporate Strategy Lead',
    readTimeMinutes: 6,
    isFeatured: true,
    isBreaking: false,
    publishedAt: '2026-12-12T19:30:00+05:30',
    tags: ['SaaS', 'Venture Capital', 'Unit Economics', 'Series B'],
    sources: [
      {
        name: 'DPIIT Startup India Portal',
        url: 'https://www.startupindia.gov.in',
        type: 'official_registry',
        publishedLabel: 'Dec 2026',
        isPrimary: true,
      },
    ],
    isSample: true,
  },
  {
    id: 'sample-art-04',
    slug: 'pli-electronics-components-tranche-targets-pcb-and-subassemblies',
    categorySlug: 'government-policies',
    categoryName: 'Government Schemes & Policies',
    categoryShortLabel: 'Policy',
    title: 'PLI Manufacturing Framework Deepens Focus on Passive Components and Sub-Assemblies',
    subtitle: 'Policy incentives shift from final smartphone assembly toward higher domestic value addition',
    summary:
      'Sample policy brief detailing how next-stage Production Linked Incentive rules target PCBs, camera modules, and industrial electronics.',
    contentMarkdown: `### Policy Analysis (Sample Development Article)

With final mobile assembly firmly established across Tamil Nadu, Uttar Pradesh, and Karnataka, industrial policy is rotating toward multi-layer PCBs, precision enclosures, and battery management sub-assemblies.

### Compliance & Capex Milestones
- **Value Addition Targets**: Tier-1 suppliers must document phased localization thresholds to qualify for fiscal incentives.
- **State Matching Infrastructure**: Plug-and-play electronics manufacturing clusters accelerate factory commissioning timelines.`,
    authorName: 'Ananya Kulkarni',
    authorTitle: 'Policy & Regulation Desk',
    readTimeMinutes: 5,
    isFeatured: false,
    isBreaking: false,
    publishedAt: '2026-12-12T16:10:00+05:30',
    tags: ['PLI Scheme', 'Electronics Manufacturing', 'Industrial Policy'],
    sources: [
      {
        name: 'Press Information Bureau (PIB)',
        url: 'https://pib.gov.in',
        type: 'government_release',
        publishedLabel: 'Dec 2026',
        isPrimary: true,
      },
    ],
    isSample: true,
  },
  {
    id: 'sample-art-05',
    slug: 'western-dedicated-freight-corridor-final-feeder-integration',
    categorySlug: 'upcoming-launches',
    categoryName: 'Upcoming Launches & Projects',
    categoryShortLabel: 'Launches',
    title: 'Logistics Corridors & Multimodal Freight Parks Enter Final Commissioning Phase',
    subtitle: 'Port-to-inland container turnaround times compress across Gujarat and Maharashtra industrial belts',
    summary:
      'Sample infrastructure report covering upcoming multimodal logistics hubs, port rail connectivity, and cold-chain capacity additions.',
    contentMarkdown: `### Infrastructure Rollout (Sample Development Article)

High-speed dedicated freight links connecting western maritime gateways with northern consumption hubs are unlocking lower per-tonne-km logistics costs for automotive, FMCG, and chemical exporters.`,
    authorName: 'Kabir Malhotra',
    authorTitle: 'Infrastructure & Projects Analyst',
    readTimeMinutes: 4,
    isFeatured: false,
    isBreaking: false,
    publishedAt: '2026-12-12T12:00:00+05:30',
    tags: ['DFCCIL', 'Logistics', 'Infrastructure', 'Multimodal Parks'],
    sources: [
      {
        name: 'PM Gati Shakti Portal',
        url: 'https://www.pmgatishakti.gov.in',
        type: 'infrastructure_portal',
        publishedLabel: 'Dec 2026',
        isPrimary: true,
      },
    ],
    isSample: true,
  },
  {
    id: 'sample-art-06',
    slug: 'ondc-beckn-protocol-v2-streaming-fulfillment-specs-for-developers',
    categorySlug: 'developer-ecosystem',
    categoryName: 'Developer Ecosystem & Open Source',
    categoryShortLabel: 'Developers',
    title: 'Open Digital Commerce & DPI Tooling Standardize Real-Time Webhook Observability',
    subtitle: 'Indian open-source maintainers publish TypeScript SDKs and schema conformance suites',
    summary:
      'Sample developer ecosystem story covering open-source DPI protocol SDKs, local-first validation harnesses, and latency benchmarks.',
    contentMarkdown: `### Engineering Ecosystem (Sample Development Article)

Maintainers building across India's open-protocol digital public infrastructure continue releasing Apache-2.0 and MIT SDKs that cut seller-node integration cycles from weeks to days.`,
    authorName: 'Siddharth Verma',
    authorTitle: 'Developer Ecosystem Editor',
    readTimeMinutes: 5,
    isFeatured: false,
    isBreaking: false,
    publishedAt: '2026-12-11T18:45:00+05:30',
    tags: ['Open Source', 'ONDC', 'Beckn Protocol', 'TypeScript'],
    sources: [
      {
        name: 'ONDC Open Protocol Documentation',
        url: 'https://ondc.org',
        type: 'open_standard',
        publishedLabel: 'Dec 2026',
        isPrimary: true,
      },
    ],
    isSample: true,
  },
  {
    id: 'sample-art-07',
    slug: 'green-ammonia-and-grid-scale-bess-economics-in-western-india',
    categorySlug: 'future-markets',
    categoryName: 'Future Markets & Industry Research',
    categoryShortLabel: 'Research',
    title: 'Grid-Scale Battery Storage & Green Ammonia Economics Reach Industrial Inflection',
    subtitle: 'Hybrid solar-plus-storage tenders narrow round-the-clock clean industrial power tariffs',
    summary:
      'Sample research briefing examining falling lithium-iron-phosphate pack pricing and coastal electrolyzer export corridors.',
    contentMarkdown: `### Long-Horizon Sector Thesis (Sample Development Article)

Co-located solar, wind, and four-hour battery energy storage systems (BESS) are establishing competitive round-the-clock power tariffs for steel, refining, and green hydrogen projects.`,
    authorName: 'Dr. Kavita Iyer',
    authorTitle: 'Principal Industry Researcher',
    readTimeMinutes: 7,
    isFeatured: false,
    isBreaking: false,
    publishedAt: '2026-12-11T11:20:00+05:30',
    tags: ['Green Hydrogen', 'BESS', 'Clean Energy', 'Future Markets'],
    sources: [
      {
        name: 'Ministry of New & Renewable Energy',
        url: 'https://mnre.gov.in',
        type: 'ministry_report',
        publishedLabel: 'Dec 2026',
        isPrimary: true,
      },
    ],
    isSample: true,
  },
  {
    id: 'sample-art-08',
    slug: 'sebi-t-plus-zero-settlement-architecture-expands-institutional-scope',
    categorySlug: 'stock-markets',
    categoryName: 'Stock Markets & Financial Updates',
    categoryShortLabel: 'Markets',
    title: 'Instant Equity Settlement Mechanics Gain Momentum Across Clearing Corporations',
    subtitle: 'Brokerage back-office stacks upgrade real-time margin and custody reconciliation APIs',
    summary:
      'Sample capital market dispatch reviewing clearing architecture changes, intraday collateral efficiency, and broker readiness.',
    contentMarkdown: `### Market Infrastructure (Sample Development Article)

Faster equity settlement cycles reduce counterparty exposure and unlock working capital velocity across retail and domestic institutional desks.`,
    authorName: 'Meera Nair',
    authorTitle: 'Capital Markets Editor',
    readTimeMinutes: 4,
    isFeatured: false,
    isBreaking: false,
    publishedAt: '2026-12-10T17:00:00+05:30',
    tags: ['SEBI', 'Market Infrastructure', 'T+0 Settlement'],
    sources: [
      {
        name: 'SEBI Circular Archive',
        url: 'https://www.sebi.gov.in',
        type: 'regulator',
        publishedLabel: 'Dec 2026',
        isPrimary: true,
      },
    ],
    isSample: true,
  },
  {
    id: 'sample-art-09',
    slug: 'fintech-credit-underwriting-adopts-account-aggregator-cashflow-models',
    categorySlug: 'business-startups',
    categoryName: 'Business & Startups',
    categoryShortLabel: 'Startups',
    title: 'MSME Lenders Scale Consent-Based Cashflow Underwriting via Account Aggregators',
    subtitle: 'GST and bank-statement telemetry shrink working-capital sanction turnaround times',
    summary:
      'Sample business update on how regulated NBFCs and fintech lenders combine GST invoice signals with Account Aggregator flows.',
    contentMarkdown: `### FinTech Credit Infrastructure (Sample Development Article)

Consent-driven financial data sharing allows MSMEs without traditional collateral to access structured invoice financing with transparent risk pricing.`,
    authorName: 'Vikramaditya Rao',
    authorTitle: 'Venture & Corporate Strategy Lead',
    readTimeMinutes: 5,
    isFeatured: false,
    isBreaking: false,
    publishedAt: '2026-12-10T10:30:00+05:30',
    tags: ['Account Aggregator', 'MSME Credit', 'FinTech', 'NBFC'],
    sources: [
      {
        name: 'Sahamati Account Aggregator Ecosystem',
        url: 'https://sahamati.org.in',
        type: 'industry_consortium',
        publishedLabel: 'Dec 2026',
        isPrimary: true,
      },
    ],
    isSample: true,
  },
  {
    id: 'sample-art-10',
    slug: 'edge-inference-chips-attract-bengaluru-fabless-design-teams',
    categorySlug: 'technology-ai',
    categoryName: 'Technology & AI Developments',
    categoryShortLabel: 'Tech & AI',
    title: 'Fabless Silicon Startups in Bengaluru and Hyderabad Target Edge AI Inference',
    subtitle: 'RISC-V neural accelerators address low-power industrial vision and automotive telemetry',
    summary:
      'Sample deep-tech report exploring Indian semiconductor design IP, EDA tooling incentives, and edge inference silicon roadmaps.',
    contentMarkdown: `### Semiconductor Design (Sample Development Article)

India's deep pool of VLSI verification engineers is increasingly transitioning from captive MNC design centers into domestic fabless IP ventures.`,
    authorName: 'Rohan Deshmukh',
    authorTitle: 'Senior Technology & AI Correspondent',
    readTimeMinutes: 6,
    isFeatured: false,
    isBreaking: false,
    publishedAt: '2026-12-09T14:20:00+05:30',
    tags: ['Semiconductors', 'RISC-V', 'Edge AI', 'DLI Scheme'],
    sources: [
      {
        name: 'India Semiconductor Mission',
        url: 'https://ism.gov.in',
        type: 'government_mission',
        publishedLabel: 'Dec 2026',
        isPrimary: true,
      },
    ],
    moduleBeat: 'semiconductors',
    isSample: true,
  },
  {
    id: 'sample-art-11',
    slug: 'bengaluru-robotics-startup-series-b-automation-rollout',
    categorySlug: 'business-startups',
    categoryName: 'Business & Startups',
    categoryShortLabel: 'Startups',
    title: 'Industrial Robotics Venture Announces $42M Series B Funding for Chakan Fulfilment Hubs',
    subtitle: 'Domestic autonomous forklift makers scale enterprise leasing across Pune and Chennai',
    summary:
      'Sample funding announcement tracking equity round participation, unit-economics milestones, and OEM deployment targets.',
    contentMarkdown: `### Funding & Expansion Breakdown (Sample Development Article)

This sample business story demonstrates structured **Funding Announcements** coverage within REDIC PULSE.

- **Capital Allocation**: 65% earmarked for servo actuator localization and sovereign cloud fleet telemetry.
- **Enterprise Pipeline**: Multi-year leasing contracts across automotive and pharma cold-chain warehouses.`,
    authorName: 'Vikramaditya Rao',
    authorTitle: 'Venture & Corporate Strategy Lead',
    readTimeMinutes: 4,
    isFeatured: false,
    isBreaking: false,
    publishedAt: '2026-12-09T09:15:00+05:30',
    moduleBeat: 'funding-announcements',
    tags: ['Funding Announcements', 'Startup Launches', 'Series B', 'Robotics'],
    sources: [
      {
        name: 'Registrar of Companies Filing (Sample)',
        url: 'https://www.mca.gov.in',
        type: 'official_filing',
        publishedLabel: 'Dec 2026',
        isPrimary: true,
      },
    ],
    isSample: true,
  },
  {
    id: 'sample-art-12',
    slug: 'domestic-cybersecurity-zero-trust-cloud-framework-advisory',
    categorySlug: 'technology-ai',
    categoryName: 'Technology & AI Developments',
    categoryShortLabel: 'Tech & AI',
    title: 'Enterprise Cloud Platforms Roll Out Zero-Trust Identity Guardrails & Post-Quantum Keys',
    subtitle: 'Critical infrastructure operators align cloud workloads with updated CERT-In resilience controls',
    summary:
      'Sample technology briefing covering cloud computing posture management, ML anomaly detection, and emerging quantum-safe cryptography.',
    contentMarkdown: `### Cloud & Cybersecurity Posture (Sample Development Article)

Enterprises running hybrid Kubernetes clusters across Mumbai and Hyderabad availability zones are adopting hardware security module attestation and machine learning traffic profiling.

1. Mandate cryptographic identity attestation across East-West microservice traffic.
2. Deploy real-time ML behavioural telemetry on privileged administrative endpoints.`,
    authorName: 'Rohan Deshmukh',
    authorTitle: 'Senior Technology & AI Correspondent',
    readTimeMinutes: 5,
    isFeatured: false,
    isBreaking: false,
    publishedAt: '2026-12-08T16:40:00+05:30',
    moduleBeat: 'cybersecurity',
    tags: ['Cybersecurity', 'Cloud Computing', 'Machine Learning', 'Emerging Technologies'],
    sources: [
      {
        name: 'CERT-In Security Advisories',
        url: 'https://www.cert-in.org.in',
        type: 'regulatory_circular',
        publishedLabel: 'Dec 2026',
        isPrimary: true,
      },
    ],
    isSample: true,
  },
];

// ZERO invented market prices: when no licensed provider key or synced DB quote is active,
// all 6 benchmark slots explicitly display "Unavailable" with data provenance metadata.
export const SAMPLE_MARKET_UPDATES: readonly MarketUpdateItem[] = [
  {
    id: 'unconfigured-mkt-nifty-50',
    symbol: 'NIFTY 50',
    name: 'NSE Nifty 50 Benchmark Index',
    exchange: 'NSE',
    assetClass: 'equity_index',
    valueLabel: 'Unavailable',
    deltaLabel: 'UNAVAILABLE',
    direction: 'awaiting-feed',
    currency: 'INR',
    summary: 'Awaiting licensed NSE market data feed or verified database publish.',
    sourceName: 'Licensed Provider Unconfigured',
    providerName: 'Twelve Data / NSE Pending',
    dataStatus: 'unavailable',
    delayMinutes: 0,
    isDailySummary: false,
    recordedAt: 'Awaiting live feed',
    hasVerifiedValue: false,
    isSample: true,
  },
  {
    id: 'unconfigured-mkt-sensex',
    symbol: 'SENSEX',
    name: 'BSE Sensex 30 Index',
    exchange: 'BSE',
    assetClass: 'equity_index',
    valueLabel: 'Unavailable',
    deltaLabel: 'UNAVAILABLE',
    direction: 'awaiting-feed',
    currency: 'INR',
    summary: 'Awaiting licensed BSE market data feed or verified database publish.',
    sourceName: 'Licensed Provider Unconfigured',
    providerName: 'Twelve Data / BSE Pending',
    dataStatus: 'unavailable',
    delayMinutes: 0,
    isDailySummary: false,
    recordedAt: 'Awaiting live feed',
    hasVerifiedValue: false,
    isSample: true,
  },
  {
    id: 'unconfigured-mkt-bank-nifty',
    symbol: 'BANK NIFTY',
    name: 'NSE Nifty Bank Index',
    exchange: 'NSE',
    assetClass: 'equity_index',
    valueLabel: 'Unavailable',
    deltaLabel: 'UNAVAILABLE',
    direction: 'awaiting-feed',
    currency: 'INR',
    summary: 'Awaiting licensed NSE Banking Index feed or verified database publish.',
    sourceName: 'Licensed Provider Unconfigured',
    providerName: 'Twelve Data / NSE Pending',
    dataStatus: 'unavailable',
    delayMinutes: 0,
    isDailySummary: false,
    recordedAt: 'Awaiting live feed',
    hasVerifiedValue: false,
    isSample: true,
  },
  {
    id: 'unconfigured-mkt-gold',
    symbol: 'GOLD',
    name: 'Gold Bullion Spot',
    exchange: 'Bullion / Spot',
    assetClass: 'commodity',
    valueLabel: 'Unavailable',
    deltaLabel: 'UNAVAILABLE',
    direction: 'awaiting-feed',
    currency: 'USD',
    summary: 'Awaiting licensed bullion commodity feed or verified database publish.',
    sourceName: 'Licensed Provider Unconfigured',
    providerName: 'Twelve Data / Bullion Pending',
    dataStatus: 'unavailable',
    delayMinutes: 0,
    isDailySummary: false,
    recordedAt: 'Awaiting live feed',
    hasVerifiedValue: false,
    isSample: true,
  },
  {
    id: 'unconfigured-mkt-silver',
    symbol: 'SILVER',
    name: 'Silver Bullion Spot',
    exchange: 'Bullion / Spot',
    assetClass: 'commodity',
    valueLabel: 'Unavailable',
    deltaLabel: 'UNAVAILABLE',
    direction: 'awaiting-feed',
    currency: 'USD',
    summary: 'Awaiting licensed bullion commodity feed or verified database publish.',
    sourceName: 'Licensed Provider Unconfigured',
    providerName: 'Twelve Data / Bullion Pending',
    dataStatus: 'unavailable',
    delayMinutes: 0,
    isDailySummary: false,
    recordedAt: 'Awaiting live feed',
    hasVerifiedValue: false,
    isSample: true,
  },
  {
    id: 'unconfigured-mkt-usdinr',
    symbol: 'USD/INR',
    name: 'US Dollar / Indian Rupee FX',
    exchange: 'FBIL / FX',
    assetClass: 'fx',
    valueLabel: 'Unavailable',
    deltaLabel: 'UNAVAILABLE',
    direction: 'awaiting-feed',
    currency: 'INR',
    summary: 'Awaiting licensed FX feed or verified database publish.',
    sourceName: 'Licensed Provider Unconfigured',
    providerName: 'Twelve Data / Alpha Vantage Pending',
    dataStatus: 'unavailable',
    delayMinutes: 0,
    isDailySummary: false,
    recordedAt: 'Awaiting live feed',
    hasVerifiedValue: false,
    isSample: true,
  },
];

export const SAMPLE_IPOS: readonly IpoItem[] = [
  {
    id: 'sample-ipo-01',
    slug: 'meridian-precision-electronics-ipo-sample',
    companyName: 'Meridian Precision Electronics Ltd. (Sample)',
    exchange: 'NSE / BSE',
    sector: 'EMS & Industrial Components',
    ipoStatus: 'open',
    priceBandLabel: '₹412 – ₹435',
    lotSize: 34,
    issueSizeCrores: 1850,
    subscriptionLabel: '4.85x (Sample)',
    openDate: '2026-12-12',
    closeDate: '2026-12-16',
    listingDate: '2026-12-21',
    notes: 'Sample development IPO record demonstrating the public.ipo_information table schema.',
    isSample: true,
  },
  {
    id: 'sample-ipo-02',
    slug: 'kaveri-grid-storage-systems-ipo-sample',
    companyName: 'Kaveri Grid Storage Systems Ltd. (Sample)',
    exchange: 'NSE / BSE',
    sector: 'Clean Energy & BESS',
    ipoStatus: 'upcoming',
    priceBandLabel: '₹280 – ₹295',
    lotSize: 50,
    issueSizeCrores: 1240,
    subscriptionLabel: 'Awaiting Open',
    openDate: '2026-12-19',
    closeDate: '2026-12-23',
    listingDate: '2026-12-29',
    notes: 'Sample development IPO record demonstrating upcoming primary-market filing metadata.',
    isSample: true,
  },
  {
    id: 'sample-ipo-03',
    slug: 'navis-cloud-logistics-ipo-sample',
    companyName: 'Navis Cloud Logistics Technologies Ltd. (Sample)',
    exchange: 'NSE',
    sector: 'Supply Chain SaaS',
    ipoStatus: 'listed',
    priceBandLabel: '₹540 – ₹568',
    lotSize: 26,
    issueSizeCrores: 920,
    subscriptionLabel: '18.40x (Sample)',
    openDate: '2026-12-01',
    closeDate: '2026-12-04',
    listingDate: '2026-12-09',
    notes: 'Sample development IPO record demonstrating listed outcome tracking.',
    isSample: true,
  },
];

export const SAMPLE_GOVERNMENT_SCHEMES: readonly GovernmentSchemeItem[] = [
  {
    id: 'sample-gov-01',
    slug: 'indiaai-compute-capacity-framework-sample',
    title: 'IndiaAI Compute & Innovation Subsidy Framework (Sample)',
    schemeCategory: 'central-scheme',
    ministry: 'Ministry of Electronics & IT (MeitY)',
    jurisdiction: 'Union Government',
    sectorFocus: 'AI Infrastructure & Foundational Models',
    description:
      'National compute capacity initiative provisioning subsidized GPU compute hours and sovereign AI datasets for domestic researchers and startups.',
    eligibilitySummary: 'Registered Indian startups, academic researchers, and public DPI initiatives.',
    benefitsSummary: 'Subsidized GPU compute access, dataset curation grants, and deep-tech scaling.',
    applicationProcedure:
      'Submit entity KYC, DIPP recognition ID, and compute proposal via indiaai.gov.in application window.',
    outlayCrores: 10372,
    officialUrl: 'https://indiaai.gov.in',
    isVerified: true,
    publishedAt: '2026-12-11',
    isSample: true,
  },
  {
    id: 'sample-gov-02',
    slug: 'pli-advanced-chemistry-cell-battery-sample',
    title: 'PLI Scheme for Advanced Chemistry Cell (ACC) Storage (Sample)',
    schemeCategory: 'infrastructure-project',
    ministry: 'Ministry of Heavy Industries',
    jurisdiction: 'Union Government',
    sectorFocus: 'Grid Storage & EV Cells',
    description:
      'Production-linked capital incentive accelerating domestic giga-scale battery manufacturing lines across India.',
    eligibilitySummary: 'Domestic cell manufacturers achieving committed GWh capacity and local value addition.',
    benefitsSummary: 'Performance-linked production subsidies over a 5-year manufacturing schedule.',
    applicationProcedure:
      'Participate via CPP Portal RFP bid submission with bank guarantee and domestic value-addition schedule.',
    outlayCrores: 18100,
    officialUrl: 'https://heavyindustries.gov.in',
    isVerified: true,
    publishedAt: '2026-12-08',
    isSample: true,
  },
  {
    id: 'sample-gov-03',
    slug: 'design-linked-incentive-semiconductor-sample',
    title: 'Design Linked Incentive (DLI) for Fabless Silicon (Sample)',
    schemeCategory: 'startup-policy',
    ministry: 'India Semiconductor Mission / MeitY',
    jurisdiction: 'Union Government',
    sectorFocus: 'Semiconductors & System-on-Chip IP',
    description:
      'Financial & EDA design infrastructure support program for Indian fabless semiconductor chip startups.',
    eligibilitySummary: 'Domestic semiconductor design firms and fabless startups developing ICs or SoCs.',
    benefitsSummary: 'Reimbursement of EDA tooling, prototyping tape-out costs, and deployment incentives.',
    applicationProcedure:
      'Apply online at ism.gov.in with IC architecture brief, founder ownership disclosure, and C-DAC EDA access request.',
    outlayCrores: 1000,
    officialUrl: 'https://ism.gov.in',
    isVerified: true,
    publishedAt: '2026-12-05',
    isSample: true,
  },
];

export const SAMPLE_UPCOMING_LAUNCHES: readonly UpcomingLaunchItem[] = [
  {
    id: 'sample-launch-01',
    slug: 'navi-mumbai-multimodal-air-freight-terminal-sample',
    title: 'West-Coast Multimodal Air & Rail Cargo Terminal Phase II (Sample)',
    organization: 'Regional Logistics Consortium',
    launchType: 'infrastructure-projects',
    region: 'Maharashtra',
    expectedWindow: 'Q1 2027',
    launchStatus: 'in_progress',
    summary:
      'Sample project entry tracking automated cold-storage cargo bays and direct expressway freight ramps.',
    sourceName: 'PM GatiShakti National Master Plan Portal',
    referenceUrl: 'https://www.pmgatishakti.gov.in',
    isVerified: true,
    publishedAt: '2026-12-12',
    isSample: true,
  },
  {
    id: 'sample-launch-02',
    slug: 'chennai-deepwater-cable-landing-hub-sample',
    title: 'Bay-of-Bengal Subsea Fiber Landing & Hyperscale Campus (Sample)',
    organization: 'Coastal Telecom Infrastructure Group',
    launchType: 'technology-announcements',
    region: 'Tamil Nadu',
    expectedWindow: 'Q2 2027',
    launchStatus: 'announced',
    summary:
      'Sample launch record covering multi-terabit subsea interconnect capacity serving South & Southeast Asia.',
    sourceName: 'Department of Telecommunications Notice',
    referenceUrl: 'https://dot.gov.in',
    isVerified: true,
    publishedAt: '2026-12-10',
    isSample: true,
  },
  {
    id: 'sample-launch-03',
    slug: 'commercial-heavy-duty-ev-corridor-charging-network-sample',
    title: 'Delhi–Mumbai Heavy EV Freight Megawatt Charging Network (Sample)',
    organization: 'National Highway Energy Initiative',
    launchType: 'business-projects',
    region: 'West-North Corridor',
    expectedWindow: 'Q3 2027',
    launchStatus: 'announced',
    summary:
      'Sample project entry modeling high-capacity fleet charging depots paired with solar microgrids.',
    sourceName: 'Ministry of Power Release',
    referenceUrl: 'https://powermin.gov.in',
    isVerified: true,
    publishedAt: '2026-12-07',
    isSample: true,
  },
];

export const SAMPLE_DEVELOPER_PROJECTS: readonly DeveloperProjectItem[] = [
  {
    id: 'sample-dev-01',
    slug: 'beckn-ts-conformance-kit-sample',
    name: 'beckn-ts-conformance-kit (Sample)',
    entryType: 'open-source-tool',
    maintainer: 'DPI Open Maintainers',
    repoUrl: 'https://github.com/Beckn-Protocol',
    homepageUrl: 'https://ondc.org',
    primaryLanguage: 'TypeScript',
    license: 'Apache-2.0',
    ecosystemTag: 'ONDC / Beckn',
    releaseOrEventLabel: 'v2.4.0 Release',
    starsSnapshot: 1840,
    summary:
      'Sample open-source entry representing schema validation, cryptographic signing, and sandbox replay tools for ONDC nodes.',
    isVerified: true,
    publishedAt: '2026-12-11',
    isSample: true,
  },
  {
    id: 'sample-dev-02',
    slug: 'indic-tokenizer-fast-rust-sample',
    name: 'indic-tokenizer-fast (Sample)',
    entryType: 'github-project',
    maintainer: 'Open Indic NLP Collective',
    repoUrl: 'https://github.com/AI4Bharat',
    homepageUrl: 'https://ai4bharat.iitm.ac.in',
    primaryLanguage: 'Rust',
    license: 'MIT',
    ecosystemTag: 'Indic AI / NLP',
    releaseOrEventLabel: 'v1.8.2 Crate',
    starsSnapshot: 2610,
    summary:
      'Sample developer project highlighting zero-copy BPE tokenization across 22 Indian languages with Python and Node bindings.',
    isVerified: true,
    publishedAt: '2026-12-09',
    isSample: true,
  },
  {
    id: 'sample-dev-03',
    slug: 'upi-telemetry-simulator-go-sample',
    name: 'dpi-latency-bench (Sample)',
    entryType: 'api',
    maintainer: 'FinInfra OSS Group',
    repoUrl: 'https://github.com',
    homepageUrl: 'https://npci.org.in',
    primaryLanguage: 'Go',
    license: 'MIT',
    ecosystemTag: 'Payments / FinInfra',
    releaseOrEventLabel: 'OpenAPI 3.1 Spec',
    starsSnapshot: 940,
    summary:
      'Sample open-source project benchmarking idempotent webhook throughput and circuit-breaker resilience for high-volume payment switches.',
    isVerified: true,
    publishedAt: '2026-12-06',
    isSample: true,
  },
];

// STRICT INTEGRITY RULE: Zero invented research statistics or CAGR numbers in unseeded mode.
export const SAMPLE_INDUSTRY_RESEARCH: readonly IndustryResearchItem[] = [
  {
    id: 'sample-ind-01',
    slug: 'artificial-intelligence',
    title: 'Artificial Intelligence — Sovereign Compute & Foundation Infrastructure Framework (Sample)',
    researchCategory: 'artificial-intelligence',
    sector: 'Artificial Intelligence',
    horizonYears: 5,
    projectedCagr: null,
    summary:
      'Sample industry dossier demonstrating factual baseline separation from analytical forecasts across domestic compute procurement and Indic foundational model pipelines.',
    methodology: 'Official government circular review paired with clearly separated editorial outlook notes.',
    keyFindings: [
      'Verified Fact: Public compute allocation mechanisms target subsidized access for domestic startups and researchers.',
      'Analytical Forecast (Opinion): Enterprise adoption is projected by analysts to prioritize domain-tuned sovereign deployments.',
    ],
    sections: {
      overview:
        'Covers domestic foundation model development, GPU cluster allocation frameworks, and enterprise AI infrastructure deployment across India.',
      currentSituation:
        'Compute capacity procurement is expanding via sovereign portals while enterprise buyers evaluate compliance and residency safeguards.',
      importantCompanies:
        'Domestic AI model startups, telecommunications data-center operators, system integrators, and cloud infrastructure providers.',
      governmentInitiatives:
        'IndiaAI Mission compute subsidies, AI Centres of Excellence, and MeitY dataset platforms.',
      marketDevelopments:
        'Rising emphasis on Indic multilingual benchmarks and regional hosting zones.',
      growthDrivers:
        'Enterprise workflow automation, telecom data centers, and skilled ML engineering talent pools.',
      challenges:
        'High upstream GPU capital intensity, power/cooling availability, and model governance auditing.',
      potentialOpportunities:
        'Sector-specific financial, healthcare, legal, and agri-advisory copilots hosted within domestic jurisdictions.',
      futureOutlook:
        'Forecast / Analytical Opinion: Industry analysts expect hybrid on-premise and sovereign cloud inference topologies to gain commercial preference over the medium term.',
    },
    statistics: [],
    charts: [],
    references: [
      {
        title: 'IndiaAI Official Portal (Factual Source)',
        url: 'https://indiaai.gov.in',
        sourceType: 'official_portal',
        publishedLabel: 'Official Portal',
        classification: 'factual',
      },
    ],
    isVerified: true,
    publishedAt: '2026-12-11',
    isSample: true,
  },
  {
    id: 'sample-ind-02',
    slug: 'space-technology',
    title: 'Space Technology — Private Launch & Earth Observation Framework (Sample)',
    researchCategory: 'space-technology',
    sector: 'Space Technology',
    horizonYears: 6,
    projectedCagr: null,
    summary:
      'Sample dossier mapping IN-SPACe regulatory framework, private orbital vehicle milestones, and downstream geospatial workflows without invented figures.',
    methodology: 'Regulatory policy review + downstream enterprise adoption analysis (no synthetic figures).',
    keyFindings: [
      'Verified Fact: IN-SPACe serves as the single-window authorization agency for non-government space activities in India.',
      'Analytical Forecast (Opinion): Recurring commercial contracts may tilt increasingly toward downstream EO analytics.',
    ],
    sections: {
      overview:
        'Spans commercial launch vehicles, small-satellite manufacturing, ground stations, and Earth Observation analytics.',
      currentSituation:
        'Multiple private domestic launch and satellite ventures operate under IN-SPACe authorizations and ISRO technology transfers.',
      importantCompanies:
        'Domestic small-lift launch startups, satellite bus builders, SAR payload firms, and geospatial SaaS providers.',
      governmentInitiatives:
        'Indian Space Policy liberalization, IN-SPACe single-window framework, and NSIL commercial contracts.',
      marketDevelopments:
        'Expansion of downstream agri-monitoring, maritime compliance, and infrastructure inspection services.',
      growthDrivers:
        'Demand for sovereign dual-use imagery, lower satellite bus weights, and global export partnerships.',
      challenges:
        'High propulsion qualification costs, launch insurance premiums, and long sales cycles.',
      potentialOpportunities:
        'Constellation analytics APIs serving crop insurance, ports, defense surveillance, and utilities.',
      futureOutlook:
        'Forecast / Analytical Opinion: Editorial analysts anticipate steadier commercialization in downstream analytics before launch frequency scales rapidly.',
    },
    statistics: [],
    charts: [],
    references: [
      {
        title: 'IN-SPACe Official Portal (Factual Source)',
        url: 'https://www.inspace.gov.in',
        sourceType: 'regulatory_portal',
        publishedLabel: 'Official Portal',
        classification: 'factual',
      },
    ],
    isVerified: true,
    publishedAt: '2026-12-04',
    isSample: true,
  },
];

export const SAMPLE_RESEARCH_REPORTS: readonly ResearchReportItem[] = [
  {
    id: 'sample-rep-01',
    slug: 'india-sovereign-ai-datacenter-framework-sample',
    title: 'India Sovereign AI & Compute Infrastructure Dossier (Sample Template)',
    researchCategory: 'artificial-intelligence',
    summary:
      'Sample report layout showing strict separation of verified policy facts, cited statistical tables, SVG charts, and editorial forecasts (no invented figures).',
    bodyMarkdown:
      '## Verified Structural Context (Factual)\n\nThis sample research template demonstrates how REDIC PULSE separates **verified official policies and primary regulatory disclosures** from **editorial forecasts and analytical opinions**.\n\n### Editorial Methodology Notice\n\nStatistics and numerical charts render exclusively from administrator-published verified datasets with primary source URLs.',
    sectorLabel: 'Artificial Intelligence',
    pageCount: null,
    isSubscriberOnly: false,
    downloadCount: 0,
    hasPdfAsset: false,
    forecastNotice:
      'Analytical Notice: No synthetic market sizing statistics are displayed in unseeded mode. Qualitative sections distinguish verified policy mandates from forward-looking analytical commentary.',
    statistics: [],
    charts: [],
    references: [
      {
        title: 'MeitY IndiaAI Mission Portal',
        url: 'https://indiaai.gov.in',
        sourceType: 'official_portal',
        publishedLabel: 'Reference',
        classification: 'factual',
      },
    ],
    isVerified: true,
    publishedAt: '2026-12-12',
    isSample: true,
  },
];
