import { BadRequestError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { slugifyText } from '@/lib/cms/validation';
import { validatePdfUploadFile } from '@/lib/research/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { STORAGE_BUCKETS } from '@/lib/supabase/storage';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const actor = await requireAdminApiSession('research');
    const formData = await request.formData().catch(() => null);
    if (!formData) {
      throw new BadRequestError('Multipart form data with PDF file is required.');
    }

    const fileValue = formData.get('file');
    const file = validatePdfUploadFile(fileValue instanceof File ? fileValue : null);

    const arrayBuffer = await file.arrayBuffer();
    const headerBytes = new Uint8Array(arrayBuffer.slice(0, 5));
    const headerAscii = String.fromCharCode(...headerBytes);
    if (headerAscii !== '%PDF-') {
      throw new BadRequestError(
        'Uploaded file does not start with a valid %PDF- binary signature.'
      );
    }

    const titleRaw = String(formData.get('title') ?? '').trim();
    const captionRaw = String(formData.get('caption') ?? '').trim();
    const baseName = slugifyText(file.name.replace(/\.pdf$/i, '')) || 'research-report';

    const now = new Date();
    const yyyy = now.getUTCFullYear();
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    const suffix = Math.random().toString(36).slice(2, 8);
    const storagePath = `reports/${yyyy}/${mm}/${Date.now()}-${baseName}-${suffix}.pdf`;

    const supabase = await createSupabaseServerClient();
    const { error: uploadErr } = await supabase.storage
      .from(STORAGE_BUCKETS.researchReports)
      .upload(storagePath, arrayBuffer, {
        contentType: 'application/pdf',
        upsert: false,
      });

    if (uploadErr) {
      throw new UpstreamError('Failed to upload research PDF to Supabase Storage.', uploadErr);
    }

    const { data: mediaRow, error: dbErr } = await supabase
      .from('media_library')
      .insert({
        bucket_id: STORAGE_BUCKETS.researchReports,
        storage_path: storagePath,
        mime_type: 'application/pdf',
        byte_size: file.size,
        alt_text: titleRaw || file.name,
        caption: captionRaw || null,
        is_public: false,
        uploaded_by: actor.id,
      })
      .select('id, bucket_id, storage_path, mime_type, byte_size, alt_text, created_at')
      .single();

    if (dbErr || !mediaRow) {
      await supabase.storage.from(STORAGE_BUCKETS.researchReports).remove([storagePath]);
      throw new UpstreamError('Failed to record uploaded research PDF metadata.', dbErr);
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'UPLOAD_RESEARCH_PDF',
      target_table: 'media_library',
      target_id: mediaRow.id,
      summary: `Uploaded research PDF "${storagePath}" (${file.size} bytes) to ${STORAGE_BUCKETS.researchReports}.`,
    });

    return apiSuccess(
      {
        media: {
          id: mediaRow.id,
          bucketId: mediaRow.bucket_id,
          storagePath: mediaRow.storage_path,
          mimeType: mediaRow.mime_type,
          byteSize: mediaRow.byte_size,
          title: mediaRow.alt_text,
          createdAt: mediaRow.created_at,
        },
      },
      201
    );
  } catch (error) {
    return apiError(error);
  }
}
