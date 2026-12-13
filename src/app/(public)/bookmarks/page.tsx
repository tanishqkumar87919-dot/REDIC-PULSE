import type { Metadata } from 'next';
import { BookmarksClient } from '@/components/user/BookmarksClient';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { requireAuthenticatedUserPage } from '@/lib/auth/user-guard';
import { getUserBookmarks, getUserReadingHistory } from '@/lib/auth/user-data';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Saved Bookmarks & Reading History',
  description: 'Review saved news articles, research reports, and your reading history.',
  path: '/bookmarks',
  noIndex: true,
});

export default async function BookmarksPage() {
  const member = await requireAuthenticatedUserPage('/bookmarks');
  const [{ articles, reports }, history] = await Promise.all([
    getUserBookmarks(member.id),
    getUserReadingHistory(member.id),
  ]);

  return (
    <Container className="space-y-8 py-12 sm:py-16">
      <div className="space-y-3 border-b border-[var(--rp-border-subtle)] pb-6">
        <Badge variant="electric">PERSONAL LIBRARY</Badge>
        <SectionHeading
          eyebrow="SAVED INTELLIGENCE"
          title="Bookmarked Articles, Research Reports & History"
          description={`Signed in as ${member.fullName || member.email}.`}
        />
      </div>

      <BookmarksClient
        initialArticles={articles}
        initialReports={reports}
        initialHistory={history}
      />
    </Container>
  );
}
