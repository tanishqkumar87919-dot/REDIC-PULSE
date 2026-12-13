import { createClient } from '@supabase/supabase-js';
import { getPublicEnv, isSupabasePublicConfigured } from '@/config/env';
import { INTELLIGENCE_VERTICALS } from '@/config/verticals';
import { BadRequestError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { enforceRateLimit, RATE_LIMIT_RULES } from '@/lib/security/rate-limit';
import type { Database, DigestCadence } from '@/types/database';

interface BriefingPreferenceBody {
  fullName?: unknown;
  email?: unknown;
  verticalSlug?: unknown;
  cadence?: unknown;
  notes?: unknown;
  consent?: unknown;
}

const CADENCE_MAP: Record<string, DigestCadence> = {
  'daily-morning': 'daily_morning',
  'market-close': 'market_close',
  'weekly-research': 'weekly_research',
};

export async function POST(request: Request) {
  try {
    enforceRateLimit(
      request,
      RATE_LIMIT_RULES.newsletterForm,
      'Too many briefing subscription attempts. Please wait a few minutes before retrying.'
    );
    let raw: BriefingPreferenceBody;
    try {
      raw = (await request.json()) as BriefingPreferenceBody;
    } catch {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const fullName = typeof raw.fullName === 'string' ? raw.fullName.trim() : '';
    const email = typeof raw.email === 'string' ? raw.email.trim().toLowerCase() : '';
    const verticalSlug = typeof raw.verticalSlug === 'string' ? raw.verticalSlug.trim() : '';
    const cadenceInput = typeof raw.cadence === 'string' ? raw.cadence.trim() : '';
    const notes = typeof raw.notes === 'string' ? raw.notes.trim() : '';
    const consent = raw.consent === true;

    const fieldErrors: Record<string, string> = {};

    if (fullName.length < 2) {
      fieldErrors.fullName = 'Please enter at least 2 characters for your full name.';
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      fieldErrors.email = 'Please provide a valid work or personal email address.';
    }
    if (!INTELLIGENCE_VERTICALS.some((v) => v.slug === verticalSlug)) {
      fieldErrors.verticalSlug = 'Please select a valid REDIC PULSE intelligence vertical.';
    }
    const mappedCadence = CADENCE_MAP[cadenceInput];
    if (!mappedCadence) {
      fieldErrors.cadence = 'Please select a valid dispatch cadence.';
    }
    if (!consent) {
      fieldErrors.consent = 'Please confirm digest preference acknowledgment.';
    }

    if (Object.keys(fieldErrors).length > 0 || !mappedCadence) {
      throw new BadRequestError('Please review the highlighted briefing preference fields.', {
        fieldErrors,
      });
    }

    const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
    const supabaseConfigured = isSupabasePublicConfigured();

    if (supabaseConfigured && supabaseUrl && supabaseAnonKey) {
      const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      const { data: categoryRow } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', verticalSlug)
        .maybeSingle();

      const { error: insertError } = await supabase.from('newsletter_subscribers').insert({
        email,
        full_name: fullName,
        preferred_category_id: categoryRow?.id ?? null,
        cadence: mappedCadence,
        notes: notes || null,
        status: 'pending',
      });

      if (insertError) {
        if (insertError.code === '23505') {
          return apiSuccess({
            accepted: true,
            persisted: true,
            supabaseConfigured: true,
            summary: { fullName, email, verticalSlug, cadence: mappedCadence },
            message: 'This email is already registered for REDIC PULSE briefings.',
          });
        }
        throw new UpstreamError('Unable to store briefing subscription in PostgreSQL.', insertError);
      }

      return apiSuccess({
        accepted: true,
        persisted: true,
        supabaseConfigured: true,
        summary: { fullName, email, verticalSlug, cadence: mappedCadence },
        message: 'Subscription preference saved to Supabase PostgreSQL (pending confirmation).',
      });
    }

    return apiSuccess({
      accepted: true,
      persisted: false,
      supabaseConfigured: false,
      summary: {
        fullName,
        email,
        verticalSlug,
        cadence: mappedCadence,
        hasNotes: notes.length > 0,
      },
      message:
        'Validated cleanly via /api/briefing-preferences. Configure Supabase credentials to persist reader subscriptions.',
    });
  } catch (error) {
    return apiError(error);
  }
}
