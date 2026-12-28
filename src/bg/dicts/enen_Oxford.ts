import { type DictAdapter, fetchWithTimeout } from './types';

export const enenOxford: DictAdapter = {
  id: 'enen_Oxford',
  displayName(locale) {
    if (locale.includes('CN')) return '牛津学习英英词典';
    if (locale.includes('TW')) return '牛津學習英英詞典';
    return "Oxford Learner's (EN→EN)";
  },
  async findTerm(word, ctx) {
    const slug = word.trim().toLowerCase().replace(/\s+/g, '-');
    const url = `https://www.oxfordlearnersdictionaries.com/definition/english/${encodeURIComponent(slug)}`;
    let html: string;
    try {
      html = await fetchWithTimeout(url, ctx.signal);
    } catch (error) {
      if (error instanceof Error && error.message.includes('404')) return [];
      throw error;
    }
    return ctx.parseHtml('oxford', html, word, ctx.maxexample);
  },
};
