import type { NoteDef } from '../../shared/types';
import { type DictAdapter, DICT_EXPORT_CSS, escapeHtml, fetchWithTimeout } from './types';

interface UrbanResponse {
  list?: Array<{ word?: string; definition?: string; example?: string }>;
}

function cleanText(text: string): string {
  return escapeHtml(text.replace(/\[([^\]]+)\]/g, '$1')).replace(/\r?\n/g, '<br>');
}

export function parseUrbanResponse(word: string, data: UrbanResponse, maxexample: number): NoteDef[] {
  const list = Array.isArray(data.list) ? data.list : [];
  if (list.length === 0) return [];

  const definitions: string[] = [];
  for (const item of list.slice(0, 4)) {
    if (!item?.definition) continue;
    let html = `<span class="tran"><span class="eng_tran">${cleanText(item.definition)}</span></span>`;
    if (item.example && maxexample > 0) {
      html += `<ul class="sents"><li class="sent"><span class="eng_sent">${cleanText(item.example)}</span></li></ul>`;
    }
    definitions.push(html);
  }
  if (definitions.length === 0) return [];
  return [{
    css: DICT_EXPORT_CSS,
    expression: list[0].word || word,
    reading: '',
    extrainfo: '',
    definitions,
    sentence: '',
    url: '',
    audios: [],
  }];
}

export const enenUrbanDict: DictAdapter = {
  id: 'enen_UrbanDict',
  displayName(locale) {
    if (locale.includes('CN')) return 'Urban英英俚语词典';
    if (locale.includes('TW')) return 'Urban英英俚語詞典';
    return 'Urban English Dictionary';
  },
  async findTerm(word, ctx) {
    const url = `https://api.urbandictionary.com/v0/define?term=${encodeURIComponent(word)}`;
    const raw = await fetchWithTimeout(url, ctx.signal);
    const data = JSON.parse(raw) as UrbanResponse;
    return parseUrbanResponse(word, data, ctx.maxexample);
  },
};
