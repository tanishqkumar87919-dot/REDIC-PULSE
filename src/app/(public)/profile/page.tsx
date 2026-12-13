import type { Metadata } from 'next';
import { ProfileDashboardClient } from '@/components/user/ProfileDashboardClient';
import { Container } from '@/components/ui/Container';
import { requireAuthenticatedUserPage } from '@/lib/auth/user-guard';
import {
  getPersonalizedFeedForUser,
  getUserAccountBundle,
  getUserReadingHistory,
  listFollowableVerticals,
} from '@/lib/auth/user-data';
import { buildPublicPageMetadata } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  title: 'Member Profile & Preferences',
  description:
    'Manage your REDIC PULSE profile, followed verticals, newsletter digest preferences, personalized feed, and reading history.',
  path: '/profile',
  noIndex: true,
});

export default async function ProfilePage() {
  const member = await requireAuthenticatedUserPage('/profile');
  const bundle = await getUserAccountBundle(member);
  const [history, feed] = await Promise.all([
    getUserReadingHistory(member.id),
    getPersonalizedFeedForUser(bundle.followedCategories),
  ]);

  return (
    <Container className="py-12 sm:py-16">
      <ProfileDashboardClient
        initialProfile={bundle.profile}
        allVerticals={listFollowableVerticals()}
        initialFollowedSlugs={bundle.followedCategories.map((c) => c.slug)}
        initialNewsletter={bundle.newsletter}
        initialHistory={history}
        personalizedArticles={feed.items}
        counts={bundle.counts}
      />
    </Container>
  );
}
