import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  parseInlineTokens,
  parseMarkdownToBlocks,
  type InlineToken,
} from '@/lib/cms/rich-text';

function renderInlineNodes(text: string, keyPrefix: string): ReactNode[] {
  const tokens: InlineToken[] = parseInlineTokens(text);

  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (token.type === 'bold') {
      return (
        <strong key={key} className="font-semibold text-[var(--rp-text-primary)]">
          {token.value}
        </strong>
      );
    }
    if (token.type === 'italic') {
      return (
        <em key={key} className="italic text-[var(--rp-text-primary)]">
          {token.value}
        </em>
      );
    }
    if (token.type === 'code') {
      return (
        <code
          key={key}
          className="rounded border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)] px-1.5 py-0.5 font-mono text-[0.85em] text-[var(--rp-accent-ink)]"
        >
          {token.value}
        </code>
      );
    }
    if (token.type === 'link') {
      if (token.external) {
        return (
          <a
            key={key}
            href={token.href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--rp-accent-ink)] underline decoration-[var(--rp-accent)]/50 underline-offset-4 hover:decoration-[var(--rp-accent)]"
          >
            {token.label}
          </a>
        );
      }
      return (
        <Link
          key={key}
          href={token.href}
          className="font-medium text-[var(--rp-accent-ink)] underline decoration-[var(--rp-accent)]/50 underline-offset-4 hover:decoration-[var(--rp-accent)]"
        >
          {token.label}
        </Link>
      );
    }
    return token.value;
  });
}

export function ArticleRichContent({ markdown }: { markdown: string }) {
  const blocks = parseMarkdownToBlocks(markdown);

  return (
    <div className="space-y-6">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          if (block.level === 2) {
            return (
              <h2
                key={block.id}
                className="border-t border-[var(--rp-border-subtle)] pt-6 font-editorial text-2xl leading-[1.2] font-medium tracking-[-0.015em] text-[var(--rp-text-primary)] sm:text-[1.85rem]"
              >
                {renderInlineNodes(block.text, `h2-${index}`)}
              </h2>
            );
          }
          if (block.level === 3) {
            return (
              <h3
                key={block.id}
                className="pt-4 font-display text-lg font-semibold tracking-[-0.01em] text-[var(--rp-text-primary)] sm:text-xl"
              >
                {renderInlineNodes(block.text, `h3-${index}`)}
              </h3>
            );
          }
          return (
            <h4
              key={block.id}
              className="pt-3 font-display text-base font-semibold text-[var(--rp-text-primary)]"
            >
              {renderInlineNodes(block.text, `h4-${index}`)}
            </h4>
          );
        }

        if (block.type === 'paragraph') {
          return (
            <p
              key={block.id}
              className="text-[16px] leading-[1.78] text-[var(--rp-text-secondary)] sm:text-[17.5px]"
            >
              {renderInlineNodes(block.text, `p-${index}`)}
            </p>
          );
        }

        if (block.type === 'bullet_list') {
          return (
            <ul
              key={block.id}
              className="list-disc space-y-2.5 pl-6 text-[16px] leading-[1.72] text-[var(--rp-text-secondary)] marker:text-[var(--rp-text-muted)]"
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineNodes(item, `ul-${index}-${itemIdx}`)}</li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ordered_list') {
          return (
            <ol
              key={block.id}
              className="list-decimal space-y-2.5 pl-6 text-[16px] leading-[1.72] text-[var(--rp-text-secondary)] marker:font-mono marker:text-sm marker:text-[var(--rp-text-primary)]"
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineNodes(item, `ol-${index}-${itemIdx}`)}</li>
              ))}
            </ol>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={block.id}
              className="my-7 border-l-2 border-[var(--rp-accent)] bg-[var(--rp-bg-surface)] px-6 py-4"
            >
              <p className="font-editorial text-lg leading-relaxed italic text-[var(--rp-text-primary)]">
                &ldquo;{renderInlineNodes(block.text, `bq-${index}`)}&rdquo;
              </p>
              {block.attribution ? (
                <footer className="mt-2 font-mono text-xs text-[var(--rp-text-muted)]">
                  — {block.attribution}
                </footer>
              ) : null}
            </blockquote>
          );
        }

        if (block.type === 'image') {
          return (
            <figure
              key={block.id}
              className="my-8 overflow-hidden border border-[var(--rp-border-subtle)] bg-[var(--rp-bg-surface)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={block.url}
                alt={block.alt || 'Article figure'}
                loading="lazy"
                decoding="async"
                className="max-h-[520px] w-full object-cover"
              />
              {block.caption ? (
                <figcaption className="border-t border-[var(--rp-border-subtle)] px-4 py-2.5 font-mono text-xs text-[var(--rp-text-muted)]">
                  {block.caption}
                </figcaption>
              ) : null}
            </figure>
          );
        }

        return null;
      })}
    </div>
  );
}
