export type VerticalSlug =
  | 'business-startups'
  | 'stock-markets'
  | 'technology-ai'
  | 'government-policies'
  | 'upcoming-launches'
  | 'developer-ecosystem'
  | 'future-markets';

export interface IntelligenceVertical {
  id: number;
  slug: VerticalSlug;
  code: string;
  name: string;
  shortLabel: string;
  summary: string;
  coverageFocus: readonly string[];
  accentTone: 'cyan' | 'amber' | 'emerald' | 'indigo' | 'rose' | 'sky' | 'violet';
}

export type IntegrationReadiness = 'ready' | 'unconfigured' | 'degraded';
