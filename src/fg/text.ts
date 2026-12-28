const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
};

function escapeHtmlTag(str: string): string {
  return str.replace(/[&<>]/g, (tag) => HTML_ESCAPE_MAP[tag] || tag);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceAllLiteral(target: string, search: string, replacement: string): string {
  if (!search) return target;
  return target.replace(new RegExp(escapeRegExp(search), 'g'), replacement);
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

function getWebNode(node: Node | null, depth: number): Node {
  if (!node) return document;
  const blockTags = ['LI', 'P', 'DIV', 'BODY'];
  if (blockTags.includes(node.nodeName.toUpperCase()) || depth === 0) {
    return node;
  }
  return getWebNode(node.parentElement, depth - 1);
}

function getSelectionOffset(node: Node): number {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount < 1) return 0;
  const range = selection.getRangeAt(0);
  const clone = range.cloneRange();
  clone.selectNodeContents(node);
  clone.setEnd(range.startContainer, range.startOffset);
  return clone.toString().length;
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

function cutSentence(word: string, initialOffset: number, sentence: string, sentenceNum: number): string {
  if (sentenceNum <= 0) {
    return sentence.replace(word, word.replace(/[^\s]+/g, '<b>$&</b>'));
  }

  let offset = initialOffset;
  let parts: string[] = sentence.match(/((?![.!?;:。！？]['"’”]?\s).|\n)*[.!?;:。！？]['"’”]?(\s|.*$)/g) ?? [sentence];
  if (parts.length > 1) {
    parts = parts.reduceRight<string[]>(
      (acc, cur) => {
        if (cur.search(/\.\w{0,3}\.\s$/g) !== -1) {
          acc[0] = cur + acc[0];
        } else {
          acc.unshift(cur);
        }
        return acc;
      },
      [''],
    ).filter((x) => x.length > 0);
  }

  let index = parts.findIndex((ele) => {
    if (ele.includes(word) && searchAllIndices(ele, word).includes(offset)) {
      return true;
    }
    offset -= ele.length;
    return false;
  });

  if (index === -1) {
    index = parts.findIndex((ele) => ele.includes(word));
  }
  if (index === -1) return sentence;

  const left = Math.ceil((sentenceNum - 1) / 2);
  let start = index - left;
  let end = index + (sentenceNum - 1 - left);

  if (start < 0) {
    start = 0;
    end = sentenceNum - 1;
  } else if (end > parts.length - 1) {
    end = parts.length - 1;
    start = Math.max(0, end - (sentenceNum - 1));
  }

  return replaceAllLiteral(parts.slice(start, end + 1).join(''), word, word.replace(/[^\s]+/g, '<b>$&</b>'));
}

export function getSentence(sentenceNum: number): string {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount < 1) return '';
  const word = (selection.toString() || '').trim();
  const node = selection.getRangeAt(0).commonAncestorContainer;

  if (node instanceof Element && (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA')) {
    return '';
  }

  let sentence = '';
  let offset = 0;
  if (isPDFJSPage()) {
    const pdf = getPDFNode(node);
    sentence = escapeHtmlTag(pdf.sentence);
    offset = pdf.offset;
  } else {
    const container = getWebNode(node, 4);
    if (container !== document) {
      sentence = escapeHtmlTag(container.textContent || '');
      offset = getSelectionOffset(container);
    }
  }
  return cutSentence(word, offset, sentence, sentenceNum);
}
