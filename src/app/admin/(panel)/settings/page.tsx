import {
  SettingsAdminClient,
  type WebsiteSettingRow,
} from '@/components/admin/settings/SettingsAdminClient';
import { requireAdminSession } from '@/lib/auth/admin-guard';
import { getPublicWebsiteVisibilitySettings } from '@/lib/data/queries';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requireAdminSession('settings');
  const supabase = await createSupabaseServerClient();

  const [{ data }, visibility] = await Promise.all([
    supabase.from('website_settings').select('*').order('key', { ascending: true }),
    getPublicWebsiteVisibilitySettings(),
  ]);

  const initialSettings: WebsiteSettingRow[] = (data ?? []).map((s) => ({
    key: s.key,
    value: s.value,
    description: s.description,
    isPublic: s.is_public,
    updatedAt: s.updated_at,
  }));

  return (
    <SettingsAdminClient
      initialSettings={initialSettings}
      initialVisibility={visibility}
    />
  );
}
