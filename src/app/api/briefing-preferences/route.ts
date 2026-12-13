import { INTELLIGENCE_VERTICALS } from '@/config/verticals';
import { isSupabasePublicConfigured } from '@/config/env';
import { BadRequestError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';

interface BriefingPreferenceBody {
  fullName?: unknown;
  email?: unknown;
  verticalSlug?: unknown;
  cadence?: unknown;
  notes?: unknown;
  consent?: unknown;
}

const VALID_CADENCES = new Set([
  'daily-morning',
  'market-close',
  'weekly-research',
]);

export async function POST(request: Request) {
  try {
    let raw: BriefingPreferenceBody;
    try {
      raw = (await request.json()) as BriefingPreferenceBody;
    } catch {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const fullName = typeof raw.fullName === 'string' ? raw.fullName.trim() : '';
    const email = typeof raw.email === 'string' ? raw.email.trim().toLowerCase() : '';
    const verticalSlug = typeof raw.verticalSlug === 'string' ? raw.verticalSlug.trim() : '';
    const cadence = typeof raw.cadence === 'string' ? raw.cadence.trim() : '';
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
    if (!VALID_CADENCES.has(cadence)) {
      fieldErrors.cadence = 'Please select a valid dispatch cadence.';
    }
    if (!consent) {
      fieldErrors.consent = 'Please confirm digest preference acknowledgment.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      throw new BadRequestError('Please review the highlighted briefing preference fields.', {
        fieldErrors,
      });
    }

    const supabaseConfigured = isSupabasePublicConfigured();

    return apiSuccess({
      accepted: true,
      persisted: false,
      supabaseConfigured,
      summary: {
        fullName,
        email,
        verticalSlug,
        cadence,
        hasNotes: notes.length > 0,
      },
      message: supabaseConfigured
        ? 'Validated cleanly. Database persistence table binding will be activated in Phase 03.'
        : 'Validated cleanly via /api/briefing-preferences. Configure Supabase credentials to persist reader subscriptions.',
    });
  } catch (error) {
    return apiError(error);
  }
}
