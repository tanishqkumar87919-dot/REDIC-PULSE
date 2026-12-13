import { AdminModuleClient } from '@/components/admin/AdminModuleClient';
import { requireAdminSession } from '@/lib/auth/admin-guard';
import { getAdminSectionConfig, type AdminSectionKey } from '@/lib/auth/rbac';
import { getAdminSectionRows } from '@/lib/data/admin-queries';

export async function AdminSectionView({ section }: { section: AdminSectionKey }) {
  const actor = await requireAdminSession(section);
  const config = getAdminSectionConfig(section);
  const initialRows = await getAdminSectionRows(section);

  return (
    <AdminModuleClient
      section={section}
      title={config.label}
      description={config.description}
      initialRows={initialRows}
      actorRole={actor.role}
    />
  );
}
