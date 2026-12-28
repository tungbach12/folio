import type { NoteDef } from '../../shared/types';
import { normalizeTargetLang, translateEnTo } from '../translate';
import { type DictAdapter, DICT_EXPORT_CSS, escapeHtml } from './types';

export const envnGoogleTranslate: DictAdapter = {
  id: 'envn_GoogleTranslate',
  displayName(locale) {
    if (locale.includes('CN')) return 'Google 翻译';
    if (locale.includes('TW')) return 'Google 翻譯';
    return 'Google Translate';
  },
  async findTerm(word, ctx): Promise<NoteDef[]> {
    const text = word.trim();
    if (!text) return [];
    const tl = normalizeTargetLang(ctx.targetLang);
    const result = await translateEnTo(text, tl, ctx.signal, { throwOnError: true });
    if (!result) return [];

    const html = `<span class="tran"><span class="tgt_tran">${escapeHtml(result.text).replace(/\r?\n/g, '<br>')}</span></span>`;
    return [{
      css: DICT_EXPORT_CSS,
      expression: text,
      reading: '',
      extrainfo: `${result.provider === 'google' ? 'Google Translate' : 'MyMemory'} · EN→${tl.toUpperCase()}`,
      definitions: [html],
      sentence: '',
      url: '',
      audios: [
        `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text)}&type=1`,
        `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text)}&type=2`,
      ],
    }];
  },
};
