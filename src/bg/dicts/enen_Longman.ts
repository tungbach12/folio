import { type DictAdapter, fetchWithTimeout } from './types';

export const enenLongman: DictAdapter = {
  id: 'enen_Longman',
  displayName(locale) {
    if (locale.includes('CN')) return '朗文在线英英词典';
    if (locale.includes('TW')) return '朗文線上英英詞典';
    return 'Longman Online (EN→EN)';
  },
  async findTerm(word, ctx) {
    const slug = word.trim().toLowerCase().replace(/\s+/g, '-');
    const url = `https://www.ldoceonline.com/dictionary/${encodeURIComponent(slug)}`;
    let html: string;
    try {
      html = await fetchWithTimeout(url, ctx.signal);
    } catch (error) {
      if (error instanceof Error && error.message.includes('404')) return [];
      throw error;
    }
    return ctx.parseHtml('longman', html, word, ctx.maxexample);
  },
};
