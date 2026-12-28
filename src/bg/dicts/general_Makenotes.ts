import { type DictAdapter, escapeHtml } from './types';

export const generalMakenotes: DictAdapter = {
  id: 'general_Makenotes',
  displayName(locale) {
    if (locale.includes('CN')) return '通用笔记摘录脚本';
    if (locale.includes('TW')) return '通用筆記摘錄腳本';
    return 'Make Notes';
  },
  async findTerm(word) {
    return [{
      css: '',
      expression: word,
      reading: '',
      extrainfo: '',
      definitions: [`<b>${escapeHtml(word)}</b>`],
      sentence: '',
      url: '',
      audios: [],
    }];
  },
};
