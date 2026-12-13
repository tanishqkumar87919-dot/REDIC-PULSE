export type RichBlock =
  | { id: string; type: 'heading'; level: 2 | 3 | 4; text: string }
  | { id: string; type: 'paragraph'; text: string }
  | { id: string; type: 'bullet_list'; items: string[] }
  | { id: string; type: 'ordered_list'; items: string[] }
  | { id: string; type: 'blockquote'; text: string; attribution?: string }
  | { id: string; type: 'image'; url: string; alt: string; caption?: string };

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; href: string; external: boolean };

let blockSeq = 0;

export function createBlockId(prefix = 'blk'): string {
  blockSeq += 1;
  return `${prefix}-${blockSeq}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Allows only safe http(s) URLs or single-leading-slash relative paths.
 * Rejects `javascript:`, `vbscript:`, `data:`, and protocol-relative `//` URLs.
 */
export function isSafeLinkUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeMediaSrc(rawUrl: string): boolean {
  return isSafeLinkUrl(rawUrl);
}

const IMAGE_LINE_RE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/;

/**
 * Parses REDIC PULSE editorial Markdown into typed structured rich-text blocks.
 * Supports Headings (H2/H3/H4), Paragraphs, Images + Captions, Links,
 * Bullet Lists, Numbered Lists, and Blockquotes.
 */
export function parseMarkdownToBlocks(markdown: string): RichBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: RichBlock[] = [];

  let paragraphLines: string[] = [];
  let bulletItems: string[] = [];
  let orderedItems: string[] = [];
  let quoteLines: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    const joined = paragraphLines.join(' ').trim();
    if (joined) {
      blocks.push({ id: createBlockId('p'), type: 'paragraph', text: joined });
    }
    paragraphLines = [];
  };

  const flushBullets = () => {
    if (bulletItems.length === 0) return;
    blocks.push({ id: createBlockId('ul'), type: 'bullet_list', items: [...bulletItems] });
    bulletItems = [];
  };

  const flushOrdered = () => {
    if (orderedItems.length === 0) return;
    blocks.push({ id: createBlockId('ol'), type: 'ordered_list', items: [...orderedItems] });
    orderedItems = [];
  };

  const flushQuote = () => {
    if (quoteLines.length === 0) return;
    const raw = quoteLines.join('\n').trim();
    if (raw) {
      const quoteParts = raw.split('\n');
      const lastLine = quoteParts[quoteParts.length - 1]?.trim() ?? '';
      if (quoteParts.length > 1 && /^(--|—)\s+/.test(lastLine)) {
        const attribution = lastLine.replace(/^(--|—)\s+/, '').trim();
        const body = quoteParts.slice(0, -1).join(' ').trim();
        blocks.push({
          id: createBlockId('q'),
          type: 'blockquote',
          text: body,
          attribution: attribution || undefined,
        });
      } else {
        blocks.push({
          id: createBlockId('q'),
          type: 'blockquote',
          text: quoteParts.join(' ').trim(),
        });
      }
    }
    quoteLines = [];
  };

  const flushAllExcept = (keep: 'paragraph' | 'bullet' | 'ordered' | 'quote' | 'none') => {
    if (keep !== 'paragraph') flushParagraph();
    if (keep !== 'bullet') flushBullets();
    if (keep !== 'ordered') flushOrdered();
    if (keep !== 'quote') flushQuote();
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushAllExcept('none');
      continue;
    }

    const headingMatch = trimmed.match(/^(#{2,4})\s+(.+)$/);
    if (headingMatch) {
      flushAllExcept('none');
      const hashes = headingMatch[1]!.length;
      const level = (hashes === 2 ? 2 : hashes === 3 ? 3 : 4) as 2 | 3 | 4;
      blocks.push({
        id: createBlockId('h'),
        type: 'heading',
        level,
        text: headingMatch[2]!.trim(),
      });
      continue;
    }

    const imageMatch = trimmed.match(IMAGE_LINE_RE);
    if (imageMatch) {
      flushAllExcept('none');
      const alt = imageMatch[1] ?? '';
      const url = imageMatch[2] ?? '';
      const rawCaption = imageMatch[3] ?? '';
      if (isSafeMediaSrc(url)) {
        blocks.push({
          id: createBlockId('img'),
          type: 'image',
          url,
          alt,
          caption: rawCaption ? rawCaption.replace(/\\"/g, '"') : undefined,
        });
      }
      continue;
    }

    if (trimmed.startsWith('>')) {
      flushAllExcept('quote');
      quoteLines.push(trimmed.replace(/^>\s?/, ''));
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      flushAllExcept('bullet');
      bulletItems.push(trimmed.replace(/^[-*]\s+/, '').trim());
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      flushAllExcept('ordered');
      orderedItems.push(trimmed.replace(/^\d+\.\s+/, '').trim());
      continue;
    }

    flushAllExcept('paragraph');
    paragraphLines.push(trimmed);
  }

  flushAllExcept('none');
  return blocks;
}

/**
 * Serializes typed rich-text blocks back into portable canonical Markdown.
 */
export function serializeBlocksToMarkdown(blocks: readonly RichBlock[]): string {
  const chunks: string[] = [];

  for (const block of blocks) {
    if (block.type === 'heading') {
      const prefix = '#'.repeat(block.level);
      const text = block.text.trim();
      if (text) chunks.push(`${prefix} ${text}`);
    } else if (block.type === 'paragraph') {
      const text = block.text.trim();
      if (text) chunks.push(text);
    } else if (block.type === 'bullet_list') {
      const items = block.items.map((item) => item.trim()).filter(Boolean);
      if (items.length > 0) {
        chunks.push(items.map((item) => `- ${item}`).join('\n'));
      }
    } else if (block.type === 'ordered_list') {
      const items = block.items.map((item) => item.trim()).filter(Boolean);
      if (items.length > 0) {
        chunks.push(items.map((item, idx) => `${idx + 1}. ${item}`).join('\n'));
      }
    } else if (block.type === 'blockquote') {
      const text = block.text.trim();
      if (text) {
        const quoteLines = text.split('\n').map((line) => `> ${line.trim()}`);
        if (block.attribution?.trim()) {
          quoteLines.push(`> — ${block.attribution.trim()}`);
        }
        chunks.push(quoteLines.join('\n'));
      }
    } else if (block.type === 'image') {
      const url = block.url.trim();
      if (url && isSafeMediaSrc(url)) {
        const alt = block.alt.replace(/[\[\]]/g, '').trim();
        const caption = block.caption?.replace(/"/g, "'").trim();
        chunks.push(caption ? `![${alt}](${url} "${caption}")` : `![${alt}](${url})`);
      }
    }
  }

  return chunks.join('\n\n');
}

const INLINE_TOKEN_RE = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;

/**
 * Splits a plain/Markdown inline string into typed safe tokens (links, bold, italic, code).
 */
export function parseInlineTokens(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE_TOKEN_RE)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, idx) });
    }

    const raw = match[0];
    if (raw.startsWith('[')) {
      const linkMatch = raw.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeLinkUrl(linkMatch[2]!)) {
        const href = linkMatch[2]!.trim();
        tokens.push({
          type: 'link',
          label: linkMatch[1]!,
          href,
          external: href.startsWith('http://') || href.startsWith('https://'),
        });
      } else {
        tokens.push({ type: 'text', value: raw });
      }
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push({ type: 'italic', value: raw.slice(1, -1) });
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) });
    } else {
      tokens.push({ type: 'text', value: raw });
    }

    lastIndex = idx + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

export function countWords(markdown: string): number {
  const plain = markdown
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*`_\-]/g, ' ')
    .trim();
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

export function estimateReadTimeMinutes(markdown: string): number {
  const words = countWords(markdown);
  return Math.max(1, Math.min(45, Math.ceil(words / 200)));
}
