import { BadRequestError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAuthenticatedUserApi } from '@/lib/auth/user-guard';
import { getUserAccountBundle } from '@/lib/auth/user-data';
import {
  validateNewsletterPreferenceInput,
  validateProfileUpdateInput,
} from '@/lib/auth/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const member = await requireAuthenticatedUserApi();
    const bundle = await getUserAccountBundle(member);
    return apiSuccess(bundle, 200, { 'Cache-Control': 'no-store, max-age=0' });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const member = await requireAuthenticatedUserApi();
    const body = (await request.json().catch(() => null)) as {
      profile?: {
        fullName?: string;
        bio?: string;
        organization?: string;
        jobTitle?: string;
      };
      newsletter?: {
        verticalSlug?: string;
        cadence?: string;
        notes?: string;
        subscribed?: boolean;
      };
    } | null;

    if (!body || (!body.profile && !body.newsletter)) {
      throw new BadRequestError('Provide profile or newsletter preference updates.');
    }

    const supabase = await createSupabaseServerClient();

    if (body.profile) {
      const cleanProfile = validateProfileUpdateInput(body.profile);
      const { error } = await supabase
        .from('users')
        .update(cleanProfile)
        .eq('id', member.id);

      if (error) {
        throw new UpstreamError('Failed to update user profile.', error);
      }

      await supabase.auth.updateUser({
        data: { full_name: cleanProfile.full_name },
      });
    }

    if (body.newsletter) {
      const cleanPref = validateNewsletterPreferenceInput({
        fullName: body.profile?.fullName ?? member.fullName ?? member.email.split('@')[0],
        verticalSlug: body.newsletter.verticalSlug,
        cadence: body.newsletter.cadence,
        notes: body.newsletter.notes,
        subscribed: body.newsletter.subscribed,
      });

      const { data: categoryRow } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', cleanPref.verticalSlug)
        .maybeSingle();

      const { data: existingSub } = await supabase
        .from('newsletter_subscribers')
        .select('id')
        .eq('user_id', member.id)
        .maybeSingle();

      const nowIso = new Date().toISOString();
      if (existingSub) {
        const { error: subErr } = await supabase
          .from('newsletter_subscribers')
          .update({
            full_name: cleanPref.fullName,
            preferred_category_id: categoryRow?.id ?? null,
            cadence: cleanPref.cadence,
            notes: cleanPref.notes,
            status: cleanPref.status,
            ...(cleanPref.status === 'active'
              ? { verified_at: nowIso, unsubscribed_at: null }
              : { unsubscribed_at: nowIso }),
          })
          .eq('id', existingSub.id)
          .eq('user_id', member.id);

        if (subErr) {
          throw new UpstreamError('Failed to update newsletter preference.', subErr);
        }
      } else {
        const { error: insertErr } = await supabase.from('newsletter_subscribers').insert({
          user_id: member.id,
          email: member.email.toLowerCase(),
          full_name: cleanPref.fullName,
          preferred_category_id: categoryRow?.id ?? null,
          cadence: cleanPref.cadence,
          notes: cleanPref.notes,
          status: cleanPref.status,
          verified_at: cleanPref.status === 'active' ? nowIso : null,
          unsubscribed_at: cleanPref.status === 'unsubscribed' ? nowIso : null,
        });

        if (insertErr) {
          throw new UpstreamError('Failed to save newsletter preference.', insertErr);
        }
      }
    }

    const updated = await getUserAccountBundle(await requireAuthenticatedUserApi());
    return apiSuccess(updated);
  } catch (error) {
    return apiError(error);
  }
}
