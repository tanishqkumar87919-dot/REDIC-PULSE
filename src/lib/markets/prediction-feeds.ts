export interface PolymarketOutcomeBracket {
  label: string;
  probabilityPct: number;
  tokenId: string;
}

export interface PolymarketHistoryPoint {
  timestampIso: string;
  label: string;
  probabilityPct: number;
}

export interface PolymarketPredictionMarket {
  id: string;
  slug: string;
  title: string;
  volume24hUsd: number;
  leadOutcomeLabel: string;
  leadProbabilityPct: number;
  brackets: PolymarketOutcomeBracket[];
  history: PolymarketHistoryPoint[];
  sourceUrl: string;
}

export interface ImfForecastYearPoint {
  year: number;
  value: number;
  isForecast: boolean;
}

export interface ImfMacroForecastSeries {
  code: 'PCPIPCH' | 'NGDP_RPCH';
  title: string;
  subtitle: string;
  countryCode: 'IND';
  unit: string;
  points: ImfForecastYearPoint[];
  sourceUrl: string;
}

export interface ExternalPredictionFeedsPayload {
  fetchedAtIso: string;
  polymarketEvents: PolymarketPredictionMarket[];
  imfForecasts: ImfMacroForecastSeries[];
}

interface RawGammaMarket {
  id?: string;
  question?: string;
  groupItemTitle?: string;
  outcomePrices?: string | string[];
  clobTokenIds?: string | string[];
  active?: boolean;
  closed?: boolean;
}

interface RawGammaEvent {
  id?: string;
  slug?: string;
  title?: string;
  volume24hr?: number;
  markets?: RawGammaMarket[];
}

function safeParseJsonArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      return [];
    }
  }
  return [];
}

function downsampleHistory(
  points: Array<{ timestamp: number; price: number }>,
  maxPoints = 48
): PolymarketHistoryPoint[] {
  const valid = points.filter(
    (p) =>
      typeof p.timestamp === 'number' &&
      typeof p.price === 'number' &&
      Number.isFinite(p.price) &&
      p.price >= 0 &&
      p.price <= 1
  );
  if (valid.length === 0) return [];

  const step = Math.max(1, Math.floor(valid.length / maxPoints));
  const picked: Array<{ timestamp: number; price: number }> = [];
  for (let i = 0; i < valid.length; i += step) {
    picked.push(valid[i]!);
  }
  const last = valid[valid.length - 1]!;
  if (picked[picked.length - 1]?.timestamp !== last.timestamp) {
    picked.push(last);
  }

  return picked.map((pt) => {
    const dt = new Date(pt.timestamp * 1000);
    return {
      timestampIso: dt.toISOString(),
      label: dt.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'Asia/Kolkata',
      }),
      probabilityPct: Number((pt.price * 100).toFixed(1)),
    };
  });
}

async function fetchPolymarketHistoryForToken(tokenId: string): Promise<PolymarketHistoryPoint[]> {
  try {
    const url = `https://data-api.polymarket.com/v2/prices-history?tokenId=${encodeURIComponent(
      tokenId
    )}&interval=1w`;
    const res = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: Array<{ timestamp?: number; price?: number }>;
    };
    const raw = (json.data ?? [])
      .filter(
        (d): d is { timestamp: number; price: number } =>
          typeof d.timestamp === 'number' && typeof d.price === 'number'
      )
      .sort((a, b) => a.timestamp - b.timestamp);

    return downsampleHistory(raw, 48);
  } catch {
    return [];
  }
}

export async function fetchPolymarketRatePredictions(): Promise<PolymarketPredictionMarket[]> {
  try {
    const res = await fetch(
      'https://gamma-api.polymarket.com/events?active=true&closed=false&limit=15&order=volume24hr&ascending=false&tag_slug=economy',
      {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!res.ok) return [];

    const events = (await res.json()) as RawGammaEvent[];
    if (!Array.isArray(events)) return [];

    // Prioritize interest rate / Fed / central bank / inflation / macro events first
    const rateRegex = /fed|rate|bank of japan|ecb|rbi|inflation|gdp|recession|fomc/i;
    const sorted = [...events].sort((a, b) => {
      const aMatch = rateRegex.test(a.title ?? '') ? 1 : 0;
      const bMatch = rateRegex.test(b.title ?? '') ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      return (b.volume24hr ?? 0) - (a.volume24hr ?? 0);
    });

    const topEvents = sorted.slice(0, 4);
    const parsed = await Promise.all(
      topEvents.map(async (ev): Promise<PolymarketPredictionMarket | null> => {
        if (!ev.id || !ev.title || !Array.isArray(ev.markets) || ev.markets.length === 0) {
          return null;
        }

        const brackets: PolymarketOutcomeBracket[] = [];
        for (const m of ev.markets) {
          if (m.closed) continue;
          const prices = safeParseJsonArray(m.outcomePrices);
          const tokens = safeParseJsonArray(m.clobTokenIds);
          const yesProb = Number(prices[0]);
          const yesToken = tokens[0];
          if (!yesToken || !Number.isFinite(yesProb)) continue;

          brackets.push({
            label: (m.groupItemTitle || m.question || 'Outcome').trim(),
            probabilityPct: Number((yesProb * 100).toFixed(1)),
            tokenId: yesToken,
          });
        }

        if (brackets.length === 0) return null;

        brackets.sort((a, b) => b.probabilityPct - a.probabilityPct);
        const topBrackets = brackets.slice(0, 5);
        const lead = topBrackets[0]!;
        const history = await fetchPolymarketHistoryForToken(lead.tokenId);

        return {
          id: ev.id,
          slug: ev.slug || ev.id,
          title: ev.title,
          volume24hUsd: Math.round(Number(ev.volume24hr ?? 0)),
          leadOutcomeLabel: lead.label,
          leadProbabilityPct: lead.probabilityPct,
          brackets: topBrackets,
          history,
          sourceUrl: `https://polymarket.com/event/${ev.slug || ev.id}`,
        };
      })
    );

    return parsed.filter((item): item is PolymarketPredictionMarket => item !== null);
  } catch {
    return [];
  }
}

async function fetchSingleImfIndicator(
  code: 'PCPIPCH' | 'NGDP_RPCH',
  title: string,
  subtitle: string
): Promise<ImfMacroForecastSeries | null> {
  try {
    const res = await fetch(
      `https://www.imf.org/external/datamapper/api/v1/${code}/IND`,
      {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!res.ok) return null;

    const json = (await res.json()) as {
      values?: Record<string, Record<string, Record<string, number>>>;
    };
    const indMap = json.values?.[code]?.IND;
    if (!indMap) return null;

    const currentYear = new Date().getFullYear();
    const points: ImfForecastYearPoint[] = Object.entries(indMap)
      .map(([yrStr, val]) => {
        const yr = Number(yrStr);
        const num = Number(val);
        if (!Number.isInteger(yr) || yr < 2022 || yr > 2031 || !Number.isFinite(num)) {
          return null;
        }
        return {
          year: yr,
          value: Number(num.toFixed(1)),
          isForecast: yr >= currentYear,
        };
      })
      .filter((item): item is ImfForecastYearPoint => item !== null)
      .sort((a, b) => a.year - b.year);

    if (points.length === 0) return null;

    return {
      code,
      title,
      subtitle,
      countryCode: 'IND',
      unit: '% YoY',
      points,
      sourceUrl: `https://www.imf.org/external/datamapper/${code}/IND`,
    };
  } catch {
    return null;
  }
}

export async function fetchImfIndiaMacroForecasts(): Promise<ImfMacroForecastSeries[]> {
  const [cpi, gdp] = await Promise.all([
    fetchSingleImfIndicator(
      'PCPIPCH',
      'India CPI Inflation Rate Forecast',
      'IMF World Economic Outlook consumer price inflation (% annual avg)'
    ),
    fetchSingleImfIndicator(
      'NGDP_RPCH',
      'India Real GDP Growth Forecast',
      'IMF World Economic Outlook real GDP growth trajectory (% annual)'
    ),
  ]);

  return [cpi, gdp].filter((item): item is ImfMacroForecastSeries => item !== null);
}

export async function getExternalPredictionFeeds(): Promise<ExternalPredictionFeedsPayload> {
  const [polymarketEvents, imfForecasts] = await Promise.all([
    fetchPolymarketRatePredictions(),
    fetchImfIndiaMacroForecasts(),
  ]);

  return {
    fetchedAtIso: new Date().toISOString(),
    polymarketEvents,
    imfForecasts,
  };
}
