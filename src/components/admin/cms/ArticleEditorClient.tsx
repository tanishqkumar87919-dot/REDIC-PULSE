'use client';

import { useRouter } from 'next/navigation';
import { useState, type ChangeEvent } from 'react';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { RichTextEditor } from '@/components/admin/cms/RichTextEditor';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { apiRequest } from '@/lib/api/client';
import { canPublishContent, type PlatformRoleSlug } from '@/lib/auth/rbac';
import { getModuleBeatsForVertical } from '@/config/module-beats';
import type {
  CmsArticleRecord,
  CmsAuthorOption,
  CmsMediaOption,
  CmsTaxonomyData,
} from '@/lib/cms/service';
import { ARTICLE_STATUS_LABELS, slugifyText } from '@/lib/cms/validation';
import type { PublishStatus } from '@/types/database';

const STATUS_BADGE: Record<PublishStatus, 'positive' | 'warning' | 'neutral' | 'electric'> = {
  draft: 'warning',
  in_review: 'electric',
  scheduled: 'electric',
  published: 'positive',
  archived: 'neutral',
};

function toLocalDatetimeInput(isoValue: string | null | undefined): string {
  if (!isoValue) {
    const nextHour = new Date(Date.now() + 3600 * 1000);
    nextHour.setMinutes(0, 0, 0);
    return new Date(nextHour.getTime() - nextHour.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

interface EditableSource {
  sourceName: string;
  sourceUrl: string;
  sourceType: string;
  publishedLabel: string;
  isPrimary: boolean;
}

export function ArticleEditorClient({
  mode,
  initialArticle,
  taxonomy,
  actorRole,
  defaultCategorySlug,
}: {
  mode: 'create' | 'edit';
  initialArticle?: CmsArticleRecord | null;
  taxonomy: CmsTaxonomyData;
  actorRole: PlatformRoleSlug;
  defaultCategorySlug?: string;
}) {
  const router = useRouter();
  const canPublish = canPublishContent(actorRole);

  const defaultCategory =
    taxonomy.categories.find((c) => c.slug === defaultCategorySlug) ??
    taxonomy.categories[0];

  const [articleId, setArticleId] = useState<string | null>(initialArticle?.id ?? null);
  const [status, setStatus] = useState<PublishStatus>(initialArticle?.status ?? 'draft');
  const [title, setTitle] = useState(initialArticle?.title ?? '');
  const [slug, setSlug] = useState(initialArticle?.slug ?? '');
  const [slugLocked, setSlugLocked] = useState(Boolean(initialArticle?.slug));
  const [subtitle, setSubtitle] = useState(initialArticle?.subtitle ?? '');
  const [summary, setSummary] = useState(initialArticle?.summary ?? '');
  const [contentMarkdown, setContentMarkdown] = useState(
    initialArticle?.contentMarkdown ??
      '## Key Developments\n\nEnter the lead paragraph summarizing the primary market, regulatory, or technology development.'
  );
  const [categoryId, setCategoryId] = useState(
    initialArticle?.categoryId ?? defaultCategory?.id ?? ''
  );
  const [authorId, setAuthorId] = useState<string>(initialArticle?.authorId ?? '');
  const [coverMediaId, setCoverMediaId] = useState<string>(
    initialArticle?.coverMediaId ?? ''
  );
  const [coverImageUrl, setCoverImageUrl] = useState<string>(
    initialArticle?.coverImageUrl ?? ''
  );
  const [coverAlt, setCoverAlt] = useState(initialArticle?.coverImageAlt ?? '');
  const [coverCaption, setCoverCaption] = useState(initialArticle?.coverImageCaption ?? '');
  const [isBreaking, setIsBreaking] = useState(initialArticle?.isBreaking ?? false);
  const [isFeatured, setIsFeatured] = useState(initialArticle?.isFeatured ?? false);
  const [scheduledLocal, setScheduledLocal] = useState(() =>
    toLocalDatetimeInput(initialArticle?.scheduledAt)
  );
  const [seoTitle, setSeoTitle] = useState(initialArticle?.seoTitle ?? '');
  const [seoDescription, setSeoDescription] = useState(initialArticle?.seoDescription ?? '');
  const [moduleBeat, setModuleBeat] = useState(initialArticle?.moduleBeat ?? '');
  const [companyOrOrg, setCompanyOrOrg] = useState(initialArticle?.companyOrOrg ?? '');
  const [highlightLabel, setHighlightLabel] = useState(initialArticle?.highlightLabel ?? '');

  const selectedCategorySlug =
    taxonomy.categories.find((c) => c.id === categoryId)?.slug ?? defaultCategorySlug ?? '';
  const availableBeats = getModuleBeatsForVertical(selectedCategorySlug);

  // Tags state
  const [tags, setTags] = useState<string[]>(initialArticle?.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');

  // Sources state
  const [sources, setSources] = useState<EditableSource[]>(
    initialArticle?.sources && initialArticle.sources.length > 0
      ? initialArticle.sources
      : [
          {
            sourceName: '',
            sourceUrl: '',
            sourceType: 'official_filing',
            publishedLabel: '',
            isPrimary: true,
          },
        ]
  );

  // Live taxonomy lists updated when creating authors or uploading media inline
  const [authors, setAuthors] = useState<CmsAuthorOption[]>(taxonomy.authors);
  const [mediaLibrary, setMediaLibrary] = useState<CmsMediaOption[]>(taxonomy.media);

  // Inline New Author drawer
  const [authorModalOpen, setAuthorModalOpen] = useState(false);
  const [newAuthorName, setNewAuthorName] = useState('');
  const [newAuthorRole, setNewAuthorRole] = useState('Editorial Analyst');
  const [newAuthorBio, setNewAuthorBio] = useState('');
  const [creatingAuthor, setCreatingAuthor] = useState(false);

  // Media upload, persistence, and confirmations
  const [uploadingCover, setUploadingCover] = useState(false);
  const [savingStatus, setSavingStatus] = useState<PublishStatus | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    destructive: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    if (!slugLocked) {
      setSlug(slugifyText(nextTitle));
    }
  };

  const addTag = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    if (!tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagDraft('');
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingCover(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('altText', coverAlt || title || file.name);
      if (coverCaption) formData.append('caption', coverCaption);

      const res = await apiRequest<{ media: CmsMediaOption }>('/api/admin/cms/media', {
        method: 'POST',
        body: formData,
      });

      setMediaLibrary((prev) => [res.media, ...prev]);
      setCoverMediaId(res.media.id);
      setCoverImageUrl(res.media.publicUrl);
      setCoverAlt(res.media.altText);
      setCoverCaption(res.media.caption ?? '');
      setFeedback({ type: 'success', text: 'Featured image uploaded to Storage (public-media).' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Featured image upload failed.',
      });
    } finally {
      setUploadingCover(false);
    }
  };

  const handleCreateAuthor = async () => {
    setCreatingAuthor(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ author: CmsAuthorOption }>('/api/admin/cms/authors', {
        method: 'POST',
        body: {
          displayName: newAuthorName,
          roleTitle: newAuthorRole,
          bio: newAuthorBio,
          beatCategoryId: categoryId || null,
        },
      });
      setAuthors((prev) => [...prev, res.author]);
      setAuthorId(res.author.id);
      setAuthorModalOpen(false);
      setNewAuthorName('');
      setNewAuthorBio('');
      setFeedback({ type: 'success', text: `Author "${res.author.displayName}" added.` });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to create author profile.',
      });
    } finally {
      setCreatingAuthor(false);
    }
  };

  const persistArticle = async (
    nextStatus: PublishStatus,
    options: { navigateToPreview?: boolean } = {}
  ) => {
    setSavingStatus(nextStatus);
    setFeedback(null);

    try {
      const cleanSources = sources
        .filter((s) => s.sourceName.trim() || s.sourceUrl.trim())
        .map((s) => ({
          sourceName: s.sourceName.trim(),
          sourceUrl: s.sourceUrl.trim(),
          sourceType: s.sourceType,
          publishedLabel: s.publishedLabel.trim(),
          isPrimary: s.isPrimary,
        }));

      const scheduledIso =
        nextStatus === 'scheduled' && scheduledLocal
          ? new Date(scheduledLocal).toISOString()
          : null;

      const payload = {
        title,
        slug,
        subtitle,
        summary,
        contentMarkdown,
        categoryId,
        authorId: authorId || null,
        coverMediaId: coverMediaId || null,
        status: nextStatus,
        scheduledAt: scheduledIso,
        isBreaking,
        isFeatured,
        seoTitle: seoTitle || null,
        seoDescription: seoDescription || null,
        moduleBeat: moduleBeat || null,
        moduleMeta:
          companyOrOrg || highlightLabel
            ? { companyOrOrg: companyOrOrg || null, highlightLabel: highlightLabel || null }
            : null,
        tags,
        sources: cleanSources,
      };

      const targetUrl = articleId
        ? `/api/admin/cms/articles/${encodeURIComponent(articleId)}`
        : '/api/admin/cms/articles';

      const res = await apiRequest<{ article: CmsArticleRecord }>(targetUrl, {
        method: articleId ? 'PATCH' : 'POST',
        body: payload,
      });

      const saved = res.article;
      setArticleId(saved.id);
      setStatus(saved.status);
      setSlug(saved.slug);
      setSlugLocked(true);

      if (options.navigateToPreview) {
        router.push(`/admin/articles/${saved.id}/preview`);
        return;
      }

      if (!articleId) {
        setFeedback({
          type: 'success',
          text: `Created "${saved.title}" (${ARTICLE_STATUS_LABELS[saved.status]}).`,
        });
        router.replace(`/admin/articles/${saved.id}`);
        router.refresh();
      } else {
        setFeedback({
          type: 'success',
          text: `Saved "${saved.title}" with status ${ARTICLE_STATUS_LABELS[saved.status]}.`,
        });
        router.refresh();
      }
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to save article.',
      });
    } finally {
      setSavingStatus(null);
    }
  };

  const requestConfirmMutation = (nextStatus: PublishStatus) => {
    const label = ARTICLE_STATUS_LABELS[nextStatus];
    setConfirmState({
      open: true,
      title: `${label} this article?`,
      description:
        nextStatus === 'published'
          ? `Publishing "${title || 'Untitled'}" makes it immediately visible on REDIC PULSE public pages.`
          : nextStatus === 'scheduled'
            ? `Scheduling "${title || 'Untitled'}" keeps it private until ${scheduledLocal || 'its scheduled time'}.`
            : `Archiving "${title || 'Untitled'}" removes it from public feeds and marks it archived.`,
      confirmLabel: nextStatus === 'archived' ? 'Archive Article' : `Confirm ${label}`,
      destructive: nextStatus === 'archived',
      onConfirm: async () => {
        await persistArticle(nextStatus);
      },
    });
  };

  const requestDelete = () => {
    if (!articleId) return;
    setConfirmState({
      open: true,
      title: 'Delete article permanently?',
      description: `Delete "${title}" from PostgreSQL along with its tags and source citations. This cannot be undone.`,
      confirmLabel: 'Delete Permanently',
      destructive: true,
      onConfirm: async () => {
        await apiRequest(`/api/admin/cms/articles/${encodeURIComponent(articleId)}`, {
          method: 'DELETE',
        });
        router.push('/admin/news');
        router.refresh();
      },
    });
  };

  const executeConfirm = async () => {
    if (!confirmState) return;
    setConfirmLoading(true);
    try {
      await confirmState.onConfirm();
    } finally {
      setConfirmLoading(false);
      setConfirmState(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--rp-border-strong)] pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">CMS STUDIO</Badge>
            <Badge variant={STATUS_BADGE[status]}>{ARTICLE_STATUS_LABELS[status]}</Badge>
            {mode === 'edit' && articleId ? (
              <span className="font-mono text-xs text-[var(--rp-text-muted)]">ID: {articleId.slice(0, 8)}</span>
            ) : null}
          </div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-3xl">
            {mode === 'create' ? 'Create Editorial Article' : title || 'Edit Article'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button href="/admin/news" variant="ghost" size="sm">
            ← Back to Newsroom
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={savingStatus === status}
            onClick={() => void persistArticle(status, { navigateToPreview: true })}
          >
            Save &amp; Preview Article ↗
          </Button>
          {status === 'published' && slug ? (
            <Button href={`/news/${slug}`} variant="secondary" size="sm">
              View Public Page ↗
            </Button>
          ) : null}
        </div>
      </div>

      {feedback ? (
        <div
          role="status"
          className={
            feedback.type === 'success'
              ? 'rounded-md border border-[var(--rp-positive)]/35 bg-[var(--rp-positive-soft)] px-4 py-2.5 font-mono text-xs text-[var(--rp-positive)]'
              : 'rounded-md border border-[var(--rp-negative)]/35 bg-[var(--rp-negative-soft)] px-4 py-2.5 font-mono text-xs text-[var(--rp-negative)]'
          }
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_360px] xl:items-start">
        {/* Main Editorial Composer Column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
                Headline, Slug &amp; Summary
              </span>
            </CardHeader>
            <CardBody className="space-y-4">
              <FormField id="cms-title" label="Article Headline" required>
                <Input
                  id="cms-title"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="SEBI Tightens Derivative Margin Norms for Institutional Trading Desks"
                  required
                />
              </FormField>

              <FormField
                id="cms-slug"
                label="URL Slug (/news/[slug])"
                hint={slugLocked ? 'Locked custom slug' : 'Auto-synced from headline'}
                required
              >
                <div className="flex gap-2">
                  <Input
                    id="cms-slug"
                    value={slug}
                    onChange={(e) => {
                      setSlugLocked(true);
                      setSlug(slugifyText(e.target.value));
                    }}
                    placeholder="sebi-tightens-derivative-margin-norms"
                    required
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSlugLocked(false);
                      setSlug(slugifyText(title));
                    }}
                  >
                    Regenerate
                  </Button>
                </div>
              </FormField>

              <FormField id="cms-subtitle" label="Deck / Subtitle">
                <Input
                  id="cms-subtitle"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Optional concise deck displayed beneath the headline on the article page..."
                />
              </FormField>

              <FormField
                id="cms-summary"
                label="Article Description / Executive Summary"
                hint="Shown in news cards, vertical feeds, and homepage headlines (min 10 characters)"
                required
              >
                <Textarea
                  id="cms-summary"
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Concise, authoritative two-sentence summary of the development and its impact..."
                  required
                />
              </FormField>
            </CardBody>
          </Card>

          <div className="space-y-2">
            <label className="font-mono text-xs font-medium tracking-wider text-[var(--rp-text-primary)] uppercase">
              Full Article Body (Rich Text Editor)
            </label>
            <RichTextEditor
              value={contentMarkdown}
              onChange={setContentMarkdown}
              mediaLibrary={mediaLibrary}
              onMediaUploaded={(media) => setMediaLibrary((prev) => [media, ...prev])}
            />
          </div>

          {/* Primary Sources & References */}
          <Card>
            <CardHeader className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
                Original Source URLs &amp; Primary Citations
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setSources((prev) => [
                    ...prev,
                    {
                      sourceName: '',
                      sourceUrl: '',
                      sourceType: 'official_filing',
                      publishedLabel: '',
                      isPrimary: false,
                    },
                  ])
                }
              >
                + Add Source
              </Button>
            </CardHeader>
            <CardBody className="space-y-4">
              {sources.map((src, idx) => (
                <div
                  key={idx}
                  className="space-y-3 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-3"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      value={src.sourceName}
                      onChange={(e) =>
                        setSources((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, sourceName: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Source Name (e.g., RBI Press Release / SEBI Filing)"
                    />
                    <Input
                      value={src.sourceUrl}
                      onChange={(e) =>
                        setSources((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, sourceUrl: e.target.value } : item
                          )
                        )
                      }
                      placeholder="https://..."
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-center">
                    <Select
                      value={src.sourceType}
                      onChange={(e) =>
                        setSources((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, sourceType: e.target.value } : item
                          )
                        )
                      }
                    >
                      <option value="official_filing">Official Filing</option>
                      <option value="regulatory_circular">Regulatory Circular</option>
                      <option value="company_release">Company Release</option>
                      <option value="research_paper">Research Paper</option>
                      <option value="news_wire">Primary Wire</option>
                    </Select>
                    <Input
                      value={src.publishedLabel}
                      onChange={(e) =>
                        setSources((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, publishedLabel: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Ref / Date label (e.g., Circular #2026-42)"
                    />
                    <label className="flex items-center gap-1.5 font-mono text-xs text-[var(--rp-text-secondary)]">
                      <input
                        type="checkbox"
                        checked={src.isPrimary}
                        onChange={(e) =>
                          setSources((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, isPrimary: e.target.checked } : item
                            )
                          )
                        }
                      />
                      Primary
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setSources((prev) =>
                          prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                        )
                      }
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          {/* SEO Settings */}
          <Card>
            <CardHeader>
              <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
                Search Engine Optimization (Optional Overrides)
              </span>
            </CardHeader>
            <CardBody className="space-y-4">
              <FormField id="cms-seo-title" label="SEO Title">
                <Input
                  id="cms-seo-title"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder="Defaults to Article Headline if blank"
                />
              </FormField>
              <FormField id="cms-seo-desc" label="SEO Meta Description">
                <Textarea
                  id="cms-seo-desc"
                  rows={2}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder="Defaults to Article Summary if blank"
                />
              </FormField>
            </CardBody>
          </Card>
        </div>

        {/* Right Workflow & Metadata Sidebar */}
        <div className="space-y-6">
          {/* Publishing Lifecycle Panel */}
          <Card>
            <CardHeader>
              <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
                Publishing Workflow
              </span>
            </CardHeader>
            <CardBody className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-[var(--rp-text-muted)]">Current Status</span>
                <Badge variant={STATUS_BADGE[status]}>{ARTICLE_STATUS_LABELS[status]}</Badge>
              </div>

              <div className="grid gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  loading={savingStatus === 'draft'}
                  onClick={() => void persistArticle('draft')}
                >
                  Save Draft
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  loading={savingStatus === 'in_review'}
                  onClick={() => void persistArticle('in_review')}
                >
                  Submit for Review
                </Button>
              </div>

              <div className="space-y-2 border-t border-[var(--rp-border-subtle)] pt-3">
                <FormField id="cms-schedule-at" label="Schedule Publication Time">
                  <Input
                    id="cms-schedule-at"
                    type="datetime-local"
                    value={scheduledLocal}
                    onChange={(e) => setScheduledLocal(e.target.value)}
                  />
                </FormField>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!canPublish}
                  loading={savingStatus === 'scheduled'}
                  onClick={() => requestConfirmMutation('scheduled')}
                  className="w-full"
                >
                  Schedule Article
                </Button>
              </div>

              <div className="grid gap-2 border-t border-[var(--rp-border-subtle)] pt-3">
                <Button
                  type="button"
                  variant="primary"
                  disabled={!canPublish}
                  loading={savingStatus === 'published'}
                  onClick={() => requestConfirmMutation('published')}
                >
                  Publish Now
                </Button>
                {status !== 'archived' ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={!canPublish}
                    loading={savingStatus === 'archived'}
                    onClick={() => requestConfirmMutation('archived')}
                  >
                    Archive Article
                  </Button>
                ) : null}
                {!canPublish ? (
                  <p className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                    Analysts can save drafts and submit for review. Editor or Admin role required to schedule, publish, or archive.
                  </p>
                ) : null}
              </div>

              <div className="space-y-2 border-t border-[var(--rp-border-subtle)] pt-3">
                <label className="flex items-center gap-2 text-xs text-[var(--rp-text-secondary)]">
                  <input
                    type="checkbox"
                    checked={isBreaking}
                    onChange={(e) => setIsBreaking(e.target.checked)}
                  />
                  Pin to Homepage Breaking News Ticker
                </label>
                <label className="flex items-center gap-2 text-xs text-[var(--rp-text-secondary)]">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  Feature in Featured Stories Section
                </label>
              </div>

              {articleId && canPublish ? (
                <div className="border-t border-[var(--rp-border-subtle)] pt-3">
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={requestDelete}
                    className="w-full"
                  >
                    Delete Article Permanently
                  </Button>
                </div>
              ) : null}
            </CardBody>
          </Card>

          {/* Category & Author Card */}
          <Card>
            <CardHeader>
              <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
                Vertical Category &amp; Author
              </span>
            </CardHeader>
            <CardBody className="space-y-4">
              <FormField id="cms-category" label="Intelligence Vertical" required>
                <Select
                  id="cms-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                >
                  {taxonomy.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.code} · {cat.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              {availableBeats.length > 0 ? (
                <div className="space-y-3 rounded-md border border-[var(--rp-accent)]/30 bg-[var(--rp-accent-soft)]/40 p-3">
                  <FormField
                    id="cms-module-beat"
                    label={
                      selectedCategorySlug === 'business-startups'
                        ? 'Business & Startups Beat'
                        : 'Technology Domain Beat'
                    }
                  >
                    <Select
                      id="cms-module-beat"
                      value={moduleBeat}
                      onChange={(e) => setModuleBeat(e.target.value)}
                    >
                      <option value="">General Vertical Coverage</option>
                      {availableBeats.map((b) => (
                        <option key={b.slug} value={b.slug}>
                          {b.label}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <Input
                    value={companyOrOrg}
                    onChange={(e) => setCompanyOrOrg(e.target.value)}
                    placeholder={
                      selectedCategorySlug === 'business-startups'
                        ? 'Company / Startup Name (e.g., Sarvam AI)'
                        : 'Lab / Platform / Ecosystem (e.g., IndiaAI / RISC-V)'
                    }
                  />
                  <Input
                    value={highlightLabel}
                    onChange={(e) => setHighlightLabel(e.target.value)}
                    placeholder={
                      selectedCategorySlug === 'business-startups'
                        ? 'Deal / Milestone (e.g., $42M Series B)'
                        : 'Tech Highlight (e.g., Zero-Trust / Edge Silicon)'
                    }
                  />
                </div>
              ) : null}

              <FormField id="cms-author" label="Assigned Author">
                <div className="space-y-2">
                  <Select
                    id="cms-author"
                    value={authorId}
                    onChange={(e) => setAuthorId(e.target.value)}
                  >
                    <option value="">REDIC PULSE Desk (Default)</option>
                    {authors.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.displayName} — {a.roleTitle}
                      </option>
                    ))}
                  </Select>
                  <button
                    type="button"
                    onClick={() => setAuthorModalOpen((prev) => !prev)}
                    className="cursor-pointer font-mono text-xs text-[var(--rp-accent-ink)] hover:underline"
                  >
                    {authorModalOpen ? 'Close New Author Form' : '+ Add New Author Profile'}
                  </button>
                </div>
              </FormField>

              {authorModalOpen ? (
                <div className="space-y-2.5 rounded-md border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-3">
                  <Input
                    value={newAuthorName}
                    onChange={(e) => setNewAuthorName(e.target.value)}
                    placeholder="Author Display Name"
                  />
                  <Input
                    value={newAuthorRole}
                    onChange={(e) => setNewAuthorRole(e.target.value)}
                    placeholder="Title (e.g., Markets Bureau Chief)"
                  />
                  <Textarea
                    rows={2}
                    value={newAuthorBio}
                    onChange={(e) => setNewAuthorBio(e.target.value)}
                    placeholder="Short reporter biography..."
                  />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    loading={creatingAuthor}
                    onClick={() => void handleCreateAuthor()}
                  >
                    Save Author Profile
                  </Button>
                </div>
              ) : null}
            </CardBody>
          </Card>

          {/* Featured Cover Image Uploader */}
          <Card>
            <CardHeader>
              <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
                Featured Image
              </span>
            </CardHeader>
            <CardBody className="space-y-3">
              {coverImageUrl ? (
                <div className="space-y-2">
                  <div className="overflow-hidden rounded-md border border-[var(--rp-border-subtle)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={coverImageUrl}
                      alt={coverAlt || 'Featured image preview'}
                      className="aspect-video w-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--rp-text-muted)]">
                    <span className="truncate">{coverAlt || 'Cover image attached'}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setCoverMediaId('');
                        setCoverImageUrl('');
                      }}
                      className="cursor-pointer text-[var(--rp-negative)] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : null}

              <Input
                value={coverAlt}
                onChange={(e) => setCoverAlt(e.target.value)}
                placeholder="Featured image alt text..."
              />
              <Input
                value={coverCaption}
                onChange={(e) => setCoverCaption(e.target.value)}
                placeholder="Featured image caption / credit..."
              />

              <label className="flex cursor-pointer items-center justify-center rounded-md border border-dashed border-[var(--rp-border-strong)] bg-[var(--rp-bg-canvas)] px-3 py-3 text-center font-mono text-xs text-[var(--rp-text-primary)] hover:border-[var(--rp-accent)]">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(e) => void handleCoverUpload(e)}
                />
                {uploadingCover ? 'Uploading Featured Image…' : 'Upload Cover Image (PNG/JPG/WebP)'}
              </label>

              {mediaLibrary.length > 0 ? (
                <Select
                  aria-label="Choose existing featured image"
                  value={coverMediaId}
                  onChange={(e) => {
                    const selected = mediaLibrary.find((m) => m.id === e.target.value);
                    setCoverMediaId(e.target.value);
                    if (selected) {
                      setCoverImageUrl(selected.publicUrl);
                      setCoverAlt(selected.altText);
                      setCoverCaption(selected.caption ?? '');
                    } else {
                      setCoverImageUrl('');
                    }
                  }}
                >
                  <option value="">Or choose from Media Library…</option>
                  {mediaLibrary.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.altText || m.storagePath}
                    </option>
                  ))}
                </Select>
              ) : null}
            </CardBody>
          </Card>

          {/* Tags Card */}
          <Card>
            <CardHeader>
              <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
                Article Tags
              </span>
            </CardHeader>
            <CardBody className="space-y-3">
              <div className="flex gap-2">
                <Input
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addTag(tagDraft);
                    }
                  }}
                  placeholder="Add tag & press Enter..."
                />
                <Button type="button" variant="secondary" size="sm" onClick={() => addTag(tagDraft)}>
                  Add
                </Button>
              </div>

              {tags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-2 py-0.5 font-mono text-xs text-[var(--rp-text-primary)]"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => setTags((prev) => prev.filter((item) => item !== tag))}
                        aria-label={`Remove tag ${tag}`}
                        className="cursor-pointer text-[var(--rp-text-muted)] hover:text-[var(--rp-negative)]"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}

              {taxonomy.tags.length > 0 ? (
                <div className="space-y-1.5 border-t border-[var(--rp-border-subtle)] pt-2">
                  <p className="font-mono text-[10px] text-[var(--rp-text-muted)] uppercase">
                    Quick-add existing tags
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {taxonomy.tags.slice(0, 12).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => addTag(t.name)}
                        className="cursor-pointer rounded border border-[var(--rp-border-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)] hover:text-[var(--rp-accent-ink)]"
                      >
                        + {t.name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardBody>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmState?.open)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        loading={confirmLoading}
        onConfirm={() => void executeConfirm()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
