import { BadRequestError, UpstreamError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { buildPublicMediaObjectUrl } from '@/lib/cms/revalidation';
import { slugifyText, validateImageUploadFile } from '@/lib/cms/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { STORAGE_BUCKETS } from '@/lib/supabase/storage';

export const dynamic = 'force-dynamic';

const EXT_BY_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

export async function GET(request: Request) {
  try {
    await requireAdminApiSession('media');
    const url = new URL(request.url);
    const bucketFilter = url.searchParams.get('bucket')?.trim() || STORAGE_BUCKETS.publicMedia;
    const supabase = await createSupabaseServerClient();

    let query = supabase
      .from('media_library')
      .select('id, bucket_id, storage_path, mime_type, byte_size, alt_text, caption, is_public, created_at')
      .order('created_at', { ascending: false })
      .limit(120);

    if (bucketFilter !== 'all') {
      query = query.eq(
        'bucket_id',
        bucketFilter as 'public-media' | 'research-reports' | 'user-avatars'
      );
    }

    const { data, error } = await query;

    if (error) {
      throw new UpstreamError('Failed to load media library.', error);
    }

    const items = (data ?? []).map((row) => ({
      id: row.id,
      bucketId: row.bucket_id,
      storagePath: row.storage_path,
      publicUrl:
        row.bucket_id === STORAGE_BUCKETS.publicMedia ||
        row.bucket_id === STORAGE_BUCKETS.userAvatars
          ? buildPublicMediaObjectUrl(row.bucket_id, row.storage_path) ?? ''
          : '',
      mimeType: row.mime_type,
      byteSize: row.byte_size,
      altText: row.alt_text,
      caption: row.caption ?? '',
      isPublic: row.is_public,
      createdAt: row.created_at,
    }));

    return apiSuccess({ media: items }, 200, { 'Cache-Control': 'no-store, max-age=0' });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdminApiSession('media');
    const formData = await request.formData().catch(() => null);
    if (!formData) {
      throw new BadRequestError('Multipart form data with image file is required.');
    }

    const fileValue = formData.get('file');
    const file = fileValue instanceof File ? validateImageUploadFile(fileValue) : null;
    if (!file) {
      throw new BadRequestError('A valid PNG, JPEG, or WebP file is required.');
    }

    const altTextRaw = String(formData.get('altText') ?? '').trim();
    const captionRaw = String(formData.get('caption') ?? '').trim();
    const baseName = slugifyText(file.name.replace(/\.[^.]+$/, '')) || 'article-asset';
    const ext = EXT_BY_MIME[file.type] ?? 'png';

    const now = new Date();
    const yyyy = now.getUTCFullYear();
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    const suffix = Math.random().toString(36).slice(2, 8);
    const storagePath = `articles/${yyyy}/${mm}/${Date.now()}-${baseName}-${suffix}.${ext}`;

    const supabase = await createSupabaseServerClient();
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadErr } = await supabase.storage
      .from(STORAGE_BUCKETS.publicMedia)
      .upload(storagePath, arrayBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      throw new UpstreamError('Failed to upload image to Supabase Storage.', uploadErr);
    }

    const { data: mediaRow, error: dbErr } = await supabase
      .from('media_library')
      .insert({
        bucket_id: STORAGE_BUCKETS.publicMedia,
        storage_path: storagePath,
        mime_type: file.type,
        byte_size: file.size,
        alt_text: altTextRaw || file.name,
        caption: captionRaw || null,
        is_public: true,
        uploaded_by: actor.id,
      })
      .select('id, bucket_id, storage_path, alt_text, caption, mime_type, created_at')
      .single();

    if (dbErr || !mediaRow) {
      // Clean up orphaned object if metadata insert fails
      await supabase.storage.from(STORAGE_BUCKETS.publicMedia).remove([storagePath]);
      throw new UpstreamError('Failed to record uploaded media metadata.', dbErr);
    }

    await supabase.from('admin_activity_logs').insert({
      actor_user_id: actor.id,
      action: 'UPLOAD_MEDIA',
      target_table: 'media_library',
      target_id: mediaRow.id,
      summary: `Uploaded image "${storagePath}" to ${STORAGE_BUCKETS.publicMedia}.`,
    });

    return apiSuccess(
      {
        media: {
          id: mediaRow.id,
          bucketId: mediaRow.bucket_id,
          storagePath: mediaRow.storage_path,
          publicUrl: buildPublicMediaObjectUrl(mediaRow.bucket_id, mediaRow.storage_path) ?? '',
          altText: mediaRow.alt_text,
          caption: mediaRow.caption ?? '',
          mimeType: mediaRow.mime_type,
          createdAt: mediaRow.created_at,
        },
      },
      201
    );
  } catch (error) {
    return apiError(error);
  }
}
