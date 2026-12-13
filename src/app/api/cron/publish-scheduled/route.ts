import { timingSafeEqual } from 'node:crypto';
import { ConfigurationError, UnauthorizedError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import {
  promoteDueScheduledArticles,
  promoteDueScheduledModuleRecords,
} from '@/lib/cms/service';

export const dynamic = 'force-dynamic';

function tokensMatch(expected: string, actual: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(actual);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Scheduled publishing webhook endpoint (protected by `CRON_SECRET` Bearer token).
 * Promotes `status = 'scheduled'` articles whose `scheduled_at <= now()`.
 */
export async function POST(request: Request) {
  try {
    const secret = process.env.CRON_SECRET?.trim();
    if (!secret) {
      throw new ConfigurationError('CRON_SECRET is not configured for scheduled publication.');
    }

    const authHeader = request.headers.get('authorization') ?? '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token || !tokensMatch(secret, token)) {
      throw new UnauthorizedError('Invalid scheduled publishing authorization token.');
    }

    const [articlesRes, modulesRes] = await Promise.all([
      promoteDueScheduledArticles(),
      promoteDueScheduledModuleRecords(),
    ]);
    return apiSuccess({
      promotedCount: articlesRes.promotedCount + modulesRes.promotedCount,
      promotedSlugs: articlesRes.promotedSlugs,
      promotedModuleCount: modulesRes.promotedCount,
    });
  } catch (error) {
    return apiError(error);
  }
}

/**
 * Vercel Cron invokes scheduled endpoints via HTTP GET with `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(request: Request) {
  return POST(request);
}
