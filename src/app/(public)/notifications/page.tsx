import type { Metadata } from 'next';
import { NotificationsClient } from '@/components/user/NotificationsClient';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { requireAuthenticatedUserPage } from '@/lib/auth/user-guard';
import { getUserNotifications } from '@/lib/auth/user-data';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Notifications',
  description: 'Breaking updates, policy alerts, research releases, and account notifications.',
  path: '/notifications',
  noIndex: true,
});

export default async function NotificationsPage() {
  const member = await requireAuthenticatedUserPage('/notifications');
  const { notifications } = await getUserNotifications(member.id);

  return (
    <Container className="space-y-8 py-12 sm:py-16">
      <div className="space-y-3 border-b border-[var(--rp-border-subtle)] pb-6">
        <Badge variant="electric">ALERTS INBOX</Badge>
        <SectionHeading
          eyebrow="NOTIFICATIONS"
          title="Intelligence Alerts & Account Notices"
          description={`Notifications scoped to ${member.email}.`}
        />
      </div>

      <NotificationsClient initialNotifications={notifications} />
    </Container>
  );
}
