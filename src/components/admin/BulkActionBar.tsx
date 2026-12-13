'use client';

import { useState } from 'react';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiRequest } from '@/lib/api/client';
import type { BulkActionType, BulkSectionKey } from '@/lib/admin/bulk';

export function BulkActionBar({
  section,
  selectedIds,
  canPublish,
  onClear,
  onCompleted,
}: {
  section: BulkSectionKey;
  selectedIds: string[];
  canPublish: boolean;
  onClear: () => void;
  onCompleted: (feedback: { type: 'success' | 'error'; text: string }) => Promise<void> | void;
}) {
  const [confirmAction, setConfirmAction] = useState<BulkActionType | null>(null);
  const [running, setRunning] = useState(false);

  if (selectedIds.length === 0) return null;

  const isNewsletter = section === 'newsletter';

  const ACTION_META: Record<
    BulkActionType,
    { label: string; description: string; destructive: boolean }
  > = {
    approve_publish: {
      label: isNewsletter ? 'Activate Selected' : 'Approve & Publish',
      description: isNewsletter
        ? `Mark ${selectedIds.length} selected subscriber(s) active.`
        : `Publish ${selectedIds.length} selected record(s) to live public pages & /sitemap.xml. (Unverified module/research records will be skipped safely.)`,
      destructive: false,
    },
    submit_review: {
      label: 'Submit for Review',
      description: `Move ${selectedIds.length} selected record(s) into editorial review queue.`,
      destructive: false,
    },
    draft: {
      label: 'Move to Draft',
      description: `Revert ${selectedIds.length} selected record(s) to private draft status.`,
      destructive: false,
    },
    archive: {
      label: isNewsletter ? 'Unsubscribe Selected' : 'Archive Selected',
      description: isNewsletter
        ? `Mark ${selectedIds.length} subscriber(s) unsubscribed.`
        : `Remove ${selectedIds.length} selected record(s) from public visibility (archived).`,
      destructive: true,
    },
    delete: {
      label: 'Delete Selected',
      description: `Permanently delete ${selectedIds.length} selected record(s) from PostgreSQL. This cannot be undone.`,
      destructive: true,
    },
  };

  const executeBulk = async () => {
    if (!confirmAction) return;
    setRunning(true);
    try {
      const res = await apiRequest<{
        updatedCount: number;
        skippedUnverifiedCount: number;
      }>('/api/admin/bulk', {
        method: 'POST',
        body: { section, action: confirmAction, ids: selectedIds },
      });
      const skipNote =
        res.skippedUnverifiedCount > 0
          ? ` (${res.skippedUnverifiedCount} unverified record(s) skipped)`
          : '';
      onClear();
      await onCompleted({
        type: 'success',
        text: `Bulk "${ACTION_META[confirmAction].label}" updated ${res.updatedCount} record(s)${skipNote}.`,
      });
    } catch (error) {
      await onCompleted({
        type: 'error',
        text: error instanceof Error ? error.message : 'Bulk action failed.',
      });
    } finally {
      setRunning(false);
      setConfirmAction(null);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-[var(--rp-border-strong)] border-l-4 border-l-[var(--rp-accent)] bg-[var(--rp-bg-surface)] px-4 py-3">
        <div className="flex items-center gap-2">
          <Badge variant="electric">{selectedIds.length} SELECTED</Badge>
          <span className="font-mono text-xs text-[var(--rp-text-primary)]">
            Bulk Content Operations
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!isNewsletter ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmAction('submit_review')}
              >
                Submit Review
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmAction('draft')}
              >
                Move Draft
              </Button>
            </>
          ) : null}

          {canPublish ? (
            <>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setConfirmAction('approve_publish')}
              >
                {ACTION_META.approve_publish.label}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmAction('archive')}
              >
                {ACTION_META.archive.label}
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => setConfirmAction('delete')}
              >
                Delete Selected
              </Button>
            </>
          ) : null}

          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            Clear
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction ? `Confirm ${ACTION_META[confirmAction].label}?` : ''}
        description={confirmAction ? ACTION_META[confirmAction].description : ''}
        confirmLabel={confirmAction ? ACTION_META[confirmAction].label : 'Confirm'}
        destructive={confirmAction ? ACTION_META[confirmAction].destructive : false}
        loading={running}
        onConfirm={() => void executeBulk()}
        onCancel={() => setConfirmAction(null)}
      />
    </>
  );
}
