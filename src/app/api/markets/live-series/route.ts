import { apiError, apiSuccess } from '@/lib/api/response';
import {
  getAllLiveBenchmarkSeries,
  getLiveMarketSeries,
  type LiveChartRange,
} from '@/lib/markets/live-series';
import { enforceRateLimit, RATE_LIMIT_RULES } from '@/lib/security/rate-limit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    enforceRateLimit(
      request,
      RATE_LIMIT_RULES.marketLiveRead,
      'Too many live market series requests. Please wait a moment.'
    );

    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get('symbol') ?? 'USD/INR';
    const rawRange = searchParams.get('range') ?? '1mo';
    const range: LiveChartRange =
      rawRange === '5d' || rawRange === '3mo' ? rawRange : '1mo';

    if (searchParams.get('all') === '1') {
      const all = await getAllLiveBenchmarkSeries(range);
      return apiSuccess({ items: all });
    }

    const series = await getLiveMarketSeries(symbol, range);
    return apiSuccess(series);
  } catch (error) {
    return apiError(error);
  }
}
