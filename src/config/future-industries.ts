import type { IndustryDossierSections } from '@/types/content';

export interface FutureIndustryDefinition {
  code: string;
  slug: string;
  name: string;
  shortLabel: string;
  summary: string;
  officialPortalLabel: string;
  officialPortalUrl: string;
  defaultFrameworkSections: IndustryDossierSections;
}

export const FUTURE_RESEARCH_CATEGORIES: readonly FutureIndustryDefinition[] = [
  {
    code: 'R01',
    slug: 'artificial-intelligence',
    name: 'Artificial Intelligence',
    shortLabel: 'AI',
    summary:
      'Foundation models, sovereign compute allocation, Indic language datasets, and regulated enterprise deployment.',
    officialPortalLabel: 'IndiaAI Portal',
    officialPortalUrl: 'https://indiaai.gov.in',
    defaultFrameworkSections: {
      overview:
        'Encompasses indigenous foundational model R&D, sovereign GPU compute procurement, and sector-specific AI applications across financial, healthcare, and public-sector workloads.',
      currentSituation:
        'Published quantitative statistics remain pending primary verified dataset submission in Supabase.',
      importantCompanies:
        'Domestic foundation model startups, telecom cloud operators, global hyperscalers operating Indian regions, and enterprise IT services integrators.',
      governmentInitiatives:
        'IndiaAI Mission compute capacity provisioning, AI Centres of Excellence, and MeitY governance frameworks.',
      marketDevelopments:
        'Shift toward domain-tuned multilingual models and compliance with data residency rules.',
      growthDrivers:
        'Enterprise digitization across BFSI/telecom, availability of STEM talent, and public digital infrastructure integrations.',
      challenges:
        'High capital intensity for advanced GPU silicon, power/water demands for AI data centers, and benchmark evaluation gaps.',
      potentialOpportunities:
        'Voice-first Indic customer interfaces, autonomous workflow tooling, and regulated vertical AI copilots.',
      futureOutlook:
        'Forecast / Analytical Opinion: Analysts expect enterprise adoption to favor cost-disciplined sovereign inference architectures paired with auditable guardrails.',
    },
  },
  {
    code: 'R02',
    slug: 'semiconductor-manufacturing',
    name: 'Semiconductor Manufacturing',
    shortLabel: 'Semiconductors',
    summary:
      'Fab construction, ATMP/OSAT assembly & test facilities, fabless chip design (DLI), and wafer supply chains.',
    officialPortalLabel: 'India Semiconductor Mission',
    officialPortalUrl: 'https://ism.gov.in',
    defaultFrameworkSections: {
      overview:
        'Covers front-end wafer fabrication proposals, outsourced semiconductor assembly and test (OSAT/ATMP) lines, compound semiconductors, and fabless VLSI design IP.',
      currentSituation:
        'Verified statistical throughput depends on phased plant commissioning milestones recorded by official ISM disclosures.',
      importantCompanies:
        'Domestic conglomerates operating JV OSAT/fab ventures, global foundry technology partners, and Bengaluru/Hyderabad fabless SoC startups.',
      governmentInitiatives:
        'India Semiconductor Mission capital expenditure support and Design Linked Incentive (DLI) reimbursements.',
      marketDevelopments:
        'Multi-state industrial corridors establishing dedicated ultrapure water, uninterrupted power, and logistics clusters.',
      growthDrivers:
        'Domestic automotive, telecom equipment, power electronics, and EMS demand requiring assured mature-node supply.',
      challenges:
        'Long fab gestation timelines, specialized chemical supply localization, and yield learning curves.',
      potentialOpportunities:
        'RISC-V edge AI controllers, SiC/GaN power semiconductors, and regional packaging ecosystems.',
      futureOutlook:
        'Forecast / Analytical Opinion: Packaging (OSAT/ATMP) lines are projected by observers to reach commercial output ahead of leading-edge logic fabs.',
    },
  },
  {
    code: 'R03',
    slug: 'renewable-energy',
    name: 'Renewable Energy',
    shortLabel: 'Renewable Energy',
    summary:
      'Utility-scale solar/wind, battery energy storage systems (BESS), green hydrogen corridors, and grid balancing.',
    officialPortalLabel: 'Ministry of New & Renewable Energy',
    officialPortalUrl: 'https://mnre.gov.in',
    defaultFrameworkSections: {
      overview:
        'Encompasses photovoltaic manufacturing, onshore/offshore wind corridors, grid-scale battery storage, pumped hydro, and green hydrogen electrolyzers.',
      currentSituation:
        'Verified generation and tender capacities are ingested only from cited CEA/MNRE releases published into Supabase.',
      importantCompanies:
        'Domestic renewable IPPs, solar module/cell manufacturers, state transmission utilities, and green molecule project developers.',
      governmentInitiatives:
        'National Green Hydrogen Mission, PLI for High-Efficiency Solar PV Modules, and Viability Gap Funding for BESS.',
      marketDevelopments:
        'Transition from intermittent standalone auctions toward Firm and Dispatchable Renewable Energy (FDRE) tenders.',
      growthDrivers:
        'Commercial & industrial open-access green PPAs, module export diversification, and declining battery pack chemistry costs.',
      challenges:
        'Inter-state transmission congestion, land acquisition delays, and upstream polysilicon/wafer import concentration.',
      potentialOpportunities:
        'Four-hour standalone BESS peak shaving, agricultural feeder solarization, and green ammonia export terminals.',
      futureOutlook:
        'Forecast / Analytical Opinion: Storage-backed renewable hybrids are projected to dominate incremental utility tendering across industrial states.',
    },
  },
  {
    code: 'R04',
    slug: 'electric-vehicles',
    name: 'Electric Vehicles',
    shortLabel: 'EVs',
    summary:
      'Two/three-wheeler electrification, passenger EVs, heavy commercial fleets, ACC battery cells, and charging grids.',
    officialPortalLabel: 'Ministry of Heavy Industries',
    officialPortalUrl: 'https://heavyindustries.gov.in',
    defaultFrameworkSections: {
      overview:
        'Tracks battery electric vehicle OEMs, traction motor/powertrain suppliers, thermal management systems, LFP cell localization, and DC fast-charging networks.',
      currentSituation:
        'Registration, subsidy, and localization metrics await verified Vahan / MHI citations published by researchers.',
      importantCompanies:
        'Indian two-wheeler EV manufacturers, legacy passenger/commercial OEM EV subsidiaries, and fleet-charging operators.',
      governmentInitiatives:
        'PM E-DRIVE scheme, PLI-Auto & Advanced Chemistry Cell (ACC) incentives, and highway charging corridor allocations.',
      marketDevelopments:
        'Fleet operators electrifying last-mile delivery logistics while commercial corridors pilot megawatt freight charging.',
      growthDrivers:
        'Lower total cost of ownership per kilometer for high-utilization commercial riders and falling LFP cell costs.',
      challenges:
        'Financing rates for commercial EV fleets, charger uptime reliability, and cell cathode/raw mineral import reliance.',
      potentialOpportunities:
        'Battery swapping standardization for commercial three-wheelers, electric buses, and local thermal/BMS electronics.',
      futureOutlook:
        'Forecast / Analytical Opinion: Unit-economics advantages are widely expected to drive commercial & light-mobility electrification fastest before mass-market passenger parity.',
    },
  },
  {
    code: 'R05',
    slug: 'defence-manufacturing',
    name: 'Defence Manufacturing',
    shortLabel: 'Defence',
    summary:
      'Indigenous aerospace, unmanned aerial systems, naval platforms, defence electronics, and export indigenisation.',
    officialPortalLabel: 'Dept. of Defence Production',
    officialPortalUrl: 'https://www.ddpmod.gov.in',
    defaultFrameworkSections: {
      overview:
        'Encompasses defence PSUs, private-sector defence prime contractors, drone/counter-drone startups, radar avionics, and naval shipyard programs.',
      currentSituation:
        'Verified order-book and export data require primary DDP/MoD disclosures published in Supabase.',
      importantCompanies:
        'Navratna defence PSUs, private industrial defence divisions, autonomous drone makers, and precision munitions suppliers.',
      governmentInitiatives:
        'Positive Indigenisation Lists, iDEX (Innovations for Defence Excellence), and Make-in-India procurement allocations.',
      marketDevelopments:
        'Expanding private-sector participation in EW suites, loitering munitions, and licensed aero-engine maintenance.',
      growthDrivers:
        'Multi-year capital modernization budgets, domestic sourcing mandates, and bilateral export agreements.',
      challenges:
        'Long trial validation cycles, certification bottlenecks, and critical propulsion/sensor import dependencies.',
      potentialOpportunities:
        'Modular autonomous ISR platforms, naval autonomous surface vessels, and Tier-1/Tier-2 defence electronics exports.',
      futureOutlook:
        'Forecast / Analytical Opinion: Analysts view indigenous electronics, unmanned systems, and MRO localization as sustained multi-year compounders.',
    },
  },
  {
    code: 'R06',
    slug: 'space-technology',
    name: 'Space Technology',
    shortLabel: 'SpaceTech',
    summary:
      'Private launch vehicles, small satellites, SAR/optical Earth observation constellations, and downstream SaaS.',
    officialPortalLabel: 'IN-SPACe Official Portal',
    officialPortalUrl: 'https://www.inspace.gov.in',
    defaultFrameworkSections: {
      overview:
        'Spans commercial launch vehicles, satellite buses, optical/SAR remote sensing payloads, propulsion sub-systems, and geospatial intelligence platforms.',
      currentSituation:
        'Launch manifests and orbital registrations depend on verified IN-SPACe and ISRO primary announcements.',
      importantCompanies:
        'Private small-lift launch companies, hyperspectral/SAR Earth Observation operators, satellite subsystem vendors, and ground-segment networks.',
      governmentInitiatives:
        'Indian Space Policy 2023 FDI liberalization, IN-SPACe authorizations, and NSIL demand aggregation.',
      marketDevelopments:
        'Integration of multi-sensor satellite telemetry into crop insurance, port tracking, and disaster resilience.',
      growthDrivers:
        'Demand for sovereign dual-use imagery, lower satellite mass budgets, and commercial global payload rideshares.',
      challenges:
        'Propulsion flight qualification hurdles, orbital launch insurance premiums, and enterprise sales cycle length.',
      potentialOpportunities:
        'Tasking-as-a-service APIs, sovereign satellite broadband backhaul, and automated geospatial risk feeds.',
      futureOutlook:
        'Forecast / Analytical Opinion: Researchers anticipate recurring SaaS revenue from downstream analytics to scale more smoothly than lumpy launch contracts.',
    },
  },
  {
    code: 'R07',
    slug: 'biotechnology',
    name: 'Biotechnology',
    shortLabel: 'Biotechnology',
    summary:
      'Biopharma biologics, CRDMO contract R&D/manufacturing, genomics, precision diagnostics, and bio-manufacturing.',
    officialPortalLabel: 'Dept. of Biotechnology (DBT)',
    officialPortalUrl: 'https://dbtindia.gov.in',
    defaultFrameworkSections: {
      overview:
        'Covers biopharmaceuticals, biosimilars, CRDMOs, genomic diagnostics, synthetic biology, and enzyme bio-manufacturing.',
      currentSituation:
        'Verified regulatory approvals and export capacity metrics are rendered only from cited DBT/CDSCO/BIRAC disclosures.',
      importantCompanies:
        'Leading biologics/biosimilar producers, listed CRDMO platforms, diagnostics networks, and BIRAC-backed translational startups.',
      governmentInitiatives:
        'BioE3 (Biotechnology for Economy, Environment and Employment) policy and BIRAC translational funding grants.',
      marketDevelopments:
        'Global supply-chain diversification lifting inquiry pipelines across mammalian and microbial CDMO capacity.',
      growthDrivers:
        'Expiring global biologics patents, domestic vaccine/biomanufacturing scale, and falling genome sequencing costs.',
      challenges:
        'Strict international FDA/EMA GMP inspection standards and multi-year clinical/regulatory timelines.',
      potentialOpportunities:
        'GLP-1 peptide capacity, bio-based industrial chemicals, and companion molecular diagnostics.',
      futureOutlook:
        'Forecast / Analytical Opinion: Sector observers note CRDMO outsourcing tailwinds alongside progressive scaling under BioE3.',
    },
  },
  {
    code: 'R08',
    slug: 'fintech',
    name: 'Fintech',
    shortLabel: 'Fintech',
    summary:
      'UPI/DPI payment rails, Account Aggregator credit underwriting, wealth infrastructure, and regtech compliance.',
    officialPortalLabel: 'RBI / NPCI Resources',
    officialPortalUrl: 'https://www.rbi.org.in',
    defaultFrameworkSections: {
      overview:
        'Monitors digital payments architecture, Account Aggregator consent lending, co-lending frameworks, embedded insurance, and cross-border payment linkages.',
      currentSituation:
        'Verified transaction volumes require official NPCI and RBI bulletin datasets attached via verified Research entries.',
      importantCompanies:
        'Payment aggregators, regulated NBFC fintech lenders, wealth/broking platforms, AA TSPs, and core banking SaaS firms.',
      governmentInitiatives:
        'UPI International linkages, RBI Digital Lending Guidelines, OCEN / Account Aggregator framework, and Regulatory Sandbox.',
      marketDevelopments:
        'Heightened regulatory focus on KYC compliance, first-loss default guarantee (FLDG) norms, and profitable credit quality.',
      growthDrivers:
        'GST formalization enabling cashflow lending, smartphone penetration, and real-time interoperable settlement rails.',
      challenges:
        'Tightening compliance costs, unsecured micro-loan credit cycles, and thinning MDR/payments take-rates.',
      potentialOpportunities:
        'MSME working-capital underwriting via GST/AA telemetry, cross-border B2B treasury FX, and wealth tokenization.',
      futureOutlook:
        'Forecast / Analytical Opinion: Industry participants expect governance-first, profitable lending & treasury platforms to outperform pure volume growth models.',
    },
  },
  {
    code: 'R09',
    slug: 'agriculture-technology',
    name: 'Agriculture Technology',
    shortLabel: 'AgriTech',
    summary:
      'Precision agronomy, cold-chain supply infrastructure, agri-input marketplaces, Kisan drones, and crop insurance telemetry.',
    officialPortalLabel: 'Ministry of Agriculture',
    officialPortalUrl: 'https://agricoop.nic.in',
    defaultFrameworkSections: {
      overview:
        'Focuses on soil/satellite precision advisory, FPO procurement marketplaces, refrigerated cold chains, agri-drones, and climate-resilient seeds.',
      currentSituation:
        'Field deployment and mandi digitization metrics await cited MoA / NABARD official research disclosures.',
      importantCompanies:
        'Agri-input B2B networks, cold-storage operators, agricultural drone startups, FPO SaaS platforms, and weather-risk insurers.',
      governmentInitiatives:
        'AgriStack Digital Public Infrastructure, Agriculture Infrastructure Fund (AIF), and Namo Drone Didi.',
      marketDevelopments:
        'Integration of land-registry DPI (AgriStack) with faster institutional crop loan and insurance claim verification.',
      growthDrivers:
        'Reduction of post-harvest perishable losses, micro-irrigation efficiency, and traceable export sourcing.',
      challenges:
        'Fragmented smallholder landholdings, thin rural distribution margins, and seasonal working-capital risk.',
      potentialOpportunities:
        'Parametric weather insurance APIs, solar cold-rooms at farm gates, and biological crop protection inputs.',
      futureOutlook:
        'Forecast / Analytical Opinion: Unit economics increasingly favor asset-light supply aggregation paired with verified warehouse credit.',
    },
  },
  {
    code: 'R10',
    slug: 'infrastructure-and-logistics',
    name: 'Infrastructure and Logistics',
    shortLabel: 'Infra & Logistics',
    summary:
      'Dedicated freight corridors, multimodal cargo parks, port digitization, green warehousing, and urban transit.',
    officialPortalLabel: 'PM GatiShakti Portal',
    officialPortalUrl: 'https://www.pmgatishakti.gov.in',
    defaultFrameworkSections: {
      overview:
        'Covers dedicated rail freight corridors, multimodal logistics parks (MMLPs), container port automation, expressway networks, and Grade-A automated warehousing.',
      currentSituation:
        'Published corridor throughput and logistics-cost metrics depend exclusively on verified MoRTH/DPIIT/ULIP disclosures.',
      importantCompanies:
        'Port terminal operators, EPC engineering primes, rail-freight logistics firms, Grade-A warehouse REITs, and ULIP software integrators.',
      governmentInitiatives:
        'PM GatiShakti National Master Plan, National Logistics Policy, ULIP (Unified Logistics Interface Platform), and Sagarmala.',
      marketDevelopments:
        'Digital container tracking via ULIP APIs reducing turnaround friction between ports, customs, and inland rail.',
      growthDrivers:
        'Manufacturing localization requiring faster domestic/export port connectivity and e-commerce Tier-2/3 fulfilment.',
      challenges:
        'Right-of-way clearances, multimodal last-mile bottlenecks, and elevated interest sensitivity for long-duration infra assets.',
      potentialOpportunities:
        'Automated cold-storage hubs near expressways, heavy commercial EV freight depots, and green port bunkering.',
      futureOutlook:
        'Forecast / Analytical Opinion: Analysts view multimodal integration via ULIP and dedicated freight rail as pivotal to lowering industrial logistics intensity.',
    },
  },
] as const;

export const RESEARCH_SECTION_LABELS: ReadonlyArray<{
  key: keyof IndustryDossierSections;
  number: string;
  label: string;
  classification: 'FACTUAL / CONTEXT' | 'FORECAST / OPINION';
}> = [
  { key: 'overview', number: '01', label: 'Industry Overview', classification: 'FACTUAL / CONTEXT' },
  {
    key: 'currentSituation',
    number: '02',
    label: 'Current Market Situation',
    classification: 'FACTUAL / CONTEXT',
  },
  {
    key: 'importantCompanies',
    number: '03',
    label: 'Important Companies',
    classification: 'FACTUAL / CONTEXT',
  },
  {
    key: 'governmentInitiatives',
    number: '04',
    label: 'Government Initiatives',
    classification: 'FACTUAL / CONTEXT',
  },
  {
    key: 'marketDevelopments',
    number: '05',
    label: 'Market Developments',
    classification: 'FACTUAL / CONTEXT',
  },
  { key: 'growthDrivers', number: '06', label: 'Growth Drivers', classification: 'FACTUAL / CONTEXT' },
  { key: 'challenges', number: '07', label: 'Challenges', classification: 'FACTUAL / CONTEXT' },
  {
    key: 'potentialOpportunities',
    number: '08',
    label: 'Potential Opportunities',
    classification: 'FORECAST / OPINION',
  },
  {
    key: 'futureOutlook',
    number: '09',
    label: 'Future Outlook',
    classification: 'FORECAST / OPINION',
  },
] as const;

export function getFutureIndustryBySlug(slug: string): FutureIndustryDefinition | undefined {
  return FUTURE_RESEARCH_CATEGORIES.find((c) => c.slug === slug);
}
