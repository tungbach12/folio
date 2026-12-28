import type { NoteDef } from '../../shared/types';
import { DICT_EXPORT_CSS, escapeHtml, type HtmlParserKind } from './types';

function textOf(el: Element | null | undefined): string {
  return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '';
}

export function parseOxfordHtml(html: string, word: string, maxexample: number): NoteDef[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const entry = doc.querySelector('.entry');
  if (!entry) return [];

  const expression = textOf(entry.querySelector('h1.headword')) || word;
  const posText = textOf(entry.querySelector('.webtop .pos'));
  const ukPhon = textOf(entry.querySelector('.phons_br .phon'));
  const usPhon = textOf(entry.querySelector('.phons_n_am .phon'));
  const reading = ukPhon && usPhon && ukPhon !== usPhon ? `UK ${ukPhon} · US ${usPhon}` : ukPhon || usPhon;

  const audios: string[] = [];
  const ukAudio = entry.querySelector('.phons_br [data-src-mp3]')?.getAttribute('data-src-mp3');
  const usAudio = entry.querySelector('.phons_n_am [data-src-mp3]')?.getAttribute('data-src-mp3');
  if (ukAudio) audios.push(ukAudio);
  if (usAudio) audios.push(usAudio);

  const posTag = posText ? `<span class="pos">${escapeHtml(posText)}</span>` : '';
  const definitions: string[] = [];
  for (const sense of Array.from(entry.querySelectorAll('li.sense')).slice(0, 6)) {
    const defText = textOf(sense.querySelector('.def'));
    if (!defText) continue;
    const cefr = sense.getAttribute('cefr') || '';
    const cefrBadge = cefr ? `<span class="cefr">${escapeHtml(cefr.toUpperCase())}</span>` : '';
    let defHtml = `${posTag}${cefrBadge}<span class="tran"><span class="eng_tran">${escapeHtml(defText)}</span></span>`;

    if (maxexample > 0) {
      const examples = Array.from(sense.querySelectorAll('.examples .x')).slice(0, maxexample);
      if (examples.length > 0) {
        const items = examples.map((n) => `<li class="sent"><span class="eng_sent">${escapeHtml(textOf(n))}</span></li>`).join('');
        defHtml += `<ul class="sents">${items}</ul>`;
      }
    }
    definitions.push(defHtml);
  }
  if (definitions.length === 0) return [];
  return [{ css: DICT_EXPORT_CSS, expression, reading, extrainfo: '', definitions, sentence: '', url: '', audios }];
}

export function parseLongmanHtml(html: string, word: string, maxexample: number): NoteDef[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const entries = Array.from(doc.querySelectorAll('.ldoceEntry')).slice(0, 2);
  if (entries.length === 0) return [];

  const notes: NoteDef[] = [];
  for (const entry of entries) {
    const head = entry.querySelector('.Head');
    const expression = textOf(head?.querySelector('.HWD')) || word;
    const pron = textOf(head?.querySelector('.PRON'));
    const reading = pron ? `/${pron.replace(/^\/|\/$/g, '')}/` : '';
    const posText = textOf(head?.querySelector('.POS'));
    const posTag = posText ? `<span class="pos">${escapeHtml(posText)}</span>` : '';

    const audios: string[] = [];
    const bre = head?.querySelector('.brefile[data-src-mp3]')?.getAttribute('data-src-mp3');
    const ame = head?.querySelector('.amefile[data-src-mp3]')?.getAttribute('data-src-mp3');
    if (bre) audios.push(bre);
    if (ame) audios.push(ame);

    const definitions: string[] = [];
    for (const sense of Array.from(entry.querySelectorAll('.Sense')).slice(0, 5)) {
      const defNode = sense.querySelector('.DEF');
      if (!defNode) continue;
      const signpost = textOf(sense.querySelector('.SIGNPOST'));
      const signHtml = signpost ? `<span class="signpost">${escapeHtml(signpost)}</span>` : '';
      let defHtml = `${posTag}${signHtml}<span class="tran"><span class="eng_tran">${escapeHtml(textOf(defNode))}</span></span>`;

      if (maxexample > 0) {
        const examples = Array.from(sense.querySelectorAll('.EXAMPLE')).slice(0, maxexample);
        if (examples.length > 0) {
          const items = examples.map((node) => {
            const clone = node.cloneNode(true) as Element;
            for (const sp of clone.querySelectorAll('.speaker')) sp.remove();
            return `<li class="sent"><span class="eng_sent">${escapeHtml(textOf(clone))}</span></li>`;
          }).join('');
          defHtml += `<ul class="sents">${items}</ul>`;
        }
      }
      definitions.push(defHtml);
    }
    if (definitions.length === 0) continue;
    notes.push({ css: DICT_EXPORT_CSS, expression, reading, extrainfo: '', definitions, sentence: '', url: '', audios });
  }
  return notes;
}

export function runHtmlParser(parser: HtmlParserKind, html: string, word: string, maxexample: number): NoteDef[] {
  return parser === 'oxford' ? parseOxfordHtml(html, word, maxexample) : parseLongmanHtml(html, word, maxexample);
}
