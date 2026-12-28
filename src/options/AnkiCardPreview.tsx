import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { DICT_EXPORT_CSS } from '../bg/dicts/types';
import {
  buildCardCss,
  buildCardTemplates,
  normalizeCardTheme,
} from '../shared/cardTheme';
import { StatusBadge } from '../shared/components';
import { t } from '../shared/i18n';
import { IconMoon, IconSun } from '../shared/icons';
import { optionsClient } from '../shared/messaging';
import type { AnkiModelPreview, ODHOptions } from '../shared/types';
import type { AnkiStatus } from './AnkiSection';
import styles from './options.module.css';

const AUDIO_ICON_HTML =
  '<span class="folio-audio-btn" role="img" aria-label="Play audio">'
  + '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
  + '<path d="M11 5 6 9H2v6h4l5 4V5Z"/>'
  + '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>'
  + '<path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>'
  + '</svg>'
  + '</span>';

function buildSampleValues(opts: {
  trDefs: boolean;
  trExamples: boolean;
  trContext: boolean;
}): Record<string, string> {
  const def1Vi = opts.trDefs ? '<div class="vie_tran">mà không chú ý đến chi tiết</div>' : '';
  const def2Vi = opts.trDefs ? '<div class="vie_tran">không trang trọng, thoải mái</div>' : '';
  const ex1Vi = opts.trExamples ? '<span class="tgt_sent">Thoáng nhìn qua, mọi thứ có vẻ bình thường.</span>' : '';
  const ex2Vi = opts.trExamples ? '<span class="tgt_sent">Điều đó rõ ràng ngay cả với người quan sát bình thường.</span>' : '';
  const ex3Vi = opts.trExamples ? '<span class="tgt_sent">Anh ấy mặc đồ thoải mái đi ăn tối.</span>' : '';
  const ctxVi = opts.trContext
    ? '<span class="tgt_sent">Đó chỉ là một nhận xét bâng quơ — tôi không thực sự nghiêm túc đâu.</span>'
    : '';

  const single =
    '<span class="pos">adjective</span>'
    + '<span class="cefr">C1</span>'
    + '<span class="tran"><span class="eng_tran">without paying attention to detail</span></span>'
    + def1Vi
    + '<ul class="sents">'
    + `<li class="sent"><span class="eng_sent">At a casual glance, everything seemed normal.</span>${ex1Vi}</li>`
    + `<li class="sent"><span class="eng_sent">It's obvious even to the casual observer.</span>${ex2Vi}</li>`
    + '</ul>';

  const second =
    '<span class="pos">adjective</span>'
    + '<span class="cefr">B2</span>'
    + '<span class="tran"><span class="eng_tran">not formal</span></span>'
    + def2Vi
    + '<ul class="sents">'
    + `<li class="sent"><span class="eng_sent">He wore casual clothes to dinner.</span>${ex3Vi}</li>`
    + '</ul>';

  return {
    expression: 'casual',
    reading: 'UK /ˈkæʒuəl/',
    extrainfo: "Oxford Learner's",
    definition: single,
    definitions: `${single}<hr>${second}`,
    sentence: `It was just a <b>casual</b> remark — I wasn't really serious.${ctxVi}`,
    url: 'https://example.com/article',
    audio: AUDIO_ICON_HTML,
  };
}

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

function sanitizeCardHtml(rawHtml: string): string {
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

function lookupFieldValue(fieldExpr: string, fields: Record<string, string>): string {
  const parts = fieldExpr.trim().split(':');
  const fieldName = (parts[parts.length - 1] || '').trim();
  return fields[fieldName] ?? '';
}

/**
 * Renders basic Anki Mustache templates (`{{Field}}`, `{{#Field}}`, `{{^Field}}`,
 * `{{FrontSide}}`, and filter prefixes like `{{text:Field}}`) with safe HTML sanitization.
 */
export function renderAnkiTemplate(
  template: string,
  fields: Record<string, string>,
  frontSideHtml = '',
): string {
  let out = template;

  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    out = out.replace(/\{\{([#^])([^{}]+?)\}\}([\s\S]*?)\{\{\/\2\}\}/g, (_full, sigil: string, expr: string, body: string) => {
      changed = true;
      const val = lookupFieldValue(expr, fields).trim();
      const nonEmpty = val.length > 0;
      if (sigil === '#') return nonEmpty ? body : '';
      return nonEmpty ? '' : body;
    });
    if (!changed) break;
  }

  out = out.replace(/\{\{([^{}]+?)\}\}/g, (_full, expr: string) => {
    const trimmed = expr.trim();
    if (trimmed === 'FrontSide') return frontSideHtml;
    if (trimmed.startsWith('type:') || trimmed === 'Tags' || trimmed === 'Deck' || trimmed === 'Type') {
      return '';
    }
    return lookupFieldValue(trimmed, fields);
  });

  return sanitizeCardHtml(out);
}

function buildMappedFields(options: ODHOptions): Record<string, string> {
  const master = options.autoTranslateVi !== false;
  const samples = buildSampleValues({
    trDefs: master && options.translateDefinitions !== false,
    trExamples: master && options.translateExamples !== false,
    trContext: master && options.translateContext !== false,
  });
  const mapped: Record<string, string> = {};
  for (const key of ['expression', 'reading', 'extrainfo', 'definition', 'definitions', 'sentence', 'url', 'audio'] as const) {
    const target = String(options[key] ?? '').trim();
    if (!target) continue;
    mapped[target] = samples[key];
  }
  return mapped;
}

const PREVIEW_BASE_CSS = `
  :host { display: block; }
  .preview-frame {
    font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    overflow: hidden;
  }
  .folio-audio-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: 999px;
    color: var(--folio-accent, #9bc5e8);
    background: var(--folio-sent-bg, rgba(127, 167, 206, 0.14));
    border: 1px solid var(--folio-border, rgba(127, 167, 206, 0.35));
    vertical-align: middle;
    cursor: pointer;
    transition: transform 140ms ease, border-color 140ms ease;
  }
  .folio-audio-btn:hover {
    border-color: var(--folio-accent, #9bc5e8);
    transform: scale(1.04);
  }
  .fallback-empty {
    color: var(--folio-muted, #8b949e);
    font-size: 13px;
    text-align: center;
    padding: 18px 0;
  }
`;

interface AnkiCardPreviewProps {
  options: ODHOptions;
  status: AnkiStatus;
  updateLayout: boolean;
  refreshToken?: number;
}

export function AnkiCardPreview({
  options,
  status,
  updateLayout,
  refreshToken = 0,
}: AnkiCardPreviewProps) {
  const [side, setSide] = useState<'front' | 'back'>('back');
  const [simDark, setSimDark] = useState(true);
  const [previewData, setPreviewData] = useState<AnkiModelPreview | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<ShadowRoot | null>(null);

  const themeConfig = useMemo(() => normalizeCardTheme(options.cardTheme), [options.cardTheme]);
  const generatedCss = useMemo(() => buildCardCss(themeConfig), [themeConfig]);
  const generatedTemplates = useMemo(
    () =>
      buildCardTemplates(themeConfig, {
        expression: String(options.expression ?? ''),
        reading: String(options.reading ?? ''),
        audio: String(options.audio ?? ''),
        definition: String(options.definition || options.definitions || ''),
        sentence: String(options.sentence ?? ''),
        extrainfo: String(options.extrainfo ?? ''),
        url: String(options.url ?? ''),
      }),
    [themeConfig, options.expression, options.reading, options.audio, options.definition, options.definitions, options.sentence, options.extrainfo, options.url],
  );

  useEffect(() => {
    let active = true;
    if (status !== 'connected' || !options.typename) {
      setPreviewData(null);
      return;
    }
    void optionsClient.getModelPreview(options.typename).then(
      (data) => {
        if (!active) return;
        setPreviewData(data && data.modelName === options.typename ? data : null);
      },
      () => {
        if (active) setPreviewData(null);
      },
    );
    return () => {
      active = false;
    };
  }, [status, options.typename, refreshToken]);

  const mappedFields = useMemo(() => buildMappedFields(options), [options]);

  const renderedHtml = useMemo(() => {
    if (updateLayout || !previewData) {
      if (Object.keys(mappedFields).length === 0) {
        return '<div class="fallback-empty">No fields mapped yet.</div>';
      }
      const frontHtml = renderAnkiTemplate(generatedTemplates.front, mappedFields);
      if (side === 'front') return frontHtml;
      return renderAnkiTemplate(generatedTemplates.back, mappedFields, frontHtml);
    }

    const frontHtml = renderAnkiTemplate(previewData.front, mappedFields);
    if (side === 'front') return frontHtml;
    return renderAnkiTemplate(previewData.back, mappedFields, frontHtml);
  }, [updateLayout, previewData, mappedFields, generatedTemplates, side]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!shadowRef.current) {
      shadowRef.current = host.attachShadow({ mode: 'open' });
    }
    const shadow = shadowRef.current;
    shadow.innerHTML = '';

    const exportStyle = document.createElement('style');
    exportStyle.textContent = extractCssBody(DICT_EXPORT_CSS);
    shadow.appendChild(exportStyle);

    const themeStyle = document.createElement('style');
    themeStyle.textContent = generatedCss;
    shadow.appendChild(themeStyle);

    const baseStyle = document.createElement('style');
    baseStyle.textContent = PREVIEW_BASE_CSS;
    shadow.appendChild(baseStyle);

    const wrapper = document.createElement('div');
    const modeClass = themeConfig.preset === 'auto'
      ? (simDark ? 'nightMode' : 'folio-force-light')
      : '';
    wrapper.className = `preview-frame card ${modeClass}`.trim();
    wrapper.innerHTML = renderedHtml;
    shadow.appendChild(wrapper);
  }, [generatedCss, themeConfig.preset, simDark, renderedHtml]);

  const SimIcon = simDark ? IconMoon : IconSun;

  return (
    <section class={styles.card}>
      <div class={styles.previewHeader}>
        <div class={styles.previewTitleRow}>
          <h2 class={styles.cardTitle}>{t('ankiPreviewTitle')}</h2>
          <StatusBadge tone={previewData ? 'neutral' : 'warn'}>
            {previewData ? previewData.modelName : t('ankiPreviewFallback')}
          </StatusBadge>
        </div>
        <div class={styles.previewHeaderRight}>
          {themeConfig.preset === 'auto' && (
            <button
              type="button"
              class={styles.iconActionBtn}
              aria-label={t('cardThemeSimToggle')}
              title={t('cardThemeSimToggle')}
              onClick={() => setSimDark((d) => !d)}
            >
              <SimIcon size={14} />
            </button>
          )}
          <div class={styles.segTrack} role="group" aria-label={t('ankiPreviewTitle')}>
            <button
              type="button"
              class={styles.segItem}
              aria-pressed={side === 'front'}
              onClick={() => setSide('front')}
            >
              {t('ankiPreviewFront')}
            </button>
            <button
              type="button"
              class={styles.segItem}
              aria-pressed={side === 'back'}
              onClick={() => setSide('back')}
            >
              {t('ankiPreviewBack')}
            </button>
          </div>
        </div>
      </div>

      <div class={styles.previewBody}>
        <div ref={hostRef} class={styles.previewHost} data-testid="anki-card-preview" />
      </div>
    </section>
  );
}
