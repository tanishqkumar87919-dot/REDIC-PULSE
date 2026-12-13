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
    isSample: true,
  },
];

export const SAMPLE_MARKET_UPDATES: readonly MarketUpdateItem[] = [
  {
    id: 'sample-mkt-01',
    symbol: 'NIFTY 50',
    name: 'NSE Benchmark Equity Index (Sample)',
    exchange: 'NSE',
    assetClass: 'equity_index',
    valueLabel: '24,685.40',
    deltaLabel: '+0.64% SAMPLE',
    direction: 'up',
    currency: 'INR',
    summary: 'Sample development market placeholder representing NSE benchmark telemetry.',
    sourceName: 'Sample Feed (Phase 04 Dev)',
    recordedAt: '2026-12-13T13:00:00+05:30',
    isSample: true,
  },
  {
    id: 'sample-mkt-02',
    symbol: 'BSE SENSEX',
    name: '30-Stock Capital Market Index (Sample)',
    exchange: 'BSE',
    assetClass: 'equity_index',
    valueLabel: '81,420.15',
    deltaLabel: '+0.58% SAMPLE',
    direction: 'up',
    currency: 'INR',
    summary: 'Sample development market placeholder representing BSE Sensex telemetry.',
    sourceName: 'Sample Feed (Phase 04 Dev)',
    recordedAt: '2026-12-13T13:00:00+05:30',
    isSample: true,
  },
  {
    id: 'sample-mkt-03',
    symbol: 'INDIA 10Y',
    name: 'Sovereign Benchmark Yield (Sample)',
    exchange: 'RBI',
    assetClass: 'bond_yield',
    valueLabel: '6.780%',
    deltaLabel: '-0.02% SAMPLE',
    direction: 'down',
    currency: 'INR',
    summary: 'Sample development market placeholder representing sovereign yield telemetry.',
    sourceName: 'Sample Feed (Phase 04 Dev)',
    recordedAt: '2026-12-13T13:00:00+05:30',
    isSample: true,
  },
  {
    id: 'sample-mkt-04',
    symbol: 'USD / INR',
    name: 'Reference FX Spot Rate (Sample)',
    exchange: 'FBIL',
    assetClass: 'fx',
    valueLabel: '84.4200',
    deltaLabel: '0.00% SAMPLE',
    direction: 'flat',
    currency: 'INR',
    summary: 'Sample development market placeholder representing USD/INR spot telemetry.',
    sourceName: 'Sample Feed (Phase 04 Dev)',
    recordedAt: '2026-12-13T13:00:00+05:30',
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
    ministry: 'Ministry of Electronics & IT (MeitY)',
    jurisdiction: 'Union Government',
    sectorFocus: 'AI Infrastructure & Foundational Models',
    eligibilitySummary: 'Registered Indian startups, academic researchers, and public DPI initiatives.',
    benefitsSummary: 'Subsidized GPU compute access, dataset curation grants, and deep-tech scaling.',
    outlayCrores: 10372,
    officialUrl: 'https://indiaai.gov.in',
    publishedAt: '2026-12-11',
    isSample: true,
  },
  {
    id: 'sample-gov-02',
    slug: 'pli-advanced-chemistry-cell-battery-sample',
    title: 'PLI Scheme for Advanced Chemistry Cell (ACC) Storage (Sample)',
    ministry: 'Ministry of Heavy Industries',
    jurisdiction: 'Union Government',
    sectorFocus: 'Grid Storage & EV Cells',
    eligibilitySummary: 'Domestic cell manufacturers achieving committed GWh capacity and local value addition.',
    benefitsSummary: 'Performance-linked production subsidies over a 5-year manufacturing schedule.',
    outlayCrores: 18100,
    officialUrl: 'https://heavyindustries.gov.in',
    publishedAt: '2026-12-08',
    isSample: true,
  },
  {
    id: 'sample-gov-03',
    slug: 'design-linked-incentive-semiconductor-sample',
    title: 'Design Linked Incentive (DLI) for Fabless Silicon (Sample)',
    ministry: 'India Semiconductor Mission / MeitY',
    jurisdiction: 'Union Government',
    sectorFocus: 'Semiconductors & System-on-Chip IP',
    eligibilitySummary: 'Domestic semiconductor design firms and fabless startups developing ICs or SoCs.',
    benefitsSummary: 'Reimbursement of EDA tooling, prototyping tape-out costs, and deployment incentives.',
    outlayCrores: 1000,
    officialUrl: 'https://ism.gov.in',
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
    launchType: 'Infrastructure Corridor',
    region: 'Maharashtra',
    expectedWindow: 'Q1 2027',
    launchStatus: 'in_progress',
    summary:
      'Sample project entry tracking automated cold-storage cargo bays and direct expressway freight ramps.',
    referenceUrl: 'https://www.pmgatishakti.gov.in',
    publishedAt: '2026-12-12',
    isSample: true,
  },
  {
    id: 'sample-launch-02',
    slug: 'chennai-deepwater-cable-landing-hub-sample',
    title: 'Bay-of-Bengal Subsea Fiber Landing & Hyperscale Campus (Sample)',
    organization: 'Coastal Telecom Infrastructure Group',
    launchType: 'Digital Infrastructure',
    region: 'Tamil Nadu',
    expectedWindow: 'Q2 2027',
    launchStatus: 'announced',
    summary:
      'Sample launch record covering multi-terabit subsea interconnect capacity serving South & Southeast Asia.',
    referenceUrl: 'https://dot.gov.in',
    publishedAt: '2026-12-10',
    isSample: true,
  },
  {
    id: 'sample-launch-03',
    slug: 'commercial-heavy-duty-ev-corridor-charging-network-sample',
    title: 'Delhi–Mumbai Heavy EV Freight Megawatt Charging Network (Sample)',
    organization: 'National Highway Energy Initiative',
    launchType: 'Mobility & Clean Energy',
    region: 'West-North Corridor',
    expectedWindow: 'Q3 2027',
    launchStatus: 'announced',
    summary:
      'Sample project entry modeling high-capacity fleet charging depots paired with solar microgrids.',
    referenceUrl: 'https://powermin.gov.in',
    publishedAt: '2026-12-07',
    isSample: true,
  },
];

export const SAMPLE_DEVELOPER_PROJECTS: readonly DeveloperProjectItem[] = [
  {
    id: 'sample-dev-01',
    slug: 'beckn-ts-conformance-kit-sample',
    name: 'beckn-ts-conformance-kit (Sample)',
    maintainer: 'DPI Open Maintainers',
    repoUrl: 'https://github.com/Beckn-Protocol',
    homepageUrl: 'https://ondc.org',
    primaryLanguage: 'TypeScript',
    license: 'Apache-2.0',
    ecosystemTag: 'ONDC / Beckn',
    starsSnapshot: 1840,
    summary:
      'Sample open-source entry representing schema validation, cryptographic signing, and sandbox replay tools for ONDC nodes.',
    publishedAt: '2026-12-11',
    isSample: true,
  },
  {
    id: 'sample-dev-02',
    slug: 'indic-tokenizer-fast-rust-sample',
    name: 'indic-tokenizer-fast (Sample)',
    maintainer: 'Open Indic NLP Collective',
    repoUrl: 'https://github.com/AI4Bharat',
    homepageUrl: 'https://ai4bharat.iitm.ac.in',
    primaryLanguage: 'Rust',
    license: 'MIT',
    ecosystemTag: 'Indic AI / NLP',
    starsSnapshot: 2610,
    summary:
      'Sample developer project highlighting zero-copy BPE tokenization across 22 Indian languages with Python and Node bindings.',
    publishedAt: '2026-12-09',
    isSample: true,
  },
  {
    id: 'sample-dev-03',
    slug: 'upi-telemetry-simulator-go-sample',
    name: 'dpi-latency-bench (Sample)',
    maintainer: 'FinInfra OSS Group',
    repoUrl: 'https://github.com',
    primaryLanguage: 'Go',
    license: 'MIT',
    ecosystemTag: 'Payments / FinInfra',
    starsSnapshot: 940,
    summary:
      'Sample open-source project benchmarking idempotent webhook throughput and circuit-breaker resilience for high-volume payment switches.',
    publishedAt: '2026-12-06',
    isSample: true,
  },
];

export const SAMPLE_INDUSTRY_RESEARCH: readonly IndustryResearchItem[] = [
  {
    id: 'sample-ind-01',
    slug: 'india-bess-and-grid-flexibility-2031-sample',
    title: 'India Grid-Scale Battery Storage & Industrial Power Outlook (2026–2031) (Sample)',
    sector: 'Energy Storage & Clean Power',
    horizonYears: 5,
    projectedCagr: 29.4,
    summary:
      'Sample research study modeling declining LFP storage capex, renewable curtailment reduction, and industrial PPA economics.',
    methodology: 'Bottom-up tender pipeline analysis + CEA capacity projections (Sample).',
    keyFindings: [
      'Four-hour standalone BESS tariffs approach grid parity for evening peak shaving.',
      'Domestic cathode and cell assembly reduce import exposure by the decade end.',
    ],
    publishedAt: '2026-12-11',
    isSample: true,
  },
  {
    id: 'sample-ind-02',
    slug: 'commercial-space-launch-and-eo-analytics-india-sample',
    title: 'Private Small-Lift Launch & Earth Observation Downstream Market (Sample)',
    sector: 'SpaceTech & Geospatial AI',
    horizonYears: 6,
    projectedCagr: 24.8,
    summary:
      'Sample study mapping IN-SPACe authorizations, sub-meter SAR imagery analytics, and agricultural/maritime enterprise demand.',
    methodology: 'Launch manifest tracking + enterprise geospatial SaaS interviews (Sample).',
    keyFindings: [
      'Downstream geospatial analytics capture >60% of recurring commercial revenue.',
      'Crop yield, port congestion, and insurance underwriting drive domestic adoption.',
    ],
    publishedAt: '2026-12-04',
    isSample: true,
  },
];

export const SAMPLE_RESEARCH_REPORTS: readonly ResearchReportItem[] = [
  {
    id: 'sample-rep-01',
    slug: 'india-sovereign-ai-datacenter-capex-report-2026-sample',
    title: 'India Sovereign AI & Hyperscale Power-Water Infrastructure Report (Sample)',
    summary:
      'Sample whitepaper specimen mapping 2026–2030 MW pipeline across Mumbai, Chennai, Hyderabad, and Noida clusters.',
    sectorLabel: 'AI & Digital Infra',
    pageCount: 42,
    isSubscriberOnly: false,
    downloadCount: 318,
    publishedAt: '2026-12-12',
    isSample: true,
  },
  {
    id: 'sample-rep-02',
    slug: 'pli-electronics-value-addition-audit-2026-sample',
    title: 'Domestic Electronics Component Localization & Export Balance Sheet (Sample)',
    summary:
      'Sample research report auditing PCB, precision mechanics, and semiconductor assembly margins across key industrial corridors.',
    sectorLabel: 'Manufacturing & Policy',
    pageCount: 36,
    isSubscriberOnly: true,
    downloadCount: 204,
    publishedAt: '2026-12-08',
    isSample: true,
  },
  {
    id: 'sample-rep-03',
    slug: 'india-bess-and-green-ammonia-project-finance-sample',
    title: 'Bankability of Hybrid Clean Power & Green Molecules in Western India (Sample)',
    summary:
      'Sample institutional report detailing debt-service coverage ratios, electrolyzer utilization, and port export logistics.',
    sectorLabel: 'Future Markets',
    pageCount: 54,
    isSubscriberOnly: false,
    downloadCount: 412,
    publishedAt: '2026-12-02',
    isSample: true,
  },
];
