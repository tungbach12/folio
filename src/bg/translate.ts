import { DEFAULT_TARGET_LANG, TARGET_LANGUAGES } from '../shared/constants';
import type { NoteDef } from '../shared/types';
import { escapeHtml, fetchWithTimeout } from './dicts/types';

const VALID_TARGET_LANGS = new Set<string>(TARGET_LANGUAGES.map((l) => l.code));

export function normalizeTargetLang(raw: unknown): string {
  const code = typeof raw === 'string' ? raw.trim() : '';
  return VALID_TARGET_LANGS.has(code) ? code : DEFAULT_TARGET_LANG;
}

export type TranslateProvider = 'google' | 'mymemory';

export interface TranslateResult {
  text: string;
  provider: TranslateProvider;
}

interface MyMemoryResponse {
  responseStatus?: number;
  responseData?: {
    translatedText?: string;
  };
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

export function cleanPlainText(rawHtml: string): string {
  return decodeHtmlEntities(rawHtml.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts plain English definition text from `<span class="eng_tran">...</span>`
 * so auto-translation skips POS badges, CEFR pills, and example blocks.
 */
export function extractEngTranText(definitionHtml: string): string {
  const match = /<span\b[^>]*class=["'][^"']*\beng_tran\b[^"']*["'][^>]*>([\s\S]*?)<\/span>(?=\s*<\/span>|\s*<ul\b|\s*$)/i.exec(
    definitionHtml,
  );
  if (!match) return '';
  return cleanPlainText(match[1]);
}

function parseGoogleResponse(raw: string): string {
  const data = JSON.parse(raw) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) return '';
  const parts: string[] = [];
  for (const segment of data[0]) {
    if (Array.isArray(segment) && typeof segment[0] === 'string') {
      parts.push(segment[0]);
    }
  }
  return parts.join('').trim();
}

function parseMyMemoryResponse(raw: string): string {
  const data = JSON.parse(raw) as MyMemoryResponse;
  if (data.responseStatus && data.responseStatus !== 200) return '';
  const text = (data.responseData?.translatedText || '').trim();
  if (!text || /^MYMEMORY WARNING:/i.test(text)) return '';
  return text;
}

function isAbortError(error: unknown): boolean {
  return (error as { name?: string } | null)?.name === 'AbortError';
}

export async function translateEnTo(
  text: string,
  targetLang: string,
  signal: AbortSignal,
  { throwOnError = false } = {},
): Promise<TranslateResult | null> {
  const input = text.trim();
  if (!input) return null;
  const tl = normalizeTargetLang(targetLang);

  let lastError: unknown = null;

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(input)}`;
    const raw = await fetchWithTimeout(url, signal, 5000);
    const translated = parseGoogleResponse(raw);
    if (translated) return { text: translated, provider: 'google' };
  } catch (error) {
    if (isAbortError(error)) throw error;
    lastError = error;
  }

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(input)}&langpair=en%7C${encodeURIComponent(tl)}`;
    const raw = await fetchWithTimeout(url, signal, 5000);
    const translated = parseMyMemoryResponse(raw);
    if (translated) return { text: translated, provider: 'mymemory' };
  } catch (error) {
    if (isAbortError(error)) throw error;
    lastError = error;
  }

  if (throwOnError) {
    throw lastError instanceof Error ? lastError : new Error('Translation unavailable');
  }
  return null;
}

export async function translateEnToVi(
  text: string,
  signal: AbortSignal,
  opts?: { throwOnError?: boolean },
): Promise<TranslateResult | null> {
  return translateEnTo(text, DEFAULT_TARGET_LANG, signal, opts);
}

function chunkTexts(texts: string[], maxLen = 1500): string[][] {
  const chunks: string[][] = [];
  let current: string[] = [];
  let currentLen = 0;

  for (const text of texts) {
    const addLen = current.length === 0 ? text.length : text.length + 1;
    if (current.length > 0 && currentLen + addLen > maxLen) {
      chunks.push(current);
      current = [text];
      currentLen = text.length;
    } else {
      current.push(text);
      currentLen += addLen;
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

async function translateChunk(
  chunk: string[],
  targetLang: string,
  signal: AbortSignal,
): Promise<Map<string, string>> {
  const results = new Map<string, string>();
  if (chunk.length === 0) return results;
  const tl = normalizeTargetLang(targetLang);

  if (chunk.length > 1) {
    try {
      const joined = chunk.join('\n');
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(joined)}`;
      const raw = await fetchWithTimeout(url, signal, 5000);
      const translatedJoined = parseGoogleResponse(raw);
      const lines = translatedJoined.split(/\r?\n/).map((line) => line.trim());
      if (lines.length === chunk.length && lines.every(Boolean)) {
        chunk.forEach((src, i) => results.set(src, lines[i]));
        return results;
      }
    } catch (error) {
      if (isAbortError(error)) throw error;
    }
  }

  const settled = await Promise.all(
    chunk.map(async (src) => {
      const res = await translateEnTo(src, tl, signal);
      return [src, res?.text ?? ''] as const;
    }),
  );
  for (const [src, translated] of settled) {
    if (translated) results.set(src, translated);
  }
  return results;
}

async function translateBatchEnTo(
  uniqueTexts: string[],
  targetLang: string,
  signal: AbortSignal,
): Promise<Map<string, string>> {
  const combined = new Map<string, string>();
  const chunks = chunkTexts(uniqueTexts);
  const chunkResults = await Promise.all(chunks.map((chunk) => translateChunk(chunk, targetLang, signal)));
  for (const part of chunkResults) {
    for (const [k, v] of part) combined.set(k, v);
  }
  return combined;
}

const SENT_LI_REGEX = /(<li\b[^>]*class=["'][^"']*\bsent\b[^"']*["'][^>]*>)([\s\S]*?)(<\/li>)/gi;
const ENG_SENT_REGEX = /<span\b[^>]*class=["'][^"']*\beng_sent\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i;

export interface TranslatePartsOptions {
  definitions?: boolean;
  examples?: boolean;
}

/**
 * Appends `<div class="vie_tran">` below each EN->EN definition AND `<span class="tgt_sent">`
 * inside each example `<li class="sent">`, batching selected parts via Google Translate (`gtx`)
 * with MyMemory fallback.
 */
export async function appendViTranslationsToNotes(
  notes: NoteDef[],
  signal: AbortSignal,
  targetLang: string = DEFAULT_TARGET_LANG,
  parts: TranslatePartsOptions = {},
): Promise<{ notes: NoteDef[]; complete: boolean }> {
  const wantDefs = parts.definitions !== false;
  const wantExamples = parts.examples !== false;
  if (!wantDefs && !wantExamples) return { notes, complete: true };

  const uniqueSet = new Set<string>();
  let totalTargets = 0;

  for (const note of notes) {
    for (const def of note.definitions) {
      if (wantDefs && !/class=["'][^"']*\bvie_tran\b/i.test(def)) {
        const defText = extractEngTranText(def);
        if (defText) {
          uniqueSet.add(defText);
          totalTargets += 1;
        }
      }
      if (wantExamples) {
        SENT_LI_REGEX.lastIndex = 0;
        let liMatch: RegExpExecArray | null;
        while ((liMatch = SENT_LI_REGEX.exec(def)) !== null) {
          const inner = liMatch[2];
          if (/class=["'][^"']*\b(tgt_sent|chn_sent)\b/i.test(inner)) continue;
          const sentMatch = ENG_SENT_REGEX.exec(inner);
          if (!sentMatch) continue;
          const sentText = cleanPlainText(sentMatch[1]);
          if (sentText) {
            uniqueSet.add(sentText);
            totalTargets += 1;
          }
        }
      }
    }
  }

  if (totalTargets === 0) return { notes, complete: true };

  const translatedMap = await translateBatchEnTo(Array.from(uniqueSet), targetLang, signal);
  if (translatedMap.size === 0) return { notes, complete: false };

  let translatedCount = 0;
  const cloned = notes.map((note) => ({
    ...note,
    definitions: note.definitions.map((defHtml) => {
      let next = defHtml;

      if (wantDefs && !/class=["'][^"']*\bvie_tran\b/i.test(next)) {
        const defText = extractEngTranText(next);
        const vi = defText ? translatedMap.get(defText) : undefined;
        if (vi) {
          translatedCount += 1;
          const viBlock = `<div class="vie_tran">${escapeHtml(vi)}</div>`;
          const listIdx = next.search(/<ul\b/i);
          next = listIdx >= 0 ? `${next.slice(0, listIdx)}${viBlock}${next.slice(listIdx)}` : `${next}${viBlock}`;
        }
      }

      if (wantExamples) {
        SENT_LI_REGEX.lastIndex = 0;
        next = next.replace(SENT_LI_REGEX, (full, openTag: string, inner: string, closeTag: string) => {
          if (/class=["'][^"']*\b(tgt_sent|chn_sent)\b/i.test(inner)) return full;
          const sentMatch = ENG_SENT_REGEX.exec(inner);
          if (!sentMatch) return full;
          const sentText = cleanPlainText(sentMatch[1]);
          const vi = sentText ? translatedMap.get(sentText) : undefined;
          if (!vi) return full;
          translatedCount += 1;
          return `${openTag}${inner}<span class="tgt_sent">${escapeHtml(vi)}</span>${closeTag}`;
        });
      }

      return next;
    }),
  }));

  return { notes: cloned, complete: translatedCount === totalTargets };
}
