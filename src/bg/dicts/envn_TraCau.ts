import type { NoteDef } from '../../shared/types';
import { type DictAdapter, DICT_EXPORT_CSS, escapeHtml, fetchWithTimeout } from './types';

interface TraCauResponse {
  tratu?: Array<{ fields?: { fulltext?: string } }>;
  sentences?: Array<{ fields?: { en?: string; vi?: string } }>;
}

function decodeEntities(raw: string): string {
  return raw
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function stripTags(raw: string): string {
  return decodeEntities(raw.replace(/<[^>]+>/g, ''))
    .replace(/[◘*■]/g, '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Pure-TS extractor for TraCau's `<article id="dict_ev"><table id="definition">` HTML so
 * EN->VN lookups run completely inside the service worker with zero offscreen hops.
 */
export function parseTraCauFulltext(fulltext: string): { reading: string; definitions: string[] } {
  const articleMatch = /<article\b[^>]*id=["']dict_ev["'][^>]*>([\s\S]*?)<\/article>/i.exec(fulltext);
  const section = articleMatch ? articleMatch[1] : fulltext;
  const tableMatch = /<table\b[^>]*id=["']definition["'][^>]*>([\s\S]*?)<\/table>/i.exec(section);
  const tableHtml = tableMatch ? tableMatch[1] : section;

  let reading = '';
  const definitions: string[] = [];
  let currentPos = '';
  let currentMeanings: string[] = [];

  const flushGroup = () => {
    if (currentMeanings.length === 0) return;
    const posTag = currentPos ? `<span class="pos">${escapeHtml(currentPos)}</span>` : '';
    definitions.push(`${posTag}<span class="tran"><span class="tgt_tran">${currentMeanings.join('; ')}</span></span>`);
    currentMeanings = [];
  };

  const rowRegex = /<tr\b[^>]*id=["']([a-z0-9_-]+)["'][^>]*>([\s\S]*?)<\/tr>/gi;
  let match: RegExpExecArray | null;
  while ((match = rowRegex.exec(tableHtml)) !== null) {
    const id = match[1].toLowerCase();
    const text = stripTags(match[2]);
    if (!text) continue;
    if (id === 'pa' && !reading) {
      reading = text;
    } else if (id === 'tl') {
      flushGroup();
      currentPos = text;
    } else if (id === 'mn') {
      currentMeanings.push(escapeHtml(text));
    }
  }
  flushGroup();

  return { reading, definitions };
}

export function parseTraCauResponse(word: string, data: TraCauResponse, maxexample: number): NoteDef[] {
  const tratu = Array.isArray(data.tratu) ? data.tratu : [];
  const sentences = Array.isArray(data.sentences) ? data.sentences : [];
  let reading = '';
  let definitions: string[] = [];

  if (tratu[0]?.fields?.fulltext) {
    const parsed = parseTraCauFulltext(tratu[0].fields.fulltext);
    reading = parsed.reading;
    definitions = parsed.definitions;
  }

  if (maxexample > 0 && sentences.length > 0) {
    const items: string[] = [];
    for (const entry of sentences.slice(0, maxexample)) {
      const enRaw = entry?.fields?.en;
      if (!enRaw) continue;
      const en = escapeHtml(enRaw)
        .replace(/&lt;em&gt;/gi, '<b>')
        .replace(/&lt;\/em&gt;/gi, '</b>');
      const vi = entry?.fields?.vi ? escapeHtml(entry.fields.vi) : '';
      items.push(`<li class="sent"><span class="eng_sent">${en}</span>${vi ? `<span class="tgt_sent">${vi}</span>` : ''}</li>`);
    }
    if (items.length > 0) {
      const block = `<ul class="sents">${items.join('')}</ul>`;
      if (definitions.length > 0) {
        definitions[definitions.length - 1] += block;
      } else {
        definitions.push(block);
      }
    }
  }

  if (definitions.length === 0) return [];
  return [{
    css: DICT_EXPORT_CSS,
    expression: word,
    reading,
    extrainfo: '',
    definitions,
    sentence: '',
    url: '',
    audios: [
      `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=1`,
      `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=2`,
    ],
  }];
}

export const envnTraCau: DictAdapter = {
  id: 'envn_TraCau',
  displayName(locale) {
    if (locale.includes('CN')) return 'TraCau 英越词典';
    if (locale.includes('TW')) return 'TraCau 英越詞典';
    return 'TraCau EN→VN Dictionary';
  },
  async findTerm(word, ctx) {
    const url = `https://api.tracau.vn/WBBcwnwQpV89/s/${encodeURIComponent(word)}/en`;
    const raw = await fetchWithTimeout(url, ctx.signal);
    const data = JSON.parse(raw) as TraCauResponse;
    return parseTraCauResponse(word, data, ctx.maxexample);
  },
};
