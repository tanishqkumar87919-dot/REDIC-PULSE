import type { ReactNode } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { requireAdminSession } from '@/lib/auth/admin-guard';

export const dynamic = 'force-dynamic';

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const actor = await requireAdminSession();

  return <AdminShell actor={actor}>{children}</AdminShell>;
}
