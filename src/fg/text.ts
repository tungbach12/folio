const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
};

const MAX_CONTEXT_CHARS = 280;
const CONTEXT_HALF_WINDOW = 110;
const CAPTION_SELECTOR = [
  '.ytp-caption-segment',
  '.captions-text',
  '.caption-window',
  '.ytp-caption-window-container',
  '.subtitle-text',
  '.trancy-subtitle',
  '.dualsub',
  '.immersive-translate-target-wrapper',
  '[class*="immersive-translate-subtitle"]',
  '[id*="immersive-translate-subtitle"]',
  '[class*="bilingual-subtitle"]',
].join(', ');
const PLAYER_BOUNDARY_SELECTOR = '#movie_player, .html5-video-player, ytd-watch-flexy, #page-manager';

function escapeHtmlTag(str: string): string {
  return str.replace(/[&<>]/g, (tag) => HTML_ESCAPE_MAP[tag] || tag);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function searchAllIndices(target: string, search: string): number[] {
  if (!search) return [];
  const regex = new RegExp(escapeRegExp(search), 'gi');
  const indices: number[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(target)) !== null && match[0] !== '') {
    indices.push(match.index);
  }
  return indices;
}

function isPDFJSPage(): boolean {
  return document.querySelectorAll('div#viewer.pdfViewer').length > 0;
}

export function isEmpty(word: string): boolean {
  return !word;
}

export function selectedText(): string {
  return (window.getSelection()?.toString() || '').trim();
}

export function isValidElement(): boolean {
  const active = document.activeElement;
  if (!active) return true;
  const tag = active.nodeName.toUpperCase();
  return tag !== 'INPUT' && tag !== 'TEXTAREA';
}

function asElement(node: Node | null): Element | null {
  if (!node) return null;
  return node instanceof Element ? node : node.parentElement;
}

function isOverbroadContainer(el: Element): boolean {
  const tag = el.nodeName.toUpperCase();
  if (tag === 'BODY' || tag === 'HTML') return true;
  return el.matches(PLAYER_BOUNDARY_SELECTOR);
}

function collectOpenShadowRoots(root: Element, out: ShadowRoot[] = [], limit = 24): ShadowRoot[] {
  if (out.length >= limit) return out;
  if (root.shadowRoot) {
    out.push(root.shadowRoot);
  }
  const elements = root.querySelectorAll('*');
  for (let i = 0; i < elements.length && out.length < limit; i += 1) {
    const sr = elements[i].shadowRoot;
    if (sr) {
      out.push(sr);
    }
  }
  return out;
}

function drillDownIntoSelectionNode(node: Node, offset: number): Node {
  if (node instanceof Element && node.childNodes.length > 0) {
    const clamped = Math.min(Math.max(0, offset), node.childNodes.length - 1);
    const child = node.childNodes[clamped];
    if (child) return child;
  }
  return node;
}

function resolveSelectionStart(selection: Selection, range: Range): { node: Node; offset: number } {
  const baseNode = selection.anchorNode ?? range.startContainer;
  const baseOffset = selection.anchorNode ? selection.anchorOffset : range.startOffset;
  const baseEl = asElement(baseNode);

  // When a selection lives inside an open Shadow DOM subtitle (e.g. Immersive Translate),
  // standard selection.anchorNode collapses to the outer host (often #movie_player).
  if (baseEl && isOverbroadContainer(baseEl)) {
    const shadowRoots = collectOpenShadowRoots(baseEl);
    const composed = typeof selection.getComposedRanges === 'function'
      ? selection.getComposedRanges({ shadowRoots })
      : undefined;
    if (composed && composed.length > 0) {
      const first = composed[0];
      const piercedEl = asElement(first.startContainer);
      if (piercedEl && !isOverbroadContainer(piercedEl)) {
        return { node: first.startContainer, offset: first.startOffset };
      }
    }
    const drilled = drillDownIntoSelectionNode(baseNode, baseOffset);
    const drilledEl = asElement(drilled);
    if (drilledEl && !isOverbroadContainer(drilledEl)) {
      return { node: drilled, offset: 0 };
    }
  }

  return { node: baseNode, offset: baseOffset };
}

function findSubtitleTextInShadowRoots(root: Element, word: string): string {
  const lowerWord = word.toLowerCase();
  if (!lowerWord) return '';
  const shadowRoots = collectOpenShadowRoots(root);
  for (const sr of shadowRoots) {
    const candidate = sr.querySelector(CAPTION_SELECTOR) ?? sr;
    const text = readVisibleText(candidate as Element) || candidate.textContent || '';
    if (text && text.toLowerCase().includes(lowerWord)) {
      return text;
    }
  }
  return '';
}

function getWebNode(node: Node | null, depth: number): Element | null {
  const startEl = asElement(node);
  if (!startEl) return null;

  // Stop at dedicated caption/subtitle nodes so we never climb into YouTube player chrome.
  const caption = startEl.closest(CAPTION_SELECTOR);
  if (caption) return caption;

  const blockTags = new Set(['LI', 'P', 'DIV', 'SECTION', 'ARTICLE', 'BLOCKQUOTE']);
  let cur: Element | null = startEl;
  let lastSafe: Element = startEl;
  let remaining = depth;

  while (cur && !isOverbroadContainer(cur)) {
    lastSafe = cur;
    if (blockTags.has(cur.nodeName.toUpperCase()) || remaining <= 0) {
      return cur;
    }
    cur = cur.parentElement;
    remaining -= 1;
  }
  return lastSafe;
}

function readVisibleText(el: Element): string {
  if (el instanceof HTMLElement && typeof el.innerText === 'string' && el.innerText.length > 0) {
    return el.innerText;
  }
  return el.textContent || '';
}

function getSelectionOffset(node: Node): number {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount < 1) return 0;
  const range = selection.getRangeAt(0);
  try {
    const clone = range.cloneRange();
    clone.selectNodeContents(node);
    clone.setEnd(range.startContainer, range.startOffset);
    return clone.toString().length;
  } catch {
    return 0;
  }
}

function getPDFNode(startNode: Node): { sentence: string; offset: number } {
  let node: Node | null = startNode;
  let backwardIndex = 0;
  do {
    node = node?.parentNode ?? null;
  } while (node && node.nodeName.toUpperCase() !== 'SPAN' && node.nodeName.toUpperCase() !== 'DIV');
  if (!node) return { sentence: '', offset: 0 };

  const currentSpan = node;
  const sentenceNodes: Node[] = [currentSpan];
  let prev = currentSpan.previousSibling;
  while (prev) {
    sentenceNodes.unshift(prev);
    backwardIndex += 1;
    if ((prev.textContent || '').search(/[.!?;:。！？]['"’”]?(?:\s|.*$)/g) !== -1) break;
    prev = prev.previousSibling;
  }

  let next = currentSpan.nextSibling;
  while (next) {
    sentenceNodes.push(next);
    if ((next.textContent || '').search(/[.!?;:。！？]['"’”]?(?:\s|.*$)/g) !== -1) break;
    next = next.nextSibling;
  }

  let sentence = '';
  let offset = 0;
  const selStart = window.getSelection()?.getRangeAt(0).startOffset ?? 0;
  for (const item of sentenceNodes) {
    const text = item.textContent || '';
    if (!text) continue;
    if (backwardIndex === 0) {
      offset = sentence.length + selStart;
    }
    backwardIndex -= 1;
    if (text === '-') {
      sentence = sentence.slice(0, -1);
    } else {
      sentence += text.endsWith('-') ? text.slice(0, -1) : `${text} `;
    }
  }
  return { sentence, offset };
}

function splitIntoSentences(rawText: string): string[] {
  const lines = rawText
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t\f\v]+/g, ' ').trim())
    .filter(Boolean);

  const segments: string[] = [];
  for (const line of lines) {
    const matches = line.match(/((?![.!?;:。！？]['"’”]?\s).)*[.!?;:。！？]['"’”]?(?:\s|$)/g);
    let parts = matches && matches.length > 0 ? matches.map((p) => p.trim()).filter(Boolean) : [line];
    if (parts.length > 1) {
      parts = parts.reduceRight<string[]>(
        (acc, cur) => {
          if (cur.search(/\.\w{0,3}\.$/g) !== -1 && acc.length > 0) {
            acc[0] = `${cur} ${acc[0]}`;
          } else {
            acc.unshift(cur);
          }
          return acc;
        },
        [],
      );
    }
    segments.push(...parts);
  }
  return segments;
}

function trimToWindow(text: string, word: string): string {
  if (text.length <= MAX_CONTEXT_CHARS) return text;
  const lowerText = text.toLowerCase();
  const lowerWord = word.toLowerCase();
  const idx = lowerWord ? lowerText.indexOf(lowerWord) : -1;
  if (idx === -1) {
    return `${text.slice(0, MAX_CONTEXT_CHARS - 1).trimEnd()}…`;
  }

  let start = Math.max(0, idx - CONTEXT_HALF_WINDOW);
  let end = Math.min(text.length, idx + word.length + CONTEXT_HALF_WINDOW);

  if (start > 0) {
    const nextSpace = text.indexOf(' ', start);
    if (nextSpace !== -1 && nextSpace < idx) start = nextSpace + 1;
  }
  if (end < text.length) {
    const prevSpace = text.lastIndexOf(' ', end);
    if (prevSpace > idx + word.length) end = prevSpace;
  }

  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  return `${prefix}${text.slice(start, end).trim()}${suffix}`;
}

function highlightWordHtml(plainText: string, word: string): string {
  const escapedText = escapeHtmlTag(plainText);
  const escapedWord = escapeHtmlTag(word).trim();
  if (!escapedWord) return escapedText;
  const re = new RegExp(escapeRegExp(escapedWord), 'gi');
  return escapedText.replace(re, (match) => match.replace(/[^\s]+/g, '<b>$&</b>'));
}

export function cutSentence(word: string, initialOffset: number, rawText: string, sentenceNum: number): string {
  const cleanWord = word.trim();
  if (!rawText) return '';

  const parts = splitIntoSentences(rawText);
  if (parts.length === 0) return '';

  if (sentenceNum <= 0) {
    const bounded = trimToWindow(parts.join(' '), cleanWord);
    return highlightWordHtml(bounded, cleanWord);
  }

  let offset = initialOffset;
  let index = parts.findIndex((ele) => {
    if (searchAllIndices(ele, cleanWord).includes(offset)) {
      return true;
    }
    offset -= ele.length + 1;
    return false;
  });

  if (index === -1 && cleanWord) {
    const lowerWord = cleanWord.toLowerCase();
    index = parts.findIndex((ele) => ele.toLowerCase().includes(lowerWord));
  }
  if (index === -1) {
    return highlightWordHtml(trimToWindow(parts[0], cleanWord), cleanWord);
  }

  const left = Math.ceil((sentenceNum - 1) / 2);
  let start = index - left;
  let end = index + (sentenceNum - 1 - left);

  if (start < 0) {
    start = 0;
    end = Math.min(parts.length - 1, sentenceNum - 1);
  } else if (end > parts.length - 1) {
    end = parts.length - 1;
    start = Math.max(0, end - (sentenceNum - 1));
  }

  const joined = parts.slice(start, end + 1).join(' ');
  const bounded = trimToWindow(joined, cleanWord);
  return highlightWordHtml(bounded, cleanWord);
}

export function getSentence(sentenceNum: number): string {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount < 1) return '';
  const word = (selection.toString() || '').trim();
  const range = selection.getRangeAt(0);
  const resolved = resolveSelectionStart(selection, range);
  const startNode = resolved.node;

  if (startNode instanceof Element && (startNode.tagName === 'INPUT' || startNode.tagName === 'TEXTAREA')) {
    return '';
  }

  let rawText = '';
  let offset = 0;
  if (isPDFJSPage()) {
    const pdf = getPDFNode(startNode);
    rawText = pdf.sentence;
    offset = pdf.offset;
  } else {
    const container = getWebNode(startNode, 4);
    if (container && !isOverbroadContainer(container)) {
      rawText = readVisibleText(container);
      if (rawText.trim()) {
        offset = getSelectionOffset(container);
      } else {
        rawText = findSubtitleTextInShadowRoots(container, word);
      }
    } else if (container && isOverbroadContainer(container)) {
      rawText = findSubtitleTextInShadowRoots(container, word);
    }
    if (!rawText.trim() && word) {
      const player = asElement(range.commonAncestorContainer)?.closest(PLAYER_BOUNDARY_SELECTOR)
        ?? document.querySelector(PLAYER_BOUNDARY_SELECTOR);
      if (player) {
        rawText = findSubtitleTextInShadowRoots(player, word);
      }
    }
  }
  return cutSentence(word, offset, rawText, sentenceNum);
}
