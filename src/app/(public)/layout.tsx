import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { getPublicWebsiteVisibilitySettings } from '@/lib/data/queries';

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const visibility = await getPublicWebsiteVisibilitySettings();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader hiddenSections={visibility.hiddenSections} />
      {visibility.maintenanceMode || visibility.siteAnnouncement ? (
        <div
          role="note"
          className="border-b border-[var(--rp-warning)]/35 bg-[var(--rp-warning-soft)] py-2 text-xs text-[var(--rp-text-primary)]"
        >
          <Container className="flex flex-wrap items-center gap-2.5">
            <Badge variant="warning">
              {visibility.maintenanceMode ? 'MAINTENANCE NOTICE' : 'NOTICE'}
            </Badge>
            <span>
              {visibility.siteAnnouncement ||
                'Scheduled REDIC PULSE platform maintenance in progress; public read intelligence remains online.'}
            </span>
          </Container>
        </div>
      ) : null}
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
