'use client';

import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { ArticleRichContent } from '@/components/cms/ArticleRichContent';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { apiRequest } from '@/lib/api/client';
import {
  countWords,
  createBlockId,
  estimateReadTimeMinutes,
  isSafeLinkUrl,
  isSafeMediaSrc,
  parseMarkdownToBlocks,
  serializeBlocksToMarkdown,
  type RichBlock,
} from '@/lib/cms/rich-text';
import type { CmsMediaOption } from '@/lib/cms/service';
import { cn } from '@/lib/utils/cn';

type EditorMode = 'composer' | 'markdown' | 'preview';

export function RichTextEditor({
  value,
  onChange,
  mediaLibrary = [],
  onMediaUploaded,
}: {
  value: string;
  onChange: (nextMarkdown: string) => void;
  mediaLibrary?: readonly CmsMediaOption[];
  onMediaUploaded?: (media: CmsMediaOption) => void;
}) {
  const [mode, setMode] = useState<EditorMode>('composer');
  const [blocks, setBlocks] = useState<RichBlock[]>(() => {
    const parsed = parseMarkdownToBlocks(value);
    return parsed.length > 0
      ? parsed
      : [{ id: createBlockId('p'), type: 'paragraph', text: '' }];
  });
  const [activeBlockId, setActiveBlockId] = useState<string>(() => blocks[0]?.id ?? '');
  const [uploadingImageBlockId, setUploadingImageBlockId] = useState<string | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);

  // Link inserter popover state
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkText, setLinkText] = useState('');
  const [linkUrl, setLinkUrl] = useState('https://');
  const activeFieldRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);

  const commitBlocks = (nextBlocks: RichBlock[]) => {
    setBlocks(nextBlocks);
    onChange(serializeBlocksToMarkdown(nextBlocks));
  };

  const handleModeSwitch = (nextMode: EditorMode) => {
    if (mode === 'markdown' && nextMode !== 'markdown') {
      const parsed = parseMarkdownToBlocks(value);
      const safeBlocks =
        parsed.length > 0
          ? parsed
          : [{ id: createBlockId('p'), type: 'paragraph', text: '' } satisfies RichBlock];
      setBlocks(safeBlocks);
      setActiveBlockId(safeBlocks[0]?.id ?? '');
    }
    setMode(nextMode);
  };

  const addBlock = (type: RichBlock['type'], headingLevel: 2 | 3 | 4 = 2) => {
    let created: RichBlock;
    if (type === 'heading') {
      created = { id: createBlockId('h'), type: 'heading', level: headingLevel, text: '' };
    } else if (type === 'bullet_list') {
      created = { id: createBlockId('ul'), type: 'bullet_list', items: [''] };
    } else if (type === 'ordered_list') {
      created = { id: createBlockId('ol'), type: 'ordered_list', items: [''] };
    } else if (type === 'blockquote') {
      created = { id: createBlockId('q'), type: 'blockquote', text: '', attribution: '' };
    } else if (type === 'image') {
      created = { id: createBlockId('img'), type: 'image', url: '', alt: '', caption: '' };
    } else {
      created = { id: createBlockId('p'), type: 'paragraph', text: '' };
    }

    const activeIdx = blocks.findIndex((b) => b.id === activeBlockId);
    const insertAt = activeIdx >= 0 ? activeIdx + 1 : blocks.length;
    const next = [...blocks.slice(0, insertAt), created, ...blocks.slice(insertAt)];
    commitBlocks(next);
    setActiveBlockId(created.id);
    if (mode !== 'composer') setMode('composer');
  };

  const updateBlock = (id: string, updater: (prev: RichBlock) => RichBlock) => {
    commitBlocks(blocks.map((b) => (b.id === id ? updater(b) : b)));
  };

  const removeBlock = (id: string) => {
    const next = blocks.filter((b) => b.id !== id);
    if (next.length === 0) {
      const blank: RichBlock = { id: createBlockId('p'), type: 'paragraph', text: '' };
      commitBlocks([blank]);
      setActiveBlockId(blank.id);
      return;
    }
    commitBlocks(next);
    if (activeBlockId === id) {
      setActiveBlockId(next[0]!.id);
    }
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const current = next[index]!;
    next[index] = next[target]!;
    next[target] = current;
    commitBlocks(next);
  };

  const wrapSelectionInline = (before: string, after: string, fallback: string) => {
    const el = activeFieldRef.current;
    const targetBlock = blocks.find((b) => b.id === activeBlockId);
    if (!targetBlock) return;

    if (
      el &&
      (targetBlock.type === 'paragraph' ||
        targetBlock.type === 'heading' ||
        targetBlock.type === 'blockquote')
    ) {
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      const selected = el.value.slice(start, end) || fallback;
      const nextText = `${el.value.slice(0, start)}${before}${selected}${after}${el.value.slice(end)}`;
      updateBlock(targetBlock.id, (prev) => ({ ...prev, text: nextText }) as RichBlock);
      return;
    }

    if (targetBlock.type === 'paragraph' || targetBlock.type === 'heading') {
      updateBlock(
        targetBlock.id,
        (prev) => ({ ...prev, text: `${targetBlock.text}${before}${fallback}${after}` }) as RichBlock
      );
    }
  };

  const handleInsertLink = () => {
    setEditorError(null);
    const label = linkText.trim() || 'Reference link';
    const url = linkUrl.trim();
    if (!isSafeLinkUrl(url)) {
      setEditorError('Links must start with https://, http://, or /.');
      return;
    }
    const markdownLink = `[${label}](${url})`;
    const targetBlock = blocks.find((b) => b.id === activeBlockId) ?? blocks[0];
    if (!targetBlock) return;

    if (
      targetBlock.type === 'paragraph' ||
      targetBlock.type === 'heading' ||
      targetBlock.type === 'blockquote'
    ) {
      const el = activeFieldRef.current;
      if (el && el.value === targetBlock.text) {
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? el.value.length;
        const updated = `${el.value.slice(0, start)}${markdownLink}${el.value.slice(end)}`;
        updateBlock(targetBlock.id, (prev) => ({ ...prev, text: updated }) as RichBlock);
      } else {
        const sep = targetBlock.text.trim() ? ' ' : '';
        updateBlock(
          targetBlock.id,
          (prev) => ({ ...prev, text: `${targetBlock.text}${sep}${markdownLink}` }) as RichBlock
        );
      }
    } else if (targetBlock.type === 'bullet_list' || targetBlock.type === 'ordered_list') {
      const items = [...targetBlock.items];
      const lastIdx = Math.max(0, items.length - 1);
      const current = items[lastIdx] ?? '';
      items[lastIdx] = current ? `${current} ${markdownLink}` : markdownLink;
      updateBlock(targetBlock.id, (prev) => ({ ...prev, items }) as RichBlock);
    } else {
      const created: RichBlock = { id: createBlockId('p'), type: 'paragraph', text: markdownLink };
      commitBlocks([...blocks, created]);
      setActiveBlockId(created.id);
    }

    setLinkText('');
    setLinkUrl('https://');
    setLinkDialogOpen(false);
  };

  const handleUploadInlineImage = async (blockId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setEditorError(null);
    setUploadingImageBlockId(blockId);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const existingBlock = blocks.find((b) => b.id === blockId);
      if (existingBlock?.type === 'image') {
        formData.append('altText', existingBlock.alt || file.name);
        if (existingBlock.caption) formData.append('caption', existingBlock.caption);
      }

      const res = await apiRequest<{ media: CmsMediaOption }>('/api/admin/cms/media', {
        method: 'POST',
        body: formData,
      });

      onMediaUploaded?.(res.media);
      updateBlock(blockId, (prev) => {
        if (prev.type !== 'image') return prev;
        return {
          ...prev,
          url: res.media.publicUrl,
          alt: prev.alt || res.media.altText || file.name,
          caption: prev.caption || res.media.caption || '',
        };
      });
    } catch (error) {
      setEditorError(
        error instanceof Error ? error.message : 'Unable to upload inline image.'
      );
    } finally {
      setUploadingImageBlockId(null);
    }
  };

  const wordCount = useMemo(() => countWords(value), [value]);
  const readMinutes = useMemo(() => estimateReadTimeMinutes(value), [value]);

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)]">
      {/* Sticky Editorial Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => addBlock('heading', 2)}
            className="cursor-pointer rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--rp-text-primary)] hover:border-[var(--rp-accent)]"
            title="Add H2 Heading"
          >
            + H2
          </button>
          <button
            type="button"
            onClick={() => addBlock('heading', 3)}
            className="cursor-pointer rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--rp-text-primary)] hover:border-[var(--rp-accent)]"
            title="Add H3 Subheading"
          >
            + H3
          </button>
          <button
            type="button"
            onClick={() => addBlock('paragraph')}
            className="cursor-pointer rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)] hover:text-[var(--rp-text-primary)]"
          >
            + Paragraph
          </button>
          <button
            type="button"
            onClick={() => addBlock('bullet_list')}
            className="cursor-pointer rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)] hover:text-[var(--rp-text-primary)]"
          >
            • Bullet List
          </button>
          <button
            type="button"
            onClick={() => addBlock('ordered_list')}
            className="cursor-pointer rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)] hover:text-[var(--rp-text-primary)]"
          >
            1. Numbered List
          </button>
          <button
            type="button"
            onClick={() => addBlock('blockquote')}
            className="cursor-pointer rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)] hover:text-[var(--rp-text-primary)]"
          >
            &ldquo; Quote
          </button>
          <button
            type="button"
            onClick={() => addBlock('image')}
            className="cursor-pointer rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--rp-accent-ink)] hover:border-[var(--rp-accent)]"
          >
            + Image &amp; Caption
          </button>

          <span className="mx-1 h-4 w-px bg-[var(--rp-border-subtle)]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => wrapSelectionInline('**', '**', 'bold text')}
            className="cursor-pointer rounded border border-[var(--rp-border-subtle)] px-2 py-1 font-mono text-xs font-bold text-[var(--rp-text-primary)] hover:border-[var(--rp-accent)]"
            title="Bold selected text"
          >
            B
          </button>
          <button
            type="button"
            onClick={() => wrapSelectionInline('*', '*', 'italic text')}
            className="cursor-pointer rounded border border-[var(--rp-border-subtle)] px-2 py-1 font-mono text-xs italic text-[var(--rp-text-primary)] hover:border-[var(--rp-accent)]"
            title="Italic selected text"
          >
            I
          </button>
          <button
            type="button"
            onClick={() => setLinkDialogOpen((prev) => !prev)}
            className={cn(
              'cursor-pointer rounded border px-2.5 py-1 font-mono text-xs transition-colors',
              linkDialogOpen
                ? 'border-[var(--rp-accent)] bg-[var(--rp-accent-soft)] text-[var(--rp-accent-ink)]'
                : 'border-[var(--rp-border-subtle)] text-[var(--rp-text-secondary)] hover:border-[var(--rp-accent)]'
            )}
          >
            Insert Link
          </button>
        </div>

        <div className="flex items-center gap-1 rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] p-0.5 font-mono text-[11px]">
          {(
            [
              { id: 'composer', label: 'Rich Editor' },
              { id: 'markdown', label: 'Markdown' },
              { id: 'preview', label: 'Live Preview' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleModeSwitch(tab.id)}
              className={cn(
                'cursor-pointer rounded px-2.5 py-1 transition-colors',
                mode === tab.id
                  ? 'bg-[var(--rp-accent-soft)] text-[var(--rp-accent-ink)]'
                  : 'text-[var(--rp-text-muted)] hover:text-[var(--rp-text-primary)]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inline Link Insertion Panel */}
      {linkDialogOpen ? (
        <div className="grid gap-3 border-b border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)]/70 p-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
          <div>
            <label className="mb-1 block font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
              Link Text
            </label>
            <Input
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              placeholder="RBI Monetary Policy Report"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
              Target URL
            </label>
            <Input
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://rbi.org.in/..."
            />
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="primary" size="sm" onClick={handleInsertLink}>
              Insert
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setLinkDialogOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {editorError ? (
        <div
          role="alert"
          className="border-b border-[var(--rp-negative)]/30 bg-[var(--rp-negative-soft)] px-4 py-2 font-mono text-xs text-[var(--rp-negative)]"
        >
          {editorError}
        </div>
      ) : null}

      {/* Editor Canvas */}
      {mode === 'composer' ? (
        <div className="space-y-3 p-4">
          {blocks.map((block, index) => {
            const isActive = block.id === activeBlockId;
            return (
              <div
                key={block.id}
                onFocus={() => setActiveBlockId(block.id)}
                onClick={() => setActiveBlockId(block.id)}
                className={cn(
                  'rounded-md border p-3 transition-colors',
                  isActive
                    ? 'border-[var(--rp-accent)] bg-[var(--rp-bg-canvas)]'
                    : 'border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)]/60'
                )}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] tracking-wider text-[var(--rp-accent-ink)] uppercase">
                      {block.type === 'heading'
                        ? `Heading H${block.level}`
                        : block.type === 'bullet_list'
                          ? 'Bullet List'
                          : block.type === 'ordered_list'
                            ? 'Numbered List'
                            : block.type === 'blockquote'
                              ? 'Blockquote'
                              : block.type === 'image'
                                ? 'Image & Caption'
                                : 'Paragraph'}
                    </span>

                    {block.type === 'heading' ? (
                      <Select
                        aria-label="Heading level"
                        value={String(block.level)}
                        onChange={(e) =>
                          updateBlock(block.id, (prev) =>
                            prev.type === 'heading'
                              ? { ...prev, level: Number(e.target.value) as 2 | 3 | 4 }
                              : prev
                          )
                        }
                        className="h-7 w-24 px-2 py-0 text-xs"
                      >
                        <option value="2">H2</option>
                        <option value="3">H3</option>
                        <option value="4">H4</option>
                      </Select>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveBlock(index, -1)}
                      className="cursor-pointer rounded border border-[var(--rp-border-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--rp-text-muted)] hover:text-[var(--rp-text-primary)] disabled:opacity-35"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={index === blocks.length - 1}
                      onClick={() => moveBlock(index, 1)}
                      className="cursor-pointer rounded border border-[var(--rp-border-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--rp-text-muted)] hover:text-[var(--rp-text-primary)] disabled:opacity-35"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBlock(block.id)}
                      className="cursor-pointer rounded border border-[var(--rp-border-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--rp-negative)] hover:border-[var(--rp-negative)]"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {block.type === 'heading' ? (
                  <Input
                    onFocus={(e) => {
                      activeFieldRef.current = e.currentTarget;
                    }}
                    value={block.text}
                    onChange={(e) =>
                      updateBlock(block.id, (prev) =>
                        prev.type === 'heading' ? { ...prev, text: e.target.value } : prev
                      )
                    }
                    placeholder={`Enter H${block.level} section heading...`}
                    className="font-editorial text-lg font-semibold"
                  />
                ) : null}

                {block.type === 'paragraph' ? (
                  <Textarea
                    onFocus={(e) => {
                      activeFieldRef.current = e.currentTarget;
                    }}
                    rows={3}
                    value={block.text}
                    onChange={(e) =>
                      updateBlock(block.id, (prev) =>
                        prev.type === 'paragraph' ? { ...prev, text: e.target.value } : prev
                      )
                    }
                    placeholder="Write editorial analysis paragraph (supports **bold**, *italic*, and [links](https://...))..."
                  />
                ) : null}

                {block.type === 'bullet_list' || block.type === 'ordered_list' ? (
                  <div className="space-y-2">
                    {block.items.map((item, itemIdx) => (
                      <div key={itemIdx} className="flex items-center gap-2">
                        <span className="w-6 shrink-0 text-center font-mono text-xs text-[var(--rp-text-muted)]">
                          {block.type === 'ordered_list' ? `${itemIdx + 1}.` : '•'}
                        </span>
                        <Input
                          value={item}
                          onChange={(e) =>
                            updateBlock(block.id, (prev) => {
                              if (prev.type !== 'bullet_list' && prev.type !== 'ordered_list') {
                                return prev;
                              }
                              const nextItems = [...prev.items];
                              nextItems[itemIdx] = e.target.value;
                              return { ...prev, items: nextItems };
                            })
                          }
                          placeholder={`List item ${itemIdx + 1}...`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(block.id, (prev) => {
                              if (prev.type !== 'bullet_list' && prev.type !== 'ordered_list') {
                                return prev;
                              }
                              const filtered = prev.items.filter((_, i) => i !== itemIdx);
                              return {
                                ...prev,
                                items: filtered.length > 0 ? filtered : [''],
                              };
                            })
                          }
                          className="cursor-pointer rounded border border-[var(--rp-border-subtle)] px-2 py-1 font-mono text-[11px] text-[var(--rp-text-muted)] hover:text-[var(--rp-negative)]"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        updateBlock(block.id, (prev) => {
                          if (prev.type !== 'bullet_list' && prev.type !== 'ordered_list') {
                            return prev;
                          }
                          return { ...prev, items: [...prev.items, ''] };
                        })
                      }
                    >
                      + Add List Item
                    </Button>
                  </div>
                ) : null}

                {block.type === 'blockquote' ? (
                  <div className="space-y-2.5 border-l-4 border-[var(--rp-accent)] pl-3">
                    <Textarea
                      onFocus={(e) => {
                        activeFieldRef.current = e.currentTarget;
                      }}
                      rows={2}
                      value={block.text}
                      onChange={(e) =>
                        updateBlock(block.id, (prev) =>
                          prev.type === 'blockquote' ? { ...prev, text: e.target.value } : prev
                        )
                      }
                      placeholder="Quote text or direct regulatory statement..."
                      className="font-editorial italic"
                    />
                    <Input
                      value={block.attribution ?? ''}
                      onChange={(e) =>
                        updateBlock(block.id, (prev) =>
                          prev.type === 'blockquote'
                            ? { ...prev, attribution: e.target.value }
                            : prev
                        )
                      }
                      placeholder="Attribution / Source (e.g., RBI Monetary Policy Statement, Feb 2026)"
                    />
                  </div>
                ) : null}

                {block.type === 'image' ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
                          Image URL or Upload
                        </label>
                        <Input
                          value={block.url}
                          onChange={(e) =>
                            updateBlock(block.id, (prev) =>
                              prev.type === 'image' ? { ...prev, url: e.target.value } : prev
                            )
                          }
                          placeholder="https://... or upload below"
                        />
                      </div>
                      <div className="flex flex-col justify-end gap-1.5">
                        <label className="inline-flex cursor-pointer items-center justify-center rounded-md border border-[var(--rp-border-strong)] bg-[var(--rp-bg-surface)] px-3 py-2 font-mono text-xs text-[var(--rp-text-primary)] hover:border-[var(--rp-accent)]">
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            onChange={(e) => void handleUploadInlineImage(block.id, e)}
                          />
                          {uploadingImageBlockId === block.id
                            ? 'Uploading to Storage…'
                            : 'Upload Image File'}
                        </label>
                      </div>
                    </div>

                    {mediaLibrary.length > 0 ? (
                      <div>
                        <label className="mb-1 block font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
                          Or Pick from Media Library
                        </label>
                        <Select
                          value=""
                          onChange={(e) => {
                            const selected = mediaLibrary.find((m) => m.id === e.target.value);
                            if (!selected) return;
                            updateBlock(block.id, (prev) =>
                              prev.type === 'image'
                                ? {
                                    ...prev,
                                    url: selected.publicUrl,
                                    alt: prev.alt || selected.altText,
                                    caption: prev.caption || selected.caption || '',
                                  }
                                : prev
                            );
                          }}
                        >
                          <option value="">Select existing media asset…</option>
                          {mediaLibrary.map((asset) => (
                            <option key={asset.id} value={asset.id}>
                              {asset.altText || asset.storagePath}
                            </option>
                          ))}
                        </Select>
                      </div>
                    ) : null}

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
                          Alt Text (Accessibility)
                        </label>
                        <Input
                          value={block.alt}
                          onChange={(e) =>
                            updateBlock(block.id, (prev) =>
                              prev.type === 'image' ? { ...prev, alt: e.target.value } : prev
                            )
                          }
                          placeholder="Describe the image for screen readers..."
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[11px] text-[var(--rp-text-muted)] uppercase">
                          Figure Caption
                        </label>
                        <Input
                          value={block.caption ?? ''}
                          onChange={(e) =>
                            updateBlock(block.id, (prev) =>
                              prev.type === 'image' ? { ...prev, caption: e.target.value } : prev
                            )
                          }
                          placeholder="Source / editorial caption shown beneath image..."
                        />
                      </div>
                    </div>

                    {block.url && isSafeMediaSrc(block.url) ? (
                      <div className="overflow-hidden rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={block.url}
                          alt={block.alt || 'Inline preview'}
                          className="max-h-60 w-full object-cover"
                        />
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {mode === 'markdown' ? (
        <div className="p-4">
          <Textarea
            rows={18}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Write or paste Markdown (## Heading, ![alt](url &quot;caption&quot;), > Quote, 1. Ordered list, - Bullet list)..."
            className="font-mono text-xs leading-relaxed"
          />
        </div>
      ) : null}

      {mode === 'preview' ? (
        <div className="min-h-[320px] bg-[var(--rp-bg-canvas)] p-6">
          {value.trim() ? (
            <ArticleRichContent markdown={value} />
          ) : (
            <p className="text-sm text-[var(--rp-text-muted)]">
              Add blocks or Markdown content to preview formatted article output.
            </p>
          )}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--rp-border-subtle)] bg-[var(--rp-bg-canvas)] px-4 py-2 font-mono text-[11px] text-[var(--rp-text-muted)]">
        <span>Supports Headings, Paragraphs, Images, Captions, Links, Bullet &amp; Numbered Lists, Blockquotes</span>
        <span className="tabular-nums">
          {wordCount} words · ~{readMinutes} min read
        </span>
      </div>
    </div>
  );
}
