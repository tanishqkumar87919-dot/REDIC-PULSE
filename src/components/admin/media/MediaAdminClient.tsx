'use client';

import { useMemo, useState } from 'react';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { apiRequest } from '@/lib/api/client';
import { canPublishContent, type PlatformRoleSlug } from '@/lib/auth/rbac';
import { formatShortDate } from '@/lib/utils/date';

export interface AdminMediaItem {
  id: string;
  bucketId: 'public-media' | 'research-reports' | 'user-avatars';
  storagePath: string;
  publicUrl: string;
  mimeType: string;
  byteSize: number;
  altText: string;
  caption: string;
  isPublic: boolean;
  createdAt: string;
}

export function MediaAdminClient({
  initialMedia,
  actorRole,
}: {
  initialMedia: AdminMediaItem[];
  actorRole: PlatformRoleSlug;
}) {
  const canDelete = canPublishContent(actorRole);
  const [items, setItems] = useState<AdminMediaItem[]>(initialMedia);
  const [bucketFilter, setBucketFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAlt, setEditAlt] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [confirmDelete, setConfirmDelete] = useState<AdminMediaItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const reloadMedia = async () => {
    const res = await apiRequest<{ media: AdminMediaItem[] }>(
      '/api/admin/cms/media?bucket=all'
    );
    setItems(res.media);
  };

  const handleUploadImage = async (file: File | null) => {
    if (!file) return;
    setUploadingImage(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('altText', file.name.replace(/\.[^.]+$/, ''));
      const res = await fetch('/api/admin/cms/media', { method: 'POST', body: fd });
      const parsed = (await res.json()) as {
        ok: boolean;
        error?: { message: string };
      };
      if (!res.ok || !parsed.ok) {
        throw new Error(parsed.error?.message ?? 'Image upload failed.');
      }
      await reloadMedia();
      setFeedback({ type: 'success', text: `Uploaded image "${file.name}" to public-media.` });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Image upload failed.',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUploadPdf = async (file: File | null) => {
    if (!file) return;
    setUploadingPdf(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', file.name.replace(/\.pdf$/i, ''));
      const res = await fetch('/api/admin/research/upload-pdf', { method: 'POST', body: fd });
      const parsed = (await res.json()) as {
        ok: boolean;
        error?: { message: string };
      };
      if (!res.ok || !parsed.ok) {
        throw new Error(parsed.error?.message ?? 'PDF upload failed.');
      }
      await reloadMedia();
      setFeedback({ type: 'success', text: `Uploaded PDF "${file.name}" to research-reports.` });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'PDF upload failed.',
      });
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleSaveMeta = async (id: string) => {
    setSavingEdit(true);
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/cms/media/${id}`, {
        method: 'PATCH',
        body: { altText: editAlt, caption: editCaption },
      });
      await reloadMedia();
      setEditingId(null);
      setFeedback({ type: 'success', text: 'Updated media alt text and caption.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to update metadata.',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/cms/media/${confirmDelete.id}`, { method: 'DELETE' });
      await reloadMedia();
      setFeedback({
        type: 'success',
        text: `Deleted "${confirmDelete.storagePath}" from Storage and Media Library.`,
      });
      setConfirmDelete(null);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to delete media asset.',
      });
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const visibleItems = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((item) => {
      if (bucketFilter !== 'all' && item.bucketId !== bucketFilter) return false;
      if (!needle) return true;
      return `${item.storagePath} ${item.altText} ${item.mimeType}`.toLowerCase().includes(needle);
    });
  }, [items, bucketFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--rp-border-strong)] pb-5">
        <div>
          <Badge variant="neutral">11 · MEDIA LIBRARY</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-[-0.02em] text-[var(--rp-text-primary)] sm:text-3xl">
            Media &amp; Research Asset Manager
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--rp-text-secondary)]">
            Upload images (`public-media`) and research PDFs (`research-reports`), edit alt text and
            captions, inspect bucket privacy, and safely remove unlinked assets.
          </p>
        </div>

        <Button type="button" variant="secondary" size="sm" onClick={() => void reloadMedia()}>
          Refresh Library
        </Button>
      </div>

      {feedback ? (
        <div
          role="status"
          className={`rounded-[2px] border px-4 py-2.5 font-mono text-xs ${
            feedback.type === 'success'
              ? 'border-[var(--rp-positive)]/40 bg-[var(--rp-positive-soft)] text-[var(--rp-positive)]'
              : 'border-[var(--rp-negative)]/40 bg-[var(--rp-negative-soft)] text-[var(--rp-negative)]'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
              Upload Editorial Image (`public-media` · PNG/JPG/WebP)
            </span>
          </CardHeader>
          <CardBody className="flex items-center justify-between gap-3">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploadingImage}
              onChange={(e) => void handleUploadImage(e.target.files?.[0] ?? null)}
              className="text-xs text-[var(--rp-text-secondary)]"
            />
            {uploadingImage ? (
              <Badge variant="electric">Uploading…</Badge>
            ) : (
              <Badge variant="neutral">Max 10 MB</Badge>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <span className="font-mono text-xs text-[var(--rp-text-muted)] uppercase">
              Upload Research PDF (`research-reports` · Private Bucket)
            </span>
          </CardHeader>
          <CardBody className="flex items-center justify-between gap-3">
            <input
              type="file"
              accept="application/pdf"
              disabled={uploadingPdf}
              onChange={(e) => void handleUploadPdf(e.target.files?.[0] ?? null)}
              className="text-xs text-[var(--rp-text-secondary)]"
            />
            {uploadingPdf ? (
              <Badge variant="electric">Uploading…</Badge>
            ) : (
              <Badge variant="neutral">Max 50 MB</Badge>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-3 rounded-lg border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] p-4 sm:grid-cols-[1fr_220px]">
        <Input
          type="search"
          placeholder="Search storage path, alt text, or MIME type…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select value={bucketFilter} onChange={(e) => setBucketFilter(e.target.value)}>
          <option value="all">All Storage Buckets</option>
          <option value="public-media">public-media (Images)</option>
          <option value="research-reports">research-reports (PDFs)</option>
          <option value="user-avatars">user-avatars</option>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleItems.length === 0 ? (
          <Card className="md:col-span-2 lg:col-span-3">
            <CardBody className="py-10 text-center text-sm text-[var(--rp-text-muted)]">
              No uploaded media assets found in `public.media_library` yet.
            </CardBody>
          </Card>
        ) : (
          visibleItems.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <Card key={item.id} className="flex flex-col justify-between">
                <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={item.isPublic ? 'positive' : 'warning'}>
                    {item.bucketId}
                  </Badge>
                  <span className="font-mono text-[11px] text-[var(--rp-text-muted)]">
                    {Math.max(1, Math.round(item.byteSize / 1024))} KB ·{' '}
                    {formatShortDate(item.createdAt)}
                  </span>
                </CardHeader>

                <CardBody className="space-y-3">
                  {item.publicUrl && item.mimeType.startsWith('image/') ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={item.publicUrl}
                      alt={item.altText}
                      className="h-36 w-full rounded border border-[var(--rp-border-subtle)] object-cover"
                    />
                  ) : null}

                  <p className="truncate font-mono text-xs text-[var(--rp-text-secondary)]">
                    {item.storagePath}
                  </p>

                  {isEditing ? (
                    <div className="space-y-2 rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] p-2.5">
                      <FormField id={`alt-${item.id}`} label="Alt Text / Title">
                        <Input
                          id={`alt-${item.id}`}
                          value={editAlt}
                          onChange={(e) => setEditAlt(e.target.value)}
                        />
                      </FormField>
                      <FormField id={`cap-${item.id}`} label="Caption">
                        <Input
                          id={`cap-${item.id}`}
                          value={editCaption}
                          onChange={(e) => setEditCaption(e.target.value)}
                        />
                      </FormField>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          loading={savingEdit}
                          onClick={() => void handleSaveMeta(item.id)}
                        >
                          Save
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-medium text-[var(--rp-text-primary)]">
                        {item.altText || 'Untitled Asset'}
                      </p>
                      {item.caption ? (
                        <p className="text-xs text-[var(--rp-text-muted)]">{item.caption}</p>
                      ) : null}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {!isEditing ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditAlt(item.altText);
                          setEditCaption(item.caption);
                        }}
                      >
                        Edit Meta
                      </Button>
                    ) : null}
                    {canDelete ? (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => setConfirmDelete(item)}
                      >
                        Delete
                      </Button>
                    ) : null}
                  </div>
                </CardBody>
              </Card>
            );
          })
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete media asset permanently?"
        description={
          confirmDelete
            ? `Remove "${confirmDelete.storagePath}" from Storage and Media Library. Fails safely if any article or report still references this asset.`
            : ''
        }
        confirmLabel="Delete Asset"
        destructive
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
