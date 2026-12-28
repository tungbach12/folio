import { useEffect, useRef } from 'preact/hooks';
import type { CardSurfaceStyle } from '../shared/cardTheme';
import type { ResolvedTheme } from '../shared/types';
import dictDarkCss from './dict-dark.css?inline';

const PLAY_ICON_SVG =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#224b70" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
  );

const PLAY_ICON_SVG_DARK =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#8cb5dc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
  );

const BLOCKED_TAGS = new Set([
  'script',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'style',
  'link',
  'meta',
  'base',
  'form',
  'input',
  'button',
  'textarea',
  'select',
]);

const URL_ATTRS = new Set(['href', 'src', 'xlink:href', 'action', 'formaction']);

function isSafeUrl(raw: string): boolean {
  const normalized = raw.replace(/[\s\u0000-\u001f]/g, '').toLowerCase();
  if (!normalized || normalized.startsWith('#') || normalized.startsWith('/')) return true;
  if (normalized.startsWith('http://') || normalized.startsWith('https://')) return true;
  if (normalized.startsWith('data:image/')) return true;
  return false;
}

/**
 * Scrub active content (scripts, embeds, inline event handlers, unsafe URLs) from
 * dictionary HTML before inserting it into the host-origin Shadow DOM.
 */
export function sanitizeDictHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as Element;
        const tag = el.tagName.toLowerCase();
        if (BLOCKED_TAGS.has(tag)) {
          el.remove();
          continue;
        }
        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          if (name.startsWith('on') || name === 'srcdoc') {
            el.removeAttribute(attr.name);
          } else if (URL_ATTRS.has(name) && !isSafeUrl(attr.value)) {
            el.removeAttribute(attr.name);
          }
        }
        walk(el);
      }
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}

function extractCssBody(rawCss: string): string {
  if (!rawCss) return '';
  const blocks: string[] = [];
  const styleRegex = /<style[^>]*>([\s\S]*?)<\/style>/gi;
  let match: RegExpExecArray | null;
  while ((match = styleRegex.exec(rawCss)) !== null) {
    blocks.push(match[1]);
  }
  return blocks.length > 0 ? blocks.join('\n') : rawCss;
}

const TRANSLATION_SELECTOR = 'span.chn_dis, span.chn_tran, span.chn_sent, span.tgt_tran, span.tgt_sent, div.vie_tran';

interface NoteShadowProps {
  css: string;
  html: string;
  theme: ResolvedTheme;
  surfaceStyle?: CardSurfaceStyle;
  blurTranslation?: boolean;
  monolingual: boolean;
  onPlaySound: (url: string) => void;
  title?: string;
}

/**
 * Isolates each dictionary definition inside its own nested Shadow Root so vendored
 * `<style>` blocks never leak across definitions or into the popup chrome.
 */
export function NoteShadow({
  css,
  html,
  theme,
  surfaceStyle = 'carded',
  blurTranslation = false,
  monolingual,
  onPlaySound,
  title,
}: NoteShadowProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<ShadowRoot | null>(null);
  const rootDivRef = useRef<HTMLDivElement | null>(null);
  const onPlaySoundRef = useRef(onPlaySound);
  onPlaySoundRef.current = onPlaySound;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!shadowRef.current) {
      shadowRef.current = host.attachShadow({ mode: 'open' });
    }
    const shadow = shadowRef.current;
    shadow.innerHTML = '';

    const dictStyle = document.createElement('style');
    dictStyle.textContent = extractCssBody(css);
    shadow.appendChild(dictStyle);

    const overrideStyle = document.createElement('style');
    overrideStyle.textContent = dictDarkCss;
    shadow.appendChild(overrideStyle);

    const container = document.createElement('div');
    container.className = 'def-root';
    container.setAttribute('data-theme', theme);
    container.setAttribute('data-surface', surfaceStyle);
    if (blurTranslation) container.setAttribute('data-blur', 'true');
    container.innerHTML = sanitizeDictHtml(html);

    if (monolingual) {
      for (const el of container.querySelectorAll(TRANSLATION_SELECTOR)) {
        el.classList.add('hidden');
      }
    }

    const iconSrc = theme === 'dark' ? PLAY_ICON_SVG_DARK : PLAY_ICON_SVG;
    for (const img of container.querySelectorAll<HTMLImageElement>('.odh-playsound')) {
      img.src = iconSrc;
      img.alt = '';
      img.addEventListener('click', (event) => {
        event.stopPropagation();
        event.preventDefault();
        const sound = img.dataset.sound;
        if (sound && isSafeUrl(sound)) onPlaySoundRef.current(sound);
      });
    }

    container.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('a, .odh-playsound')) return;
      for (const el of container.querySelectorAll(TRANSLATION_SELECTOR)) {
        el.classList.toggle('hidden');
      }
    });

    rootDivRef.current = container;
    shadow.appendChild(container);
  }, [css, html, monolingual, surfaceStyle, blurTranslation]);

  useEffect(() => {
    const container = rootDivRef.current;
    if (!container) return;
    container.setAttribute('data-theme', theme);
    container.setAttribute('data-surface', surfaceStyle);
    if (blurTranslation) container.setAttribute('data-blur', 'true');
    else container.removeAttribute('data-blur');
    const iconSrc = theme === 'dark' ? PLAY_ICON_SVG_DARK : PLAY_ICON_SVG;
    for (const img of container.querySelectorAll<HTMLImageElement>('.odh-playsound')) {
      img.src = iconSrc;
    }
  }, [theme, surfaceStyle, blurTranslation]);

  return <div ref={hostRef} class="defContent" title={title} />;
}
