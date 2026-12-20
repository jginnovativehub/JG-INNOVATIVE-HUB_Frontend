import DOMPurify from 'dompurify';

const HTML_ENTITY_MAP: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  '#39': "'",
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
  ndash: '–',
  mdash: '—',
  deg: '°',
  micro: 'µ',
};

/**
 * Strip HTML tags and decode HTML entities into clean plain text.
 */
export function stripHtmlAndEntities(value: string | undefined | null): string {
  if (typeof value !== 'string' || !value) return '';
  return value
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/(li|p|div|h\d)>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&([a-z0-9#]+);/gi, (full, entity: string) => {
      const lower = entity.toLowerCase();
      if (lower in HTML_ENTITY_MAP) return HTML_ENTITY_MAP[lower];
      if (lower.startsWith('#x')) {
        const code = parseInt(lower.slice(2), 16);
        return Number.isFinite(code) && code >= 32 && code < 0x10ffff ? String.fromCodePoint(code) : ' ';
      }
      if (lower.startsWith('#')) {
        const code = parseInt(lower.slice(1), 10);
        return Number.isFinite(code) && code >= 32 && code < 0x10ffff ? String.fromCodePoint(code) : ' ';
      }
      return full;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Escape plain text for safe HTML interpolation.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Format shortDescription (either HTML or plain multiline text) and sanitize it.
 */
export function formatShortDescriptionHtml(raw: string | undefined | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/<\/?[a-z][\s\S]*>/i.test(trimmed)) return sanitizeHtml(trimmed);
  const html = trimmed
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
  return sanitizeHtml(html);
}

/**
 * Sanitize untrusted/DB HTML before passing to dangerouslySetInnerHTML.
 */
export function sanitizeHtml(html: string | undefined | null): string {
  if (typeof html !== 'string' || !html) return '';
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'script', 'iframe', 'object', 'embed', 'form', 'input', 'textarea', 'select', 'button'],
    FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick', 'onmouseover', 'onfocus'],
  });
}
