import { NextResponse } from 'next/server';
import { getSupabaseConfigStatus } from '@/config/env';
import {
  BadRequestError,
  ConfigurationError,
  NotFoundError,
  UnauthorizedError,
  UpstreamError,
} from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { enforceRateLimit, RATE_LIMIT_RULES } from '@/lib/security/rate-limit';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { STORAGE_BUCKETS } from '@/lib/supabase/storage';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    enforceRateLimit(
      request,
      RATE_LIMIT_RULES.researchDownload,
      'Research PDF download rate limit reached. Please try again shortly.'
    );

    const cfg = getSupabaseConfigStatus();
    if (!cfg.publicConfigured || !cfg.adminConfigured) {
      throw new ConfigurationError(
        'Research PDF downloads require active Supabase database and storage configuration.'
      );
    }

    const { slug } = await context.params;
    const normalizedSlug = slug.trim();
    if (!normalizedSlug || normalizedSlug.length > 160) {
      throw new BadRequestError('Invalid research report identifier.');
    }

    const admin = createSupabaseAdminClient();
    const { data: report, error: reportErr } = await admin
      .from('research_reports')
      .select(
        'id, slug, title, status, is_verified, published_at, is_subscriber_only, report_media_id, download_count'
      )
      .eq('slug', normalizedSlug)
      .maybeSingle();

    if (reportErr) {
      throw new UpstreamError('Failed to look up research report.', reportErr);
    }

    const isDue =
      report?.published_at === null ||
      (report?.published_at ? new Date(report.published_at).getTime() <= Date.now() : true);

    if (!report || report.status !== 'published' || !report.is_verified || !isDue) {
      throw new NotFoundError('Requested research report is not available.');
    }

    if (report.is_subscriber_only) {
      const serverSupabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await serverSupabase.auth.getUser();
      if (!user) {
        throw new UnauthorizedError(
          'Sign in or activate your REDIC PULSE subscriber account to download this PDF report.'
        );
      }
    }

    if (!report.report_media_id) {
      throw new NotFoundError('No downloadable PDF attachment is linked to this report yet.');
    }

    const { data: media, error: mediaErr } = await admin
      .from('media_library')
      .select('id, bucket_id, storage_path')
      .eq('id', report.report_media_id)
      .maybeSingle();

    if (mediaErr || !media || media.bucket_id !== STORAGE_BUCKETS.researchReports) {
      throw new NotFoundError('Research PDF asset record could not be located.');
    }

    const { data: signed, error: signErr } = await admin.storage
      .from(STORAGE_BUCKETS.researchReports)
      .createSignedUrl(media.storage_path, 3600, {
        download: `${report.slug}.pdf`,
      });

    if (signErr || !signed?.signedUrl) {
      throw new UpstreamError('Failed to generate signed download URL for PDF report.', signErr);
    }

    await admin
      .from('research_reports')
      .update({ download_count: (report.download_count ?? 0) + 1 })
      .eq('id', report.id);

    const url = new URL(request.url);
    if (url.searchParams.get('format') === 'json') {
      return apiSuccess(
        {
          downloadUrl: signed.signedUrl,
          filename: `${report.slug}.pdf`,
          expiresInSeconds: 3600,
        },
        200,
        { 'Cache-Control': 'no-store, max-age=0' }
      );
    }

    return NextResponse.redirect(signed.signedUrl, {
      status: 302,
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (error) {
    return apiError(error);
  }
}
