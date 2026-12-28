export type CardThemePreset =
  | 'auto'
  | 'charcoal'
  | 'midnight'
  | 'nord'
  | 'forest'
  | 'paper'
  | 'sepia'
  | 'snow'
  | 'custom';

export type CardThemeFont = 'sans' | 'serif';
export type CardIpaFont = 'same' | 'mono';
export type CardLayoutPreset = 'classic' | 'inline' | 'context' | 'minimal';
export type CardSurfaceStyle = 'carded' | 'editorial' | 'crisp' | 'soft' | 'terminal';
export type CardAlign = 'center' | 'left';
export type FrontBlockId = 'expression' | 'reading' | 'audio' | 'sentence';
export type BackBlockId = 'definition' | 'sentence' | 'extrainfo' | 'url';

export interface CardThemePalette {
  cardBg: string;
  surfaceBg: string;
  border: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  translationColor: string;
  exampleBg: string;
  badgePosBg: string;
}

export interface CardThemeConfig extends CardThemePalette {
  preset: CardThemePreset;
  layout: CardLayoutPreset;
  surfaceStyle: CardSurfaceStyle;
  frontAlign: CardAlign;
  frontOrder: FrontBlockId[];
  backOrder: BackBlockId[];
  fontFamily: CardThemeFont;
  ipaFont: CardIpaFont;
  fontSize: number;
  lineHeight: number;
  radius: number;
  blurTranslation: boolean;
  showIpaOnFront: boolean;
  showAudioOnFront: boolean;
  showSentenceOnFront: boolean;
  showExtra: boolean;
  showUrl: boolean;
  customCss: string;
}

export interface CardTemplateFields {
  expression: string;
  reading: string;
  audio: string;
  definition: string;
  sentence: string;
  extrainfo: string;
  url: string;
}

export const DEFAULT_FRONT_ORDER: readonly FrontBlockId[] = ['expression', 'reading', 'audio', 'sentence'];
export const DEFAULT_BACK_ORDER: readonly BackBlockId[] = ['definition', 'sentence', 'extrainfo', 'url'];

export const CARD_THEME_PRESETS: Record<Exclude<CardThemePreset, 'auto' | 'custom'>, CardThemePalette> = {
  charcoal: {
    cardBg: '#191715',
    surfaceBg: '#221f1c',
    border: '#3a342e',
    textPrimary: '#efeae0',
    textMuted: '#a69d90',
    accent: '#7fa7ce',
    translationColor: '#87d4a5',
    exampleBg: '#282420',
    badgePosBg: '#2f5e89',
  },
  midnight: {
    cardBg: '#0d1117',
    surfaceBg: '#161b22',
    border: '#30363d',
    textPrimary: '#f0f4f8',
    textMuted: '#9eaab8',
    accent: '#7fa7ce',
    translationColor: '#87d4a5',
    exampleBg: '#1c222b',
    badgePosBg: '#2f5e89',
  },
  nord: {
    cardBg: '#242933',
    surfaceBg: '#2e3440',
    border: '#434c5e',
    textPrimary: '#eceff4',
    textMuted: '#aeb7c7',
    accent: '#88c0d0',
    translationColor: '#a3be8c',
    exampleBg: '#353c4a',
    badgePosBg: '#4c6a8a',
  },
  forest: {
    cardBg: '#141b17',
    surfaceBg: '#1d2621',
    border: '#314038',
    textPrimary: '#e9efe9',
    textMuted: '#9eb0a5',
    accent: '#7ab896',
    translationColor: '#b8dc9f',
    exampleBg: '#243029',
    badgePosBg: '#2f5e4c',
  },
  paper: {
    cardBg: '#f5f1ea',
    surfaceBg: '#fffdf9',
    border: '#dfd7cb',
    textPrimary: '#1f2428',
    textMuted: '#5e6670',
    accent: '#224b70',
    translationColor: '#1f6a43',
    exampleBg: '#efe9df',
    badgePosBg: '#26537a',
  },
  sepia: {
    cardBg: '#f3ead5',
    surfaceBg: '#fbf6ea',
    border: '#d9ccb2',
    textPrimary: '#362d22',
    textMuted: '#6d5e4b',
    accent: '#854d27',
    translationColor: '#376641',
    exampleBg: '#ece1c8',
    badgePosBg: '#6e492c',
  },
  snow: {
    cardBg: '#f4f6f9',
    surfaceBg: '#ffffff',
    border: '#dde2e8',
    textPrimary: '#111827',
    textMuted: '#5f6b7a',
    accent: '#2563eb',
    translationColor: '#15803d',
    exampleBg: '#f1f5f9',
    badgePosBg: '#1d4ed8',
  },
};

export const LAYOUT_PRESET_DEFAULTS: Record<
  CardLayoutPreset,
  Pick<CardThemeConfig, 'layout' | 'frontAlign' | 'frontOrder' | 'backOrder' | 'showIpaOnFront' | 'showAudioOnFront' | 'showSentenceOnFront' | 'showExtra' | 'showUrl'>
> = {
  classic: {
    layout: 'classic',
    frontAlign: 'center',
    frontOrder: ['expression', 'reading', 'audio', 'sentence'],
    backOrder: ['definition', 'sentence', 'extrainfo', 'url'],
    showIpaOnFront: true,
    showAudioOnFront: true,
    showSentenceOnFront: false,
    showExtra: false,
    showUrl: false,
  },
  inline: {
    layout: 'inline',
    frontAlign: 'left',
    frontOrder: ['expression', 'reading', 'audio', 'sentence'],
    backOrder: ['definition', 'sentence', 'extrainfo', 'url'],
    showIpaOnFront: true,
    showAudioOnFront: true,
    showSentenceOnFront: false,
    showExtra: false,
    showUrl: false,
  },
  context: {
    layout: 'context',
    frontAlign: 'left',
    frontOrder: ['sentence', 'expression', 'reading', 'audio'],
    backOrder: ['definition', 'sentence', 'extrainfo', 'url'],
    showIpaOnFront: false,
    showAudioOnFront: true,
    showSentenceOnFront: true,
    showExtra: false,
    showUrl: false,
  },
  minimal: {
    layout: 'minimal',
    frontAlign: 'center',
    frontOrder: ['expression', 'reading', 'audio', 'sentence'],
    backOrder: ['definition', 'sentence', 'extrainfo', 'url'],
    showIpaOnFront: false,
    showAudioOnFront: false,
    showSentenceOnFront: false,
    showExtra: false,
    showUrl: false,
  },
};

export const DEFAULT_CARD_THEME_CONFIG: CardThemeConfig = {
  preset: 'paper',
  ...CARD_THEME_PRESETS.paper,
  ...LAYOUT_PRESET_DEFAULTS.classic,
  surfaceStyle: 'soft',
  fontFamily: 'sans',
  ipaFont: 'same',
  fontSize: 15,
  lineHeight: 1.6,
  radius: 10,
  blurTranslation: false,
  customCss: '',
};

export type PopupThemePreset = CardThemePreset | 'card';

export interface PopupThemeConfig extends CardThemePalette {
  preset: PopupThemePreset;
  surfaceStyle: CardSurfaceStyle;
  fontFamily: CardThemeFont;
  radius: number;
  blurTranslation: boolean;
}

const VALID_POPUP_PRESETS = new Set<PopupThemePreset>([
  'auto', 'card', 'charcoal', 'midnight', 'nord', 'forest', 'paper', 'sepia', 'snow', 'custom',
]);

export const DEFAULT_POPUP_THEME_CONFIG: PopupThemeConfig = {
  preset: 'auto',
  ...CARD_THEME_PRESETS.paper,
  surfaceStyle: 'carded',
  fontFamily: 'sans',
  radius: 10,
  blurTranslation: false,
};

export function normalizePopupTheme(raw?: Partial<PopupThemeConfig> | null): PopupThemeConfig {
  const src = raw && typeof raw === 'object' ? raw : {};
  const presetCandidate = typeof src.preset === 'string' ? (src.preset as PopupThemePreset) : 'auto';
  const preset: PopupThemePreset = VALID_POPUP_PRESETS.has(presetCandidate) ? presetCandidate : 'auto';
  const surfaceCandidate = typeof src.surfaceStyle === 'string' ? (src.surfaceStyle as CardSurfaceStyle) : 'carded';
  const surfaceStyle: CardSurfaceStyle = VALID_SURFACES.has(surfaceCandidate) ? surfaceCandidate : 'carded';
  const basePalette = preset !== 'auto' && preset !== 'card' && preset !== 'custom'
    ? CARD_THEME_PRESETS[preset]
    : CARD_THEME_PRESETS.paper;

  return {
    preset,
    surfaceStyle,
    cardBg: pickColor(src.cardBg, basePalette.cardBg),
    surfaceBg: pickColor(src.surfaceBg, basePalette.surfaceBg),
    border: pickColor(src.border, basePalette.border),
    textPrimary: pickColor(src.textPrimary, basePalette.textPrimary),
    textMuted: pickColor(src.textMuted, basePalette.textMuted),
    accent: pickColor(src.accent, basePalette.accent),
    translationColor: pickColor(src.translationColor, basePalette.translationColor),
    exampleBg: pickColor(src.exampleBg, basePalette.exampleBg),
    badgePosBg: pickColor(src.badgePosBg, basePalette.badgePosBg),
    fontFamily: src.fontFamily === 'serif' ? 'serif' : 'sans',
    radius: Math.round(clampNumber(src.radius, 0, 20, DEFAULT_POPUP_THEME_CONFIG.radius)),
    blurTranslation: Boolean(src.blurTranslation),
  };
}

export function resolveEffectivePopupTheme(
  popupTheme?: Partial<PopupThemeConfig> | null,
  cardTheme?: Partial<CardThemeConfig> | null,
): { config: PopupThemeConfig; followsCard: boolean } {
  const normalized = normalizePopupTheme(popupTheme);
  if (normalized.preset !== 'card') {
    return { config: normalized, followsCard: false };
  }
  const card = normalizeCardTheme(cardTheme);
  return {
    followsCard: true,
    config: {
      preset: card.preset,
      cardBg: card.cardBg,
      surfaceBg: card.surfaceBg,
      border: card.border,
      textPrimary: card.textPrimary,
      textMuted: card.textMuted,
      accent: card.accent,
      translationColor: card.translationColor,
      exampleBg: card.exampleBg,
      badgePosBg: card.badgePosBg,
      surfaceStyle: card.surfaceStyle,
      fontFamily: card.fontFamily,
      radius: card.radius,
      blurTranslation: card.blurTranslation,
    },
  };
}

export function resolvePopupThemeMode(
  raw: PopupThemeConfig,
  systemResolved: 'light' | 'dark',
): 'light' | 'dark' {
  const c = normalizePopupTheme(raw);
  if (c.preset === 'auto' || c.preset === 'card') return systemResolved;
  return isLightPalette(c) ? 'light' : 'dark';
}

export function buildPopupThemeStyleVars(
  raw: PopupThemeConfig,
  systemResolved: 'light' | 'dark',
): Record<string, string> {
  const c = normalizePopupTheme(raw);
  const effectiveRadius = c.surfaceStyle === 'crisp' || c.surfaceStyle === 'terminal' ? 0 : c.radius;
  const innerRadius = c.surfaceStyle === 'crisp' || c.surfaceStyle === 'terminal'
    ? 0
    : Math.max(0, Math.min(effectiveRadius - 2, 8));
  const fontStack = c.fontFamily === 'serif'
    ? "'Iowan Old Style', 'Palatino Linotype', Georgia, 'Noto Serif', serif"
    : "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

  const shared: Record<string, string> = {
    '--radius-lg': `${effectiveRadius}px`,
    '--radius-md': `${innerRadius}px`,
    '--radius-sm': `${Math.max(0, Math.min(innerRadius - 2, 6))}px`,
    '--font-sans': fontStack,
  };

  if (c.preset === 'auto' || c.preset === 'card') {
    return shared;
  }

  return {
    ...buildCardThemeStyleVars(
      {
        ...DEFAULT_CARD_THEME_CONFIG,
        ...c,
        preset: c.preset,
      },
      systemResolved,
    ),
    ...shared,
  };
}

/**
 * Computes inline CSS custom properties for card-theme previews/surfaces.
 */
export function resolveCardThemePalette(
  raw: CardThemeConfig,
  systemResolved: 'light' | 'dark',
): { palette: CardThemePalette; resolvedMode: 'light' | 'dark' } {
  const c = normalizeCardTheme(raw);
  if (c.preset === 'auto') {
    const mode = systemResolved;
    return {
      palette: mode === 'dark' ? CARD_THEME_PRESETS.charcoal : CARD_THEME_PRESETS.paper,
      resolvedMode: mode,
    };
  }
  const light = isLightPalette(c);
  return { palette: c, resolvedMode: light ? 'light' : 'dark' };
}

export function buildCardThemeStyleVars(
  raw: CardThemeConfig,
  systemResolved: 'light' | 'dark',
): Record<string, string> {
  const c = normalizeCardTheme(raw);
  const { palette: p, resolvedMode } = resolveCardThemePalette(c, systemResolved);
  const light = resolvedMode === 'light';
  const effectiveRadius = c.surfaceStyle === 'crisp' || c.surfaceStyle === 'terminal'
    ? 0
    : c.radius;
  const innerRadius = c.surfaceStyle === 'crisp' || c.surfaceStyle === 'terminal'
    ? 0
    : Math.max(0, Math.min(effectiveRadius - 2, 8));
  const fontStack = c.fontFamily === 'serif'
    ? "'Iowan Old Style', 'Palatino Linotype', Georgia, 'Noto Serif', serif"
    : "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  const ipaFontStack = c.ipaFont === 'mono'
    ? 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
    : fontStack;

  return {
    '--bg-canvas': p.cardBg,
    '--bg-surface': p.surfaceBg,
    '--bg-subtle': p.exampleBg,
    '--border-subtle': p.border,
    '--border-strong': p.border,
    '--text-primary': p.textPrimary,
    '--text-secondary': p.textMuted,
    '--text-muted': p.textMuted,
    '--accent': p.accent,
    '--accent-soft': light ? 'rgba(34, 75, 112, 0.12)' : 'rgba(127, 167, 206, 0.18)',
    '--accent-contrast': light ? '#ffffff' : '#14191f',
    '--radius-lg': `${effectiveRadius}px`,
    '--radius-md': `${innerRadius}px`,
    '--radius-sm': `${Math.max(0, Math.min(innerRadius - 2, 6))}px`,
    '--font-sans': fontStack,
    '--font-ipa': ipaFontStack,
    '--folio-card-bg': p.cardBg,
    '--folio-surface-bg': p.surfaceBg,
    '--folio-border': p.border,
    '--folio-text': p.textPrimary,
    '--folio-muted': p.textMuted,
    '--folio-accent': p.accent,
    '--folio-vi': p.translationColor,
    '--folio-sent-bg': p.exampleBg,
    '--folio-pos-bg': p.badgePosBg,
    '--folio-cefr-bg': light ? '#e1f3e8' : 'rgba(113, 192, 147, 0.2)',
    '--folio-cefr-fg': light ? '#1b5e3c' : '#8ee0ae',
    '--folio-cefr-bd': light ? '#b5dec6' : 'rgba(113, 192, 147, 0.38)',
    '--folio-sign-bg': light ? '#faeed7' : 'rgba(226, 177, 102, 0.2)',
    '--folio-sign-fg': light ? '#7a4b0b' : '#f0ca82',
    '--folio-sign-bd': light ? '#e7cfa0' : 'rgba(226, 177, 102, 0.38)',
    '--folio-tgt-sent': light ? '#2d628a' : '#9ec5e6',
    '--folio-divider': light ? 'rgba(34, 75, 112, 0.14)' : 'rgba(255, 255, 255, 0.1)',
  };
}

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;
const VALID_PRESETS = new Set<CardThemePreset>([
  'auto', 'charcoal', 'midnight', 'nord', 'forest', 'paper', 'sepia', 'snow', 'custom',
]);
const VALID_LAYOUTS = new Set<CardLayoutPreset>(['classic', 'inline', 'context', 'minimal']);
const VALID_SURFACES = new Set<CardSurfaceStyle>(['carded', 'editorial', 'crisp', 'soft', 'terminal']);

function pickColor(val: unknown, fallback: string): string {
  return typeof val === 'string' && HEX_COLOR_RE.test(val.trim()) ? val.trim().toLowerCase() : fallback;
}

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function normalizeOrder<T extends string>(raw: unknown, allowed: readonly T[]): T[] {
  const set = new Set<string>(allowed);
  const out: T[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && set.has(item) && !out.includes(item as T)) {
        out.push(item as T);
      }
    }
  }
  for (const item of allowed) {
    if (!out.includes(item)) out.push(item);
  }
  return out;
}

export function moveOrderItem<T extends string>(order: T[], id: T, delta: -1 | 1): T[] {
  const idx = order.indexOf(id);
  const nextIdx = idx + delta;
  if (idx < 0 || nextIdx < 0 || nextIdx >= order.length) return order;
  const copy = [...order];
  [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
  return copy;
}

export function normalizeCardTheme(raw: unknown): CardThemeConfig {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const presetCandidate = String(src.preset ?? DEFAULT_CARD_THEME_CONFIG.preset) as CardThemePreset;
  const preset: CardThemePreset = VALID_PRESETS.has(presetCandidate) ? presetCandidate : 'paper';
  const basePalette = preset !== 'auto' && preset !== 'custom'
    ? CARD_THEME_PRESETS[preset]
    : CARD_THEME_PRESETS.paper;

  const layoutCandidate = String(src.layout ?? DEFAULT_CARD_THEME_CONFIG.layout) as CardLayoutPreset;
  const layout: CardLayoutPreset = VALID_LAYOUTS.has(layoutCandidate) ? layoutCandidate : 'classic';
  const surfaceCandidate = String(src.surfaceStyle ?? DEFAULT_CARD_THEME_CONFIG.surfaceStyle) as CardSurfaceStyle;
  const surfaceStyle: CardSurfaceStyle = VALID_SURFACES.has(surfaceCandidate) ? surfaceCandidate : 'soft';

  return {
    preset,
    layout,
    surfaceStyle,
    frontAlign: src.frontAlign === 'left' ? 'left' : 'center',
    frontOrder: normalizeOrder(src.frontOrder, DEFAULT_FRONT_ORDER),
    backOrder: normalizeOrder(src.backOrder, DEFAULT_BACK_ORDER),
    cardBg: pickColor(src.cardBg, basePalette.cardBg),
    surfaceBg: pickColor(src.surfaceBg, basePalette.surfaceBg),
    border: pickColor(src.border, basePalette.border),
    textPrimary: pickColor(src.textPrimary, basePalette.textPrimary),
    textMuted: pickColor(src.textMuted, basePalette.textMuted),
    accent: pickColor(src.accent, basePalette.accent),
    translationColor: pickColor(src.translationColor, basePalette.translationColor),
    exampleBg: pickColor(src.exampleBg, basePalette.exampleBg),
    badgePosBg: pickColor(src.badgePosBg, basePalette.badgePosBg),
    fontFamily: src.fontFamily === 'serif' ? 'serif' : 'sans',
    ipaFont: src.ipaFont === 'mono' ? 'mono' : 'same',
    fontSize: Math.round(clampNumber(src.fontSize, 13, 19, DEFAULT_CARD_THEME_CONFIG.fontSize)),
    lineHeight: Math.round(clampNumber(src.lineHeight, 1.35, 1.9, DEFAULT_CARD_THEME_CONFIG.lineHeight) * 20) / 20,
    radius: Math.round(clampNumber(src.radius, 0, 20, DEFAULT_CARD_THEME_CONFIG.radius)),
    blurTranslation: Boolean(src.blurTranslation),
    showIpaOnFront: src.showIpaOnFront !== false,
    showAudioOnFront: src.showAudioOnFront !== false,
    showSentenceOnFront: Boolean(src.showSentenceOnFront),
    showExtra: Boolean(src.showExtra),
    showUrl: Boolean(src.showUrl),
    customCss: typeof src.customCss === 'string' ? src.customCss.slice(0, 4000) : '',
  };
}

function paletteVars(p: CardThemePalette): string {
  return [
    `  --folio-card-bg: ${p.cardBg};`,
    `  --folio-surface-bg: ${p.surfaceBg};`,
    `  --folio-border: ${p.border};`,
    `  --folio-text: ${p.textPrimary};`,
    `  --folio-muted: ${p.textMuted};`,
    `  --folio-accent: ${p.accent};`,
    `  --folio-vi: ${p.translationColor};`,
    `  --folio-sent-bg: ${p.exampleBg};`,
    `  --folio-pos-bg: ${p.badgePosBg};`,
  ].join('\n');
}

function isLightPalette(p: CardThemePalette): boolean {
  const hex = p.cardBg.replace('#', '');
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 140;
}

function badgeVars(light: boolean): string {
  if (light) {
    return [
      '  --folio-cefr-bg: #e1f3e8;',
      '  --folio-cefr-fg: #1b5e3c;',
      '  --folio-cefr-bd: #b5dec6;',
      '  --folio-sign-bg: #faeed7;',
      '  --folio-sign-fg: #7a4b0b;',
      '  --folio-sign-bd: #e7cfa0;',
      '  --folio-tgt-sent: #2d628a;',
      '  --folio-divider: rgba(34, 75, 112, 0.14);',
    ].join('\n');
  }
  return [
    '  --folio-cefr-bg: rgba(113, 192, 147, 0.2);',
    '  --folio-cefr-fg: #8ee0ae;',
    '  --folio-cefr-bd: rgba(113, 192, 147, 0.38);',
    '  --folio-sign-bg: rgba(226, 177, 102, 0.2);',
    '  --folio-sign-fg: #f0ca82;',
    '  --folio-sign-bd: rgba(226, 177, 102, 0.38);',
    '  --folio-tgt-sent: #9ec5e6;',
    '  --folio-divider: rgba(255, 255, 255, 0.1);',
  ].join('\n');
}

/**
 * Single source of truth generating byte-for-byte identical CSS for both the
 * live Options Card Preview and AnkiConnect `updateModelStyling`.
 */
export function buildCardCss(raw: CardThemeConfig): string {
  const c = normalizeCardTheme(raw);
  const fontStack = c.fontFamily === 'serif'
    ? "'Iowan Old Style', 'Palatino Linotype', Georgia, 'Noto Serif', serif"
    : "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif";
  const ipaFontStack = c.ipaFont === 'mono'
    ? "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    : fontStack;
  const effectiveRadius = c.surfaceStyle === 'crisp' || c.surfaceStyle === 'terminal'
    ? 0
    : c.radius;
  const innerRadius = c.surfaceStyle === 'crisp' || c.surfaceStyle === 'terminal'
    ? 0
    : Math.max(0, Math.min(effectiveRadius - 2, 8));

  const rootPalette = c.preset === 'auto' ? CARD_THEME_PRESETS.paper : c;
  const rootLight = isLightPalette(rootPalette);

  const autoDarkBlock = c.preset === 'auto'
    ? `
.nightMode.card, .night_mode.card, .nightMode .card, .night_mode .card, .card.nightMode, .card.night_mode {
${paletteVars(CARD_THEME_PRESETS.charcoal)}
${badgeVars(false)}
}
@media (prefers-color-scheme: dark) {
  .card:not(.folio-force-light) {
${paletteVars(CARD_THEME_PRESETS.charcoal)}
${badgeVars(false)}
  }
}`
    : '';

  const blurCss = c.blurTranslation
    ? `
.card div.vie_tran, .card span.tgt_tran, .card span.tgt_sent, .card span.chn_tran, .card span.chn_sent {
  filter: blur(5px);
  transition: filter 160ms ease;
  cursor: pointer;
}
.card div.vie_tran:hover, .card div.vie_tran:active, .card div.vie_tran:focus,
.card span.tgt_tran:hover, .card span.tgt_tran:active,
.card span.tgt_sent:hover, .card span.tgt_sent:active,
.card span.chn_tran:hover, .card span.chn_tran:active,
.card span.chn_sent:hover, .card span.chn_sent:active,
.card .defbg:active div.vie_tran, .card .defbg:active span.tgt_sent {
  filter: none;
}`
    : '';

  const safeCustomCss = c.customCss.replace(/<\/style/gi, '').trim();
  const customCssBlock = safeCustomCss ? `\n/* custom-css */\n${safeCustomCss}` : '';

  return `/* folio-dynamic-theme */
.card {
${paletteVars(rootPalette)}
${badgeVars(rootLight)}
  font-family: ${fontStack};
  font-size: ${c.fontSize}px;
  line-height: ${c.lineHeight};
  text-align: center;
  color: var(--folio-text);
  background: var(--folio-card-bg);
  padding: 16px;
}
${autoDarkBlock}
.folio-card {
  max-width: 680px;
  margin: 0 auto;
}
.frontbg {
  background: var(--folio-surface-bg);
  border: 1px solid var(--folio-border);
  border-radius: ${effectiveRadius}px;
  color: var(--folio-text);
  padding: 20px 22px;
  margin: 0 auto;
}
.folio-card.align-left .frontbg { text-align: left; }
.folio-card.align-center .frontbg { text-align: center; }
.word { font-size: 1.75em; font-weight: 700; letter-spacing: -0.015em; color: var(--folio-text); line-height: 1.2; }
.ipa { font-family: ${ipaFontStack}; font-size: 0.98em; color: var(--folio-muted); margin-top: 5px; }
.sound { margin-top: 10px; }
.hira { font-size: 0.85em; color: var(--folio-muted); margin-top: 8px; }
.front-sentence {
  margin-top: 12px;
  padding: 10px 14px;
  background: var(--folio-sent-bg);
  border-left: 3px solid var(--folio-accent);
  border-radius: 0 ${innerRadius}px ${innerRadius}px 0;
  font-size: 1.04em;
  line-height: 1.5;
  color: var(--folio-text);
  text-align: left;
}
.backbg {
  background: var(--folio-surface-bg);
  border: 1px solid var(--folio-border);
  border-radius: ${effectiveRadius}px;
  color: var(--folio-text);
  font-size: 1em;
  margin: 12px auto 0;
  padding: 16px 20px;
  text-align: left;
}
.defbg { line-height: ${c.lineHeight}; color: var(--folio-text); }
.sentence {
  font-size: 0.96em;
  margin: 12px 0 0;
  padding: 10px 14px;
  background: var(--folio-sent-bg);
  border: 1px solid var(--folio-border);
  border-left: 3px solid var(--folio-accent);
  border-radius: 0 ${innerRadius}px ${innerRadius}px 0;
  color: var(--folio-text);
  text-align: left;
}
.others {
  margin: 12px 0 0;
  padding: 8px 12px;
  background: var(--folio-sent-bg);
  border: 1px solid var(--folio-border);
  border-radius: ${innerRadius}px;
  font-size: 0.88em;
  color: var(--folio-muted);
  text-align: left;
}
.source {
  margin: 10px 0 0;
  font-size: 0.8em;
  color: var(--folio-muted);
  word-break: break-all;
}
/* Layout: inline header */
.folio-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.folio-head-main { min-width: 0; }
.folio-head-side {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
/* Layout: context quote mark */
.folio-card.layout-context .front-sentence {
  position: relative;
  font-size: 1.18em;
  line-height: 1.55;
  padding: 14px 16px 14px 20px;
}
.folio-card.layout-context .front-sentence::before {
  content: '“';
  position: absolute;
  left: 6px;
  top: -2px;
  font-family: Georgia, serif;
  font-size: 2em;
  line-height: 1;
  color: var(--folio-accent);
  opacity: 0.45;
}
.folio-card.layout-inline .frontbg { padding: 18px 20px; }
.folio-card.layout-inline .backbg { margin-top: 10px; }
.folio-card.layout-minimal .frontbg { padding: 34px 22px; }
.folio-card.layout-minimal .word { font-size: 2.15em; }
.folio-card.layout-minimal .backbg { padding: 14px 18px; }
/* Surface: editorial (print dictionary — zero boxes, rules + serif italic rhythm) */
.folio-card.surface-editorial .frontbg,
.folio-card.surface-editorial .backbg {
  background: transparent;
  border: none;
  border-radius: 0;
  padding: 10px 4px;
}
.folio-card.surface-editorial .word {
  font-family: 'Iowan Old Style', 'Palatino Linotype', Georgia, 'Noto Serif', serif;
  font-size: 2.05em;
  letter-spacing: -0.025em;
}
.folio-card.surface-editorial .frontbg {
  padding-bottom: 14px;
  border-bottom: 2px solid var(--folio-text);
}
.folio-card.surface-editorial .backbg {
  margin-top: 6px;
  padding-top: 16px;
}
.folio-card.surface-editorial .sentence,
.folio-card.surface-editorial .others,
.folio-card.surface-editorial .front-sentence {
  background: transparent;
  border: none;
  border-radius: 0;
  padding: 4px 0 4px 14px;
  border-left: 2px solid var(--folio-accent);
}
.folio-card.surface-editorial .others {
  border-left: 1px solid var(--folio-border);
  font-style: italic;
}
.folio-card.surface-editorial ul.sents {
  background: transparent !important;
  border-left: 2px solid var(--folio-border) !important;
  border-radius: 0 !important;
  padding: 2px 0 2px 14px !important;
}
.folio-card.surface-editorial span.eng_sent {
  font-style: italic !important;
}
.folio-card.surface-editorial span.pos,
.folio-card.surface-editorial span.cefr,
.folio-card.surface-editorial span.signpost {
  background: transparent !important;
  border: none !important;
  padding: 0 !important;
  margin-right: 8px !important;
  color: var(--folio-accent) !important;
  font-variant: small-caps;
  letter-spacing: 0.06em;
  font-size: 0.85em !important;
}
.folio-card.surface-editorial span.cefr { color: var(--folio-vi) !important; }
.folio-card.surface-editorial span.signpost { color: var(--folio-sign-fg) !important; }
/* Surface: crisp (Swiss brutalist — 0px corners, hard offset shadow, uppercase tags) */
.folio-card.surface-crisp .frontbg,
.folio-card.surface-crisp .backbg {
  border: 1.5px solid var(--folio-text);
  border-radius: 0;
  box-shadow: 4px 4px 0 var(--folio-border);
}
.folio-card.surface-crisp .word {
  letter-spacing: -0.03em;
  font-weight: 800;
}
.folio-card.surface-crisp .sentence,
.folio-card.surface-crisp .others,
.folio-card.surface-crisp .front-sentence {
  border: 1px solid var(--folio-border);
  border-left: 4px solid var(--folio-accent);
  border-radius: 0;
}
.folio-card.surface-crisp ul.sents {
  border: 1px solid var(--folio-border) !important;
  border-left: 4px solid var(--folio-accent) !important;
  border-radius: 0 !important;
}
.folio-card.surface-crisp span.pos,
.folio-card.surface-crisp span.cefr,
.folio-card.surface-crisp span.signpost {
  border-radius: 0 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.06em !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
/* Surface: soft (warm pillow — borderless, deep soft lift, rounded pills) */
.folio-card.surface-soft .frontbg,
.folio-card.surface-soft .backbg {
  border: none;
  border-radius: ${effectiveRadius}px;
  padding: 24px 26px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.06);
}
.folio-card.surface-soft .sentence,
.folio-card.surface-soft .others,
.folio-card.surface-soft .front-sentence {
  border: none;
  border-radius: ${innerRadius}px;
  padding: 12px 16px;
}
.folio-card.surface-soft ul.sents {
  border: none !important;
  border-radius: ${innerRadius}px !important;
  padding: 12px 16px !important;
}
.folio-card.surface-soft span.pos,
.folio-card.surface-soft span.cefr,
.folio-card.surface-soft span.signpost {
  border-radius: 999px !important;
  padding: 2px 10px !important;
}
/* Surface: terminal (developer mono — bracketed tags, prompt arrows, dashed rules) */
.folio-card.surface-terminal {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.94em;
}
.folio-card.surface-terminal .frontbg,
.folio-card.surface-terminal .backbg {
  border: 1px dashed var(--folio-border);
  border-left: 3px solid var(--folio-accent);
  border-radius: 0;
  padding: 16px 18px;
}
.folio-card.surface-terminal .word {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 1.55em;
  color: var(--folio-accent);
}
.folio-card.surface-terminal .word::before {
  content: '$ ';
  color: var(--folio-muted);
  font-weight: 400;
}
.folio-card.surface-terminal .sentence,
.folio-card.surface-terminal .others,
.folio-card.surface-terminal .front-sentence {
  border: 1px dashed var(--folio-border);
  border-radius: 0;
  background: transparent;
}
.folio-card.surface-terminal ul.sents {
  background: transparent !important;
  border: 1px dashed var(--folio-border) !important;
  border-radius: 0 !important;
}
.folio-card.surface-terminal li.sent + li.sent {
  border-top: 1px dashed var(--folio-divider) !important;
}
.folio-card.surface-terminal span.eng_sent::before {
  content: '> ';
  color: var(--folio-accent);
}
.folio-card.surface-terminal span.pos,
.folio-card.surface-terminal span.cefr,
.folio-card.surface-terminal span.signpost {
  background: transparent !important;
  border: none !important;
  padding: 0 !important;
  color: var(--folio-accent) !important;
}
.folio-card.surface-terminal span.pos::before,
.folio-card.surface-terminal span.cefr::before,
.folio-card.surface-terminal span.signpost::before { content: '['; color: var(--folio-muted); }
.folio-card.surface-terminal span.pos::after,
.folio-card.surface-terminal span.cefr::after,
.folio-card.surface-terminal span.signpost::after { content: ']'; color: var(--folio-muted); }
.folio-card.surface-terminal span.cefr { color: var(--folio-vi) !important; }
.folio-card.surface-terminal .replay-button,
.folio-card.surface-terminal .folio-audio-btn { border-radius: 0; border-style: dashed; }
.card span.pos {
  display: inline-block !important;
  font-size: 0.78em !important;
  font-weight: 600 !important;
  text-transform: lowercase;
  margin-right: 6px !important;
  padding: 2px 7px !important;
  color: #f6f9fc !important;
  background: var(--folio-pos-bg) !important;
  border-radius: 4px !important;
  vertical-align: 1px;
}
.card span.cefr {
  display: inline-block !important;
  font-size: 0.74em !important;
  font-weight: 700 !important;
  margin-right: 6px !important;
  padding: 1px 6px !important;
  color: var(--folio-cefr-fg) !important;
  background: var(--folio-cefr-bg) !important;
  border: 1px solid var(--folio-cefr-bd) !important;
  border-radius: 4px !important;
  vertical-align: 1px;
}
.card span.signpost {
  display: inline-block !important;
  font-size: 0.74em !important;
  font-weight: 700 !important;
  text-transform: uppercase;
  margin-right: 6px !important;
  padding: 1px 6px !important;
  color: var(--folio-sign-fg) !important;
  background: var(--folio-sign-bg) !important;
  border: 1px solid var(--folio-sign-bd) !important;
  border-radius: 4px !important;
  vertical-align: 1px;
}
.card span.eng_tran { color: var(--folio-text) !important; font-weight: 500; }
.card span.tgt_tran, .card span.chn_tran { color: var(--folio-accent) !important; font-weight: 500; }
.card div.vie_tran {
  margin-top: 6px !important;
  font-size: 0.94em !important;
  line-height: 1.5 !important;
  color: var(--folio-vi) !important;
}
.card ul.sents {
  list-style: none !important;
  margin: 8px 0 0 !important;
  padding: 9px 12px !important;
  background: var(--folio-sent-bg) !important;
  border-left: 3px solid var(--folio-accent) !important;
  border-radius: 0 ${innerRadius}px ${innerRadius}px 0 !important;
  font-size: 0.91em !important;
}
.card li.sent { margin: 0 !important; padding: 1px 0 !important; }
.card li.sent + li.sent {
  margin-top: 7px !important;
  padding-top: 7px !important;
  border-top: 1px solid var(--folio-divider) !important;
}
.card span.eng_sent { display: block !important; color: var(--folio-text) !important; line-height: 1.45 !important; }
.card span.tgt_sent, .card span.chn_sent {
  display: block !important;
  margin-top: 2px !important;
  font-size: 0.93em !important;
  color: var(--folio-tgt-sent) !important;
  line-height: 1.45 !important;
}
.card hr { height: 1px; border: 0; background: var(--folio-border) !important; margin: 12px auto; }
.card a { color: var(--folio-accent); }
.card .replay-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  background: var(--folio-sent-bg);
  border: 1px solid var(--folio-border);
  text-decoration: none;
  vertical-align: middle;
}
.card .replay-button:hover { border-color: var(--folio-accent); }
.card .replay-button svg { width: 16px; height: 16px; }
.card .replay-button svg path { fill: var(--folio-accent); }
.card .replay-button svg circle { stroke: transparent; fill: transparent; }${blurCss}${customCssBlock}
`.trim();
}

const DEFAULT_TEMPLATE_FIELDS: CardTemplateFields = {
  expression: 'Word',
  reading: 'IPA',
  audio: 'Sound',
  definition: 'Definition',
  sentence: 'Sentence(s)',
  extrainfo: 'Extra',
  url: 'URL',
};

function renderHeaderBlock(
  c: CardThemeConfig,
  f: CardTemplateFields,
  isFront: boolean,
): string {
  const showIpa = Boolean(f.reading) && (!isFront || c.showIpaOnFront);
  const showAudio = Boolean(f.audio) && (!isFront || c.showAudioOnFront);
  const showSentence = isFront && Boolean(f.sentence) && c.showSentenceOnFront;

  if (c.layout === 'inline') {
    const sideParts: string[] = [];
    if (showIpa) sideParts.push(`      {{#${f.reading}}}<div class="ipa">{{${f.reading}}}</div>{{/${f.reading}}}`);
    if (showAudio) sideParts.push(`      {{#${f.audio}}}<div class="sound">{{${f.audio}}}</div>{{/${f.audio}}}`);
    const sideHtml = sideParts.length > 0
      ? `\n    <div class="folio-head-side">\n${sideParts.join('\n')}\n    </div>`
      : '';
    const sentHtml = showSentence
      ? `\n  {{#${f.sentence}}}<div class="front-sentence">{{${f.sentence}}}</div>{{/${f.sentence}}}`
      : '';
    return `  <div class="folio-head-row">\n    <div class="folio-head-main"><div class="word">{{${f.expression}}}</div></div>${sideHtml}\n  </div>${sentHtml}`;
  }

  const lines: string[] = [];
  const order: FrontBlockId[] = isFront ? c.frontOrder : ['expression', 'reading', 'audio'];
  for (const block of order) {
    if (block === 'expression') {
      lines.push(`  <div class="word">{{${f.expression}}}</div>`);
    } else if (block === 'reading' && showIpa) {
      lines.push(`  {{#${f.reading}}}<div class="ipa">{{${f.reading}}}</div>{{/${f.reading}}}`);
    } else if (block === 'audio' && showAudio) {
      lines.push(`  {{#${f.audio}}}<div class="sound">{{${f.audio}}}</div>{{/${f.audio}}}`);
    } else if (block === 'sentence' && showSentence) {
      lines.push(`  {{#${f.sentence}}}<div class="front-sentence">{{${f.sentence}}}</div>{{/${f.sentence}}}`);
    }
  }
  return lines.join('\n');
}

/**
 * Generates clean guarded Front/Back Anki Mustache templates wrapped in
 * `.folio-card` layout/surface classes so Anki Desktop, AnkiDroid, and
 * Folio Preview render identically.
 */
export function buildCardTemplates(
  raw: CardThemeConfig,
  fields: Partial<CardTemplateFields> = {},
): { front: string; back: string } {
  const c = normalizeCardTheme(raw);
  const f: CardTemplateFields = {
    expression: (fields.expression || DEFAULT_TEMPLATE_FIELDS.expression).trim(),
    reading: (fields.reading || '').trim(),
    audio: (fields.audio || '').trim(),
    definition: (fields.definition || '').trim(),
    sentence: (fields.sentence || '').trim(),
    extrainfo: (fields.extrainfo || '').trim(),
    url: (fields.url || '').trim(),
  };

  const wrapClass = `folio-card layout-${c.layout} surface-${c.surfaceStyle} align-${c.frontAlign}`;
  const frontHeader = renderHeaderBlock(c, f, true);
  const backHeader = renderHeaderBlock(c, f, false);

  const backBodyLines: string[] = [];
  for (const block of c.backOrder) {
    if (block === 'definition' && f.definition) {
      backBodyLines.push(`  {{#${f.definition}}}<div class="defbg">{{${f.definition}}}</div>{{/${f.definition}}}`);
    } else if (block === 'sentence' && f.sentence) {
      backBodyLines.push(`  {{#${f.sentence}}}<div class="sentence">{{${f.sentence}}}</div>{{/${f.sentence}}}`);
    } else if (block === 'extrainfo' && f.extrainfo && c.showExtra) {
      backBodyLines.push(`  {{#${f.extrainfo}}}<div class="others">{{${f.extrainfo}}}</div>{{/${f.extrainfo}}}`);
    } else if (block === 'url' && f.url && c.showUrl) {
      backBodyLines.push(`  {{#${f.url}}}<div class="source">{{${f.url}}}</div>{{/${f.url}}}`);
    }
  }

  const front = `<div class="${wrapClass}">\n<div class="frontbg">\n${frontHeader}\n</div>\n</div>`;
  const backBody = backBodyLines.length > 0 ? `\n<div class="backbg">\n${backBodyLines.join('\n')}\n</div>` : '';
  const back = `<div class="${wrapClass}">\n<div class="frontbg">\n${backHeader}\n</div>${backBody}\n</div>`;
  return { front, back };
}
