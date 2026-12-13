import { UpstreamError } from '@/lib/api/errors';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const STORAGE_BUCKETS = {
  publicMedia: 'public-media',
  researchReports: 'research-reports',
  userAvatars: 'user-avatars',
} as const;

export type StorageBucketName = (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];

export async function getPublicStorageUrl(
  bucket: StorageBucketName,
  objectPath: string
): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
  return data.publicUrl;
}

export async function createSignedStorageUrl(
  bucket: StorageBucketName,
  objectPath: string,
  expiresInSeconds = 3600
): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(objectPath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new UpstreamError('Failed to generate signed Supabase Storage URL.', error);
  }

  return data.signedUrl;
}

export async function createSignedUploadTarget(
  bucket: StorageBucketName,
  objectPath: string
): Promise<{ signedUrl: string; token: string; path: string }> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage.from(bucket).createSignedUploadUrl(objectPath);

  if (error || !data) {
    throw new UpstreamError('Failed to create signed Supabase upload target.', error);
  }

  return data;
}
