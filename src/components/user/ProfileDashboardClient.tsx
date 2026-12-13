'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArticleListGrid } from '@/components/cards/ArticleListGrid';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { apiRequest } from '@/lib/api/client';
import type { ReadingHistoryEntry, UserNewsletterPreference } from '@/lib/auth/user-data';
import { formatShortDate } from '@/lib/utils/date';
import type { ArticleItem } from '@/types/content';
import type { DigestCadence } from '@/types/database';

interface ProfileInfo {
  id: string;
  email: string;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  fullName: string;
  bio: string;
  organization: string;
  jobTitle: string;
  role: string;
  roleLabel: string;
  isStaff: boolean;
  createdAt: string;
}

interface VerticalOption {
  code: string;
  slug: string;
  name: string;
  shortLabel: string;
}

export function ProfileDashboardClient({
  initialProfile,
  allVerticals,
  initialFollowedSlugs,
  initialNewsletter,
  initialHistory,
  personalizedArticles,
  counts,
}: {
  initialProfile: ProfileInfo;
  allVerticals: VerticalOption[];
  initialFollowedSlugs: string[];
  initialNewsletter: UserNewsletterPreference | null;
  initialHistory: ReadingHistoryEntry[];
  personalizedArticles: ArticleItem[];
  counts: {
    bookmarks: number;
    unreadNotifications: number;
    readingHistory: number;
    followedCategories: number;
  };
}) {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileInfo>(initialProfile);
  const [fullName, setFullName] = useState(initialProfile.fullName);
  const [organization, setOrganization] = useState(initialProfile.organization);
  const [jobTitle, setJobTitle] = useState(initialProfile.jobTitle);
  const [bio, setBio] = useState(initialProfile.bio);

  const [followedSlugs, setFollowedSlugs] = useState<string[]>(initialFollowedSlugs);
  const [nlVertical, setNlVertical] = useState<string>(
    initialNewsletter?.preferredCategorySlug ?? allVerticals[0]?.slug ?? 'business-startups'
  );
  const [nlCadence, setNlCadence] = useState<DigestCadence>(
    initialNewsletter?.cadence ?? 'daily_morning'
  );
  const [nlNotes, setNlNotes] = useState(initialNewsletter?.notes ?? '');
  const [nlSubscribed, setNlSubscribed] = useState(
    initialNewsletter ? initialNewsletter.status !== 'unsubscribed' : true
  );

  const [history, setHistory] = useState<ReadingHistoryEntry[]>(initialHistory);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingFollows, setSavingFollows] = useState(false);
  const [savingNewsletter, setSavingNewsletter] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ profile: ProfileInfo }>('/api/user/profile', {
        method: 'PATCH',
        body: {
          profile: { fullName, organization, jobTitle, bio },
        },
      });
      setProfile(res.profile);
      setFeedback({ type: 'success', text: 'Profile details updated in PostgreSQL.' });
      router.refresh();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to save profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleFollowSlug = (slug: string) => {
    setFollowedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  };

  const handleSaveFollows = async () => {
    setSavingFollows(true);
    setFeedback(null);
    try {
      await apiRequest('/api/user/follows', {
        method: 'PUT',
        body: { categorySlugs: followedSlugs },
      });
      setFeedback({
        type: 'success',
        text: `Updated followed categories (${followedSlugs.length} vertical(s) active for personalized feed).`,
      });
      router.refresh();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to update followed categories.',
      });
    } finally {
      setSavingFollows(false);
    }
  };

  const handleSaveNewsletter = async (e: FormEvent) => {
    e.preventDefault();
    setSavingNewsletter(true);
    setFeedback(null);
    try {
      await apiRequest('/api/user/profile', {
        method: 'PATCH',
        body: {
          newsletter: {
            verticalSlug: nlVertical,
            cadence: nlCadence,
            notes: nlNotes,
            subscribed: nlSubscribed,
          },
        },
      });
      setFeedback({
        type: 'success',
        text: nlSubscribed
          ? 'Newsletter preferences saved and active.'
          : 'Newsletter briefing delivery paused.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to save newsletter preferences.',
      });
    } finally {
      setSavingNewsletter(false);
    }
  };

  const handleRemoveHistoryItem = async (id: string) => {
    setFeedback(null);
    try {
      await apiRequest(`/api/user/history?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to remove history item.',
      });
    }
  };

  const handleClearHistory = async () => {
    setClearingHistory(true);
    setFeedback(null);
    try {
      await apiRequest('/api/user/history?clearAll=1', { method: 'DELETE' });
      setHistory([]);
      setFeedback({ type: 'success', text: 'Reading history cleared.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to clear reading history.',
      });
    } finally {
      setClearingHistory(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/login');
      router.refresh();
    }
  };

  return (
    <div className="space-y-10">
      {/* Identity Header */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--rp-border-subtle)] pb-8">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="electric">{profile.roleLabel.toUpperCase()}</Badge>
            <Badge variant={profile.emailVerified ? 'positive' : 'warning'}>
              {profile.emailVerified ? 'Email Verified' : 'Email Pending Verification'}
            </Badge>
            <span className="font-mono text-xs text-[var(--rp-text-muted)]">
              Member since {formatShortDate(profile.createdAt)}
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-[var(--rp-text-primary)] sm:text-4xl">
            {profile.fullName || profile.email}
          </h1>
          <p className="font-mono text-xs text-[var(--rp-text-secondary)]">
            {profile.email}
            {profile.jobTitle ? ` · ${profile.jobTitle}` : ''}
            {profile.organization ? ` @ ${profile.organization}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button href="/bookmarks" variant="outline" size="sm">
            Saved ({counts.bookmarks})
          </Button>
          <Button href="/notifications" variant="outline" size="sm">
            Notifications ({counts.unreadNotifications} unread)
          </Button>
          {profile.isStaff ? (
            <Button href="/admin" variant="secondary" size="sm">
              Admin Control Panel →
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            loading={signingOut}
            onClick={() => void handleSignOut()}
          >
            Sign Out
          </Button>
        </div>
      </header>

      {feedback ? (
        <div
          role="status"
          className={`rounded-[2px] border px-4 py-2.5 text-sm ${
            feedback.type === 'success'
              ? 'border-[var(--rp-positive)]/40 bg-[var(--rp-positive-soft)] text-[var(--rp-positive)]'
              : 'border-[var(--rp-negative)]/40 bg-[var(--rp-negative-soft)] text-[var(--rp-negative)]'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Manage Profile Form */}
        <Card>
          <CardHeader>
            <span className="font-mono text-xs font-medium text-[var(--rp-text-primary)] uppercase">
              01 · Manage Profile (`public.users`)
            </span>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <FormField id="prof-name" label="Full Name" required>
                <Input
                  id="prof-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </FormField>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="prof-org" label="Organization / Firm">
                  <Input
                    id="prof-org"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="e.g. Bharat Ventures"
                  />
                </FormField>
                <FormField id="prof-title" label="Role / Designation">
                  <Input
                    id="prof-title"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Equity Analyst"
                  />
                </FormField>
              </div>
              <FormField id="prof-bio" label="Editorial Bio / Interests">
                <Textarea
                  id="prof-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Coverage areas you track across markets, policy, and research."
                />
              </FormField>
              <Button type="submit" variant="primary" size="sm" loading={savingProfile}>
                Save Profile
              </Button>
            </form>
          </CardBody>
        </Card>

        {/* Manage Newsletter Preferences */}
        <Card>
          <CardHeader className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-medium text-[var(--rp-text-primary)] uppercase">
              02 · Newsletter Preferences
            </span>
            <Badge variant={nlSubscribed ? 'positive' : 'neutral'}>
              {nlSubscribed ? 'Active Digest' : 'Paused'}
            </Badge>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSaveNewsletter} className="space-y-4">
              <FormField id="nl-vertical" label="Primary Briefing Vertical">
                <Select
                  id="nl-vertical"
                  value={nlVertical}
                  onChange={(e) => setNlVertical(e.target.value)}
                >
                  {allVerticals.map((v) => (
                    <option key={v.slug} value={v.slug}>
                      {v.code} · {v.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField id="nl-cadence" label="Dispatch Cadence">
                <Select
                  id="nl-cadence"
                  value={nlCadence}
                  onChange={(e) => setNlCadence(e.target.value as DigestCadence)}
                >
                  <option value="daily_morning">Daily Morning Brief (07:30 IST)</option>
                  <option value="market_close">Market Close Wrap (16:00 IST)</option>
                  <option value="weekly_research">Weekly Research &amp; Policy Digest</option>
                </Select>
              </FormField>

              <FormField id="nl-notes" label="Topic Focus Notes (optional)">
                <Input
                  id="nl-notes"
                  value={nlNotes}
                  onChange={(e) => setNlNotes(e.target.value)}
                  placeholder="e.g. Semiconductor PLI, RBI FX alerts"
                />
              </FormField>

              <label className="flex items-center gap-2 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-3 py-2 text-xs text-[var(--rp-text-primary)]">
                <input
                  type="checkbox"
                  checked={nlSubscribed}
                  onChange={(e) => setNlSubscribed(e.target.checked)}
                />
                <span>Receive curated REDIC PULSE briefing dispatches at {profile.email}</span>
              </label>

              <Button type="submit" variant="primary" size="sm" loading={savingNewsletter}>
                Save Newsletter Preferences
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>

      {/* Follow Categories */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-medium text-[var(--rp-text-primary)] uppercase">
            03 · Follow Categories ({followedSlugs.length} Selected)
          </span>
          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={savingFollows}
            onClick={() => void handleSaveFollows()}
          >
            Save Followed Verticals
          </Button>
        </CardHeader>
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {allVerticals.map((v) => {
              const checked = followedSlugs.includes(v.slug);
              return (
                <label
                  key={v.slug}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-md border p-3 text-xs transition-colors ${
                    checked
                      ? 'border-[var(--rp-accent)] bg-[var(--rp-accent-soft)] text-[var(--rp-text-primary)]'
                      : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] text-[var(--rp-text-secondary)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleFollowSlug(v.slug)}
                  />
                  <span>
                    <strong className="font-mono text-[11px]">{v.code}</strong> · {v.name}
                  </span>
                </label>
              );
            })}
          </div>
        </CardBody>
      </Card>

      {/* Personalized News Feed */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] tracking-wider text-[var(--rp-accent-ink)] uppercase">
              04 · PERSONALIZED NEWS FEED
            </p>
            <h2 className="font-editorial text-2xl font-semibold text-[var(--rp-text-primary)]">
              {followedSlugs.length > 0
                ? 'Stories Matched to Your Followed Categories'
                : 'Recommended Intelligence (Follow Categories Above to Personalize)'}
            </h2>
          </div>
          <Button href="/news?feed=following" variant="outline" size="sm">
            Open Full Personalized Wire →
          </Button>
        </div>

        <ArticleListGrid articles={personalizedArticles} />
      </section>

      {/* Reading History */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] tracking-wider text-[var(--rp-accent-ink)] uppercase">
              05 · READING HISTORY
            </p>
            <h2 className="font-editorial text-2xl font-semibold text-[var(--rp-text-primary)]">
              Recently Read Articles &amp; Research Reports
            </h2>
          </div>
          {history.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              loading={clearingHistory}
              onClick={() => void handleClearHistory()}
            >
              Clear Reading History
            </Button>
          ) : null}
        </div>

        {history.length === 0 ? (
          <Card>
            <CardBody className="py-8 text-sm text-[var(--rp-text-muted)]">
              No reading history recorded yet. Opening live articles on /news/[slug] or reports on
              /research/[slug] records your reading progress here.
            </CardBody>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {history.map((entry) => (
              <Card key={entry.id}>
                <CardHeader className="flex items-center justify-between gap-2">
                  <Badge variant={entry.kind === 'report' ? 'electric' : 'positive'}>
                    {entry.kind === 'report' ? 'Research Report' : entry.badgeLabel}
                  </Badge>
                  <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                    Reads: {entry.readCount} · {formatShortDate(entry.lastReadAt)}
                  </span>
                </CardHeader>
                <CardBody className="space-y-1.5">
                  <h3 className="font-editorial text-lg font-semibold text-[var(--rp-text-primary)]">
                    <Link href={entry.href} className="hover:text-[var(--rp-accent-ink)]">
                      {entry.title}
                    </Link>
                  </h3>
                  <p className="text-xs text-[var(--rp-text-secondary)]">{entry.summary}</p>
                </CardBody>
                <CardFooter className="flex items-center justify-between">
                  <Link
                    href={entry.href}
                    className="font-mono text-xs text-[var(--rp-accent-ink)] hover:underline"
                  >
                    Re-open →
                  </Link>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleRemoveHistoryItem(entry.id)}
                  >
                    Remove
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
