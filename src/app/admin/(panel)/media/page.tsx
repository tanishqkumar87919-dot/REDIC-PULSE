import { MediaAdminClient, type AdminMediaItem } from '@/components/admin/media/MediaAdminClient';
import { requireAdminSession } from '@/lib/auth/admin-guard';
import { buildPublicMediaObjectUrl } from '@/lib/cms/revalidation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { STORAGE_BUCKETS } from '@/lib/supabase/storage';

export const dynamic = 'force-dynamic';

export default async function AdminMediaPage() {
  const actor = await requireAdminSession('media');
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from('media_library')
    .select(
      'id, bucket_id, storage_path, mime_type, byte_size, alt_text, caption, is_public, created_at'
    )
    .order('created_at', { ascending: false })
    .limit(120);

  const initialMedia: AdminMediaItem[] = (data ?? []).map((row) => ({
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

  return <MediaAdminClient initialMedia={initialMedia} actorRole={actor.role} />;
}
