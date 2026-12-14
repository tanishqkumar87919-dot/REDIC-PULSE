import { apiError, apiSuccess } from '@/lib/api/response';
import { getExternalPredictionFeeds } from '@/lib/markets/prediction-feeds';
import { enforceRateLimit, RATE_LIMIT_RULES } from '@/lib/security/rate-limit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    enforceRateLimit(
      request,
      RATE_LIMIT_RULES.marketLiveRead,
      'Too many prediction API requests. Please wait a moment.'
    );

    const payload = await getExternalPredictionFeeds();
    return apiSuccess(payload);
  } catch (error) {
    return apiError(error);
  }
}
