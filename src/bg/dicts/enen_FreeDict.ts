import type { NoteDef } from '../../shared/types';
import { type DictAdapter, DICT_EXPORT_CSS, escapeHtml, fetchWithTimeout } from './types';

interface FreeDictEntry {
  word?: string;
  phonetic?: string;
  phonetics?: Array<{ text?: string; audio?: string }>;
  meanings?: Array<{
    partOfSpeech?: string;
    definitions?: Array<{ definition?: string; example?: string }>;
  }>;
}

export function parseFreeDictResponse(word: string, entries: FreeDictEntry[], maxexample: number): NoteDef[] {
  if (!Array.isArray(entries) || entries.length === 0) return [];
  const notes: NoteDef[] = [];

  for (const entry of entries.slice(0, 2)) {
    const expression = entry.word || word;
    const phonetics = Array.isArray(entry.phonetics) ? entry.phonetics : [];
    const reading = entry.phonetic || phonetics.find((p) => p?.text)?.text || '';
    const audios = phonetics.map((p) => p?.audio).filter((u): u is string => Boolean(u)).slice(0, 2);

    const definitions: string[] = [];
    for (const meaning of entry.meanings ?? []) {
      const pos = meaning.partOfSpeech ? `<span class="pos">${escapeHtml(meaning.partOfSpeech)}</span>` : '';
      let sentCount = 0;
      for (const def of (meaning.definitions ?? []).slice(0, 4)) {
        if (!def?.definition) continue;
        let html = `${pos}<span class="tran"><span class="eng_tran">${escapeHtml(def.definition)}</span></span>`;
        if (def.example && maxexample > 0 && sentCount < maxexample) {
          sentCount += 1;
          html += `<ul class="sents"><li class="sent"><span class="eng_sent">${escapeHtml(def.example)}</span></li></ul>`;
        }
        definitions.push(html);
      }
    }
    if (definitions.length === 0) continue;
    notes.push({ css: DICT_EXPORT_CSS, expression, reading, extrainfo: '', definitions, sentence: '', url: '', audios });
  }
  return notes;
}

export const enenFreeDict: DictAdapter = {
  id: 'enen_FreeDict',
  displayName(locale) {
    if (locale.includes('CN')) return 'FreeDict 英英词典';
    if (locale.includes('TW')) return 'FreeDict 英英詞典';
    return 'Free Dictionary (EN→EN)';
  },
  async findTerm(word, ctx) {
    const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`;
    let raw: string;
    try {
      raw = await fetchWithTimeout(url, ctx.signal);
    } catch (error) {
      // Free Dictionary API returns HTTP 404 for unknown words.
      if (error instanceof Error && error.message.includes('404')) return [];
      throw error;
    }
    const entries = JSON.parse(raw) as FreeDictEntry[];
    return parseFreeDictResponse(word, entries, ctx.maxexample);
  },
};
