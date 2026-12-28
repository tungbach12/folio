import type { NoteDef } from '../../shared/types';

export type HtmlParserKind = 'oxford' | 'longman';

/**
 * Shared Anki-safe stylesheet embedded in exported note HTML.
 * Reads `--folio-*` custom properties when present so dynamic Anki themes
 * control every color uniformly, with accessible light/dark fallbacks otherwise.
 */
export const DICT_EXPORT_CSS = `<style>
  .def-card, span.tran { margin: 0; padding: 0; line-height: 1.55; }
  span.pos { display: inline-block; text-transform: lowercase; font-size: 0.78em; font-weight: 600; margin-right: 6px; padding: 1px 7px; color: #fff; background: var(--folio-pos-bg, #26537a); border-radius: 4px; vertical-align: 1px; }
  span.cefr { display: inline-block; font-size: 0.74em; font-weight: 700; margin-right: 6px; padding: 1px 6px; color: var(--folio-cefr-fg, #1b5e3c); background: var(--folio-cefr-bg, #e1f3e8); border: 1px solid var(--folio-cefr-bd, #b5dec6); border-radius: 4px; vertical-align: 1px; }
  span.signpost { display: inline-block; font-size: 0.74em; font-weight: 700; text-transform: uppercase; margin-right: 6px; padding: 1px 6px; color: var(--folio-sign-fg, #7a4b0b); background: var(--folio-sign-bg, #faeed7); border: 1px solid var(--folio-sign-bd, #e7cfa0); border-radius: 4px; vertical-align: 1px; }
  span.eng_tran { font-weight: 500; color: var(--folio-text, inherit); }
  span.tgt_tran { color: var(--folio-accent, #1f4f78); font-weight: 500; }
  div.vie_tran { margin-top: 5px; font-size: 0.94em; line-height: 1.5; color: var(--folio-vi, #1f6a43); }
  ul.sents { font-size: 0.9em; list-style: none; margin: 8px 0 0; padding: 8px 11px; background: var(--folio-sent-bg, rgba(34, 75, 112, 0.06)); border-left: 3px solid var(--folio-accent, #3c73a3); border-radius: 0 6px 6px 0; }
  li.sent { margin: 0; padding: 2px 0; }
  li.sent + li.sent { margin-top: 7px; padding-top: 7px; border-top: 1px solid var(--folio-divider, rgba(34, 75, 112, 0.12)); }
  span.eng_sent { display: block; line-height: 1.45; color: var(--folio-text, inherit); }
  span.tgt_sent { display: block; margin-top: 2px; font-size: 0.93em; line-height: 1.45; color: var(--folio-tgt-sent, #2d628a); }
  .nightMode span.pos, .night_mode span.pos { background: var(--folio-pos-bg, #2f5e89); color: #f6f9fc; }
  .nightMode span.cefr, .night_mode span.cefr { background: var(--folio-cefr-bg, rgba(113, 192, 147, 0.2)); color: var(--folio-cefr-fg, #8ee0ae); border-color: var(--folio-cefr-bd, rgba(113, 192, 147, 0.36)); }
  .nightMode span.signpost, .night_mode span.signpost { background: var(--folio-sign-bg, rgba(226, 177, 102, 0.2)); color: var(--folio-sign-fg, #f0ca82); border-color: var(--folio-sign-bd, rgba(226, 177, 102, 0.36)); }
  .nightMode span.tgt_tran, .night_mode span.tgt_tran { color: var(--folio-accent, #9bc5e8); }
  .nightMode div.vie_tran, .night_mode div.vie_tran { color: var(--folio-vi, #87d4a5); }
  .nightMode ul.sents, .night_mode ul.sents { background: var(--folio-sent-bg, rgba(255, 255, 255, 0.045)); border-left-color: var(--folio-accent, #7fa7ce); }
  .nightMode li.sent + li.sent, .night_mode li.sent + li.sent { border-top-color: var(--folio-divider, rgba(255, 255, 255, 0.1)); }
  .nightMode span.tgt_sent, .night_mode span.tgt_sent { color: var(--folio-tgt-sent, #9ec5e6); }
  @media (prefers-color-scheme: dark) {
    span.pos { background: var(--folio-pos-bg, #2f5e89); color: #f6f9fc; }
    span.cefr { background: var(--folio-cefr-bg, rgba(113, 192, 147, 0.2)); color: var(--folio-cefr-fg, #8ee0ae); border-color: var(--folio-cefr-bd, rgba(113, 192, 147, 0.36)); }
    span.signpost { background: var(--folio-sign-bg, rgba(226, 177, 102, 0.2)); color: var(--folio-sign-fg, #f0ca82); border-color: var(--folio-sign-bd, rgba(226, 177, 102, 0.36)); }
    span.tgt_tran { color: var(--folio-accent, #9bc5e8); }
    div.vie_tran { color: var(--folio-vi, #87d4a5); }
    ul.sents { background: var(--folio-sent-bg, rgba(255, 255, 255, 0.045)); border-left-color: var(--folio-accent, #7fa7ce); }
    li.sent + li.sent { border-top-color: var(--folio-divider, rgba(255, 255, 255, 0.1)); }
    span.tgt_sent { color: var(--folio-tgt-sent, #9ec5e6); }
  }
</style>`;

export interface DictContext {
  maxexample: number;
  targetLang: string;
  signal: AbortSignal;
  parseHtml: (parser: HtmlParserKind, html: string, word: string, maxexample: number) => Promise<NoteDef[]>;
}

export interface DictAdapter {
  id: string;
  displayName: (locale: string) => string;
  findTerm: (word: string, ctx: DictContext) => Promise<NoteDef[]>;
}

export function escapeHtml(text: unknown): string {
  return String(text ?? '').replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch] || ch);
}

export async function fetchWithTimeout(
  url: string,
  outerSignal: AbortSignal,
  timeoutMs = 6500,
): Promise<string> {
  const controller = new AbortController();
  const onOuterAbort = () => controller.abort();
  if (outerSignal.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  outerSignal.addEventListener('abort', onOuterAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }
    return await response.text();
  } finally {
    clearTimeout(timer);
    outerSignal.removeEventListener('abort', onOuterAbort);
  }
}
