const HTML_ESCAPE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>]/g, (ch) => HTML_ESCAPE[ch] || ch);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function decodeHtmlEntities(text: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(text, 'text/html');
  return doc.body.textContent ?? '';
}

/**
 * Strip <b>…</b> highlight markup (and decode HTML entities escaped by text.js)
 * so the collapsible plain-text context editor stays clean and human-readable.
 */
export function stripContextHtml(html: string | undefined | null): string {
  if (!html) return '';
  const withoutTags = html.replace(/<\/?b\b[^>]*>/gi, '');
  return decodeHtmlEntities(withoutTags).trim();
}

/**
 * Escape plain text back into safe HTML and re-wrap the matched expression tokens
 * in <b>…</b> when exporting the sentence to Anki.
 */
export function formatContextForAnki(plainText: string, expression: string): string {
  const trimmed = plainText.trim();
  if (!trimmed) return '';
  const escaped = escapeHtml(trimmed);
  const expr = expression.trim();
  if (!expr) return escaped;

  const escapedExpr = escapeHtml(expr);
  const pattern = new RegExp(escapeRegExp(escapedExpr), 'gi');
  return escaped.replace(pattern, (match) => match.replace(/[^\s]+/g, '<b>$&</b>'));
}
