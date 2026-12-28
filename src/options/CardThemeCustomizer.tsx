import { useState } from 'preact/hooks';
import {
  type BackBlockId,
  buildCardCss,
  CARD_THEME_PRESETS,
  type CardLayoutPreset,
  type CardSurfaceStyle,
  type CardThemeConfig,
  type CardThemePalette,
  type CardThemePreset,
  DEFAULT_CARD_THEME_CONFIG,
  type FrontBlockId,
  LAYOUT_PRESET_DEFAULTS,
  moveOrderItem,
} from '../shared/cardTheme';
import { Button, ToggleSwitch } from '../shared/components';
import { t } from '../shared/i18n';
import { IconLoader } from '../shared/icons';
import type { AnkiStatus } from './AnkiSection';
import styles from './options.module.css';

interface CardThemeCustomizerProps {
  config: CardThemeConfig;
  modelName: string;
  status: AnkiStatus;
  updateLayout: boolean;
  hasBackup: boolean;
  applying: boolean;
  notice: { tone: 'ok' | 'error'; text: string } | null;
  onChange: (next: CardThemeConfig) => void;
  onUpdateLayoutChange: (checked: boolean) => void;
  onApplyToAnki: () => void;
  onRestoreBackup: () => void;
}

type StudioTab = 'theme' | 'layout' | 'style';

const PRESET_LIST: Array<{
  id: Exclude<CardThemePreset, 'custom'>;
  labelKey: string;
  bg: string;
  surface: string;
  accent: string;
}> = [
  { id: 'auto', labelKey: 'cardThemeAuto', bg: 'linear-gradient(135deg, #f5f1ea 50%, #191715 50%)', surface: '#ffffff', accent: '#7fa7ce' },
  { id: 'charcoal', labelKey: 'cardThemeCharcoal', bg: '#191715', surface: '#221f1c', accent: '#7fa7ce' },
  { id: 'midnight', labelKey: 'cardThemeMidnight', bg: '#0d1117', surface: '#161b22', accent: '#7fa7ce' },
  { id: 'nord', labelKey: 'cardThemeNord', bg: '#242933', surface: '#2e3440', accent: '#88c0d0' },
  { id: 'forest', labelKey: 'cardThemeForest', bg: '#141b17', surface: '#1d2621', accent: '#7ab896' },
  { id: 'paper', labelKey: 'cardThemePaper', bg: '#f5f1ea', surface: '#fffdf9', accent: '#224b70' },
  { id: 'sepia', labelKey: 'cardThemeSepia', bg: '#f3ead5', surface: '#fbf6ea', accent: '#854d27' },
  { id: 'snow', labelKey: 'cardThemeSnow', bg: '#f4f6f9', surface: '#ffffff', accent: '#2563eb' },
];

const LAYOUT_LIST: Array<{ id: CardLayoutPreset; labelKey: string; descKey: string }> = [
  { id: 'classic', labelKey: 'layoutClassic', descKey: 'layoutClassicDesc' },
  { id: 'inline', labelKey: 'layoutInline', descKey: 'layoutInlineDesc' },
  { id: 'context', labelKey: 'layoutContext', descKey: 'layoutContextDesc' },
  { id: 'minimal', labelKey: 'layoutMinimal', descKey: 'layoutMinimalDesc' },
];

const SURFACE_LIST: Array<{ id: CardSurfaceStyle; labelKey: string }> = [
  { id: 'carded', labelKey: 'surfaceCarded' },
  { id: 'editorial', labelKey: 'surfaceEditorial' },
  { id: 'crisp', labelKey: 'surfaceCrisp' },
  { id: 'soft', labelKey: 'surfaceSoft' },
  { id: 'terminal', labelKey: 'surfaceTerminal' },
];

const COLOR_FIELDS: Array<{ key: keyof CardThemePalette; labelKey: string }> = [
  { key: 'cardBg', labelKey: 'cardColorBg' },
  { key: 'surfaceBg', labelKey: 'cardColorSurface' },
  { key: 'border', labelKey: 'cardColorBorder' },
  { key: 'textPrimary', labelKey: 'cardColorText' },
  { key: 'accent', labelKey: 'cardColorAccent' },
  { key: 'translationColor', labelKey: 'cardColorTranslation' },
];

const FRONT_BLOCK_LABELS: Record<FrontBlockId, string> = {
  expression: 'lblExpression',
  reading: 'lblReading',
  audio: 'lblAudio',
  sentence: 'lblSentence',
};

const BACK_BLOCK_LABELS: Record<BackBlockId, string> = {
  definition: 'lblDefinition',
  sentence: 'lblSentence',
  extrainfo: 'lblExtrainfo',
  url: 'lblUrl',
};

export function CardThemeCustomizer({
  config,
  modelName,
  status,
  updateLayout,
  hasBackup,
  applying,
  notice,
  onChange,
  onUpdateLayoutChange,
  onApplyToAnki,
  onRestoreBackup,
}: CardThemeCustomizerProps) {
  const [tab, setTab] = useState<StudioTab>('theme');
  const [copied, setCopied] = useState(false);

  const selectPreset = (preset: Exclude<CardThemePreset, 'custom'>) => {
    const palette = preset === 'auto' ? CARD_THEME_PRESETS.charcoal : CARD_THEME_PRESETS[preset];
    onChange({ ...config, preset, ...palette });
  };

  const selectLayout = (layout: CardLayoutPreset) => {
    onChange({ ...config, ...LAYOUT_PRESET_DEFAULTS[layout] });
  };

  const setColor = (key: keyof CardThemePalette, value: string) => {
    onChange({ ...config, preset: 'custom', [key]: value });
  };

  const resetTheme = () => {
    onChange({ ...DEFAULT_CARD_THEME_CONFIG });
  };

  const copyCss = async () => {
    try {
      await navigator.clipboard.writeText(buildCardCss(config));
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Ignore clipboard failures in restricted environments.
    }
  };

  const isFrontVisible = (id: FrontBlockId): boolean => {
    if (id === 'expression') return true;
    if (id === 'reading') return config.showIpaOnFront;
    if (id === 'audio') return config.showAudioOnFront;
    return config.showSentenceOnFront;
  };

  const toggleFrontVisible = (id: FrontBlockId, checked: boolean) => {
    if (id === 'expression') return;
    if (id === 'reading') onChange({ ...config, showIpaOnFront: checked });
    else if (id === 'audio') onChange({ ...config, showAudioOnFront: checked });
    else onChange({ ...config, showSentenceOnFront: checked });
  };

  const isBackVisible = (id: BackBlockId): boolean => {
    if (id === 'extrainfo') return config.showExtra;
    if (id === 'url') return config.showUrl;
    return true;
  };

  const toggleBackVisible = (id: BackBlockId, checked: boolean) => {
    if (id === 'extrainfo') onChange({ ...config, showExtra: checked });
    else if (id === 'url') onChange({ ...config, showUrl: checked });
  };

  return (
    <section class={styles.card}>
      <div class={styles.previewHeader}>
        <div class={styles.segTrack} role="tablist" aria-label={t('cardThemeTitle')}>
          <button
            type="button"
            role="tab"
            class={styles.segItem}
            aria-selected={tab === 'theme'}
            aria-pressed={tab === 'theme'}
            onClick={() => setTab('theme')}
          >
            {t('studioTabTheme')}
          </button>
          <button
            type="button"
            role="tab"
            class={styles.segItem}
            aria-selected={tab === 'layout'}
            aria-pressed={tab === 'layout'}
            onClick={() => setTab('layout')}
          >
            {t('studioTabLayout')}
          </button>
          <button
            type="button"
            role="tab"
            class={styles.segItem}
            aria-selected={tab === 'style'}
            aria-pressed={tab === 'style'}
            onClick={() => setTab('style')}
          >
            {t('studioTabStyle')}
          </button>
        </div>

        <label class={styles.inlineLayoutToggle}>
          <span class={styles.colorLabel}>{t('cardThemeUpdateLayout')}</span>
          <ToggleSwitch
            checked={updateLayout}
            label={t('cardThemeUpdateLayout')}
            onChange={onUpdateLayoutChange}
          />
        </label>
      </div>

      <div class={styles.themePanel}>

      {tab === 'theme' && (
        <div class={styles.studioSection}>
          <div class={styles.swatchGrid} role="group" aria-label={t('cardThemeTitle')}>
            {PRESET_LIST.map((item) => (
              <button
                key={item.id}
                type="button"
                class={styles.swatchCard}
                aria-pressed={config.preset === item.id}
                onClick={() => selectPreset(item.id)}
              >
                <span class={styles.swatchMini} style={{ background: item.bg }} aria-hidden="true">
                  <span
                    class={styles.swatchMiniCard}
                    style={{ background: item.id === 'auto' ? 'rgba(255,255,255,0.22)' : item.surface }}
                  />
                  <span class={styles.swatchMiniAccent} style={{ background: item.accent }} />
                </span>
                <span class={styles.swatchLabel}>{t(item.labelKey)}</span>
              </button>
            ))}
          </div>

          <div class={styles.colorGrid}>
            {COLOR_FIELDS.map((item) => (
              <label key={item.key} class={styles.colorField}>
                <input
                  type="color"
                  class={styles.colorInput}
                  value={config[item.key]}
                  aria-label={t(item.labelKey)}
                  onInput={(e) => setColor(item.key, (e.currentTarget as HTMLInputElement).value)}
                />
                <span class={styles.colorLabel}>{t(item.labelKey)}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {tab === 'layout' && (
        <div class={styles.studioSection}>
          <div class={styles.layoutGrid} role="group" aria-label={t('studioTabLayout')}>
            {LAYOUT_LIST.map((item) => (
              <button
                key={item.id}
                type="button"
                class={styles.layoutCard}
                aria-pressed={config.layout === item.id}
                onClick={() => selectLayout(item.id)}
              >
                <span class={styles.layoutCardTitle}>{t(item.labelKey)}</span>
                <span class={styles.layoutCardDesc}>{t(item.descKey)}</span>
              </button>
            ))}
          </div>

          <div class={styles.themeTopRow}>
            <div class={styles.segTrack} role="group" aria-label={t('studioSurfaceLabel')}>
              {SURFACE_LIST.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  class={styles.segItem}
                  aria-pressed={config.surfaceStyle === item.id}
                  onClick={() => onChange({ ...config, surfaceStyle: item.id })}
                >
                  {t(item.labelKey)}
                </button>
              ))}
            </div>

            <div class={styles.segTrack} role="group" aria-label={t('studioAlignLabel')}>
              <button
                type="button"
                class={styles.segItem}
                aria-pressed={config.frontAlign === 'center'}
                onClick={() => onChange({ ...config, frontAlign: 'center' })}
              >
                {t('studioAlignCenter')}
              </button>
              <button
                type="button"
                class={styles.segItem}
                aria-pressed={config.frontAlign === 'left'}
                onClick={() => onChange({ ...config, frontAlign: 'left' })}
              >
                {t('studioAlignLeft')}
              </button>
            </div>
          </div>

          <div class={styles.arrangeGrid}>
            <div class={styles.orderBox}>
              <div class={styles.orderTitle}>{t('ankiPreviewFront')}</div>
              {config.frontOrder.map((blockId, idx) => (
                <div key={blockId} class={styles.orderRow}>
                  <span class={styles.orderName}>{t(FRONT_BLOCK_LABELS[blockId])}</span>
                  <div class={styles.orderActions}>
                    <button
                      type="button"
                      class={styles.orderBtn}
                      disabled={idx === 0 || config.layout === 'inline'}
                      aria-label={`Move ${blockId} up`}
                      onClick={() => onChange({ ...config, frontOrder: moveOrderItem(config.frontOrder, blockId, -1) })}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      class={styles.orderBtn}
                      disabled={idx === config.frontOrder.length - 1 || config.layout === 'inline'}
                      aria-label={`Move ${blockId} down`}
                      onClick={() => onChange({ ...config, frontOrder: moveOrderItem(config.frontOrder, blockId, 1) })}
                    >
                      ↓
                    </button>
                    <ToggleSwitch
                      checked={isFrontVisible(blockId)}
                      disabled={blockId === 'expression'}
                      label={t(FRONT_BLOCK_LABELS[blockId])}
                      onChange={(checked) => toggleFrontVisible(blockId, checked)}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div class={styles.orderBox}>
              <div class={styles.orderTitle}>{t('ankiPreviewBack')}</div>
              {config.backOrder.map((blockId, idx) => {
                const toggleable = blockId === 'extrainfo' || blockId === 'url';
                return (
                  <div key={blockId} class={styles.orderRow}>
                    <span class={styles.orderName}>{t(BACK_BLOCK_LABELS[blockId])}</span>
                    <div class={styles.orderActions}>
                      <button
                        type="button"
                        class={styles.orderBtn}
                        disabled={idx === 0}
                        aria-label={`Move ${blockId} up`}
                        onClick={() => onChange({ ...config, backOrder: moveOrderItem(config.backOrder, blockId, -1) })}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        class={styles.orderBtn}
                        disabled={idx === config.backOrder.length - 1}
                        aria-label={`Move ${blockId} down`}
                        onClick={() => onChange({ ...config, backOrder: moveOrderItem(config.backOrder, blockId, 1) })}
                      >
                        ↓
                      </button>
                      <ToggleSwitch
                        checked={isBackVisible(blockId)}
                        disabled={!toggleable}
                        label={t(BACK_BLOCK_LABELS[blockId])}
                        onChange={(checked) => toggleBackVisible(blockId, checked)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'style' && (
        <div class={styles.studioSection}>
          <div class={styles.sliderGrid}>
            <div class={styles.sliderField}>
              <span class={styles.sliderMeta}>
                <span>{t('cardThemeFont')}</span>
              </span>
              <div class={styles.segTrack}>
                <button
                  type="button"
                  class={styles.segItem}
                  aria-pressed={config.fontFamily === 'sans'}
                  onClick={() => onChange({ ...config, fontFamily: 'sans' })}
                >
                  Sans
                </button>
                <button
                  type="button"
                  class={styles.segItem}
                  aria-pressed={config.fontFamily === 'serif'}
                  onClick={() => onChange({ ...config, fontFamily: 'serif' })}
                >
                  Serif
                </button>
              </div>
            </div>

            <div class={styles.sliderField}>
              <span class={styles.sliderMeta}>
                <span>{t('studioIpaFont')}</span>
              </span>
              <div class={styles.segTrack}>
                <button
                  type="button"
                  class={styles.segItem}
                  aria-pressed={config.ipaFont === 'same'}
                  onClick={() => onChange({ ...config, ipaFont: 'same' })}
                >
                  Match
                </button>
                <button
                  type="button"
                  class={styles.segItem}
                  aria-pressed={config.ipaFont === 'mono'}
                  onClick={() => onChange({ ...config, ipaFont: 'mono' })}
                >
                  Mono
                </button>
              </div>
            </div>

            <label class={styles.sliderField}>
              <span class={styles.sliderMeta}>
                <span>{t('cardThemeFontSize')}</span>
                <span>{config.fontSize}px</span>
              </span>
              <input
                type="range"
                min="13"
                max="19"
                step="1"
                value={config.fontSize}
                onInput={(e) => onChange({ ...config, fontSize: Number((e.currentTarget as HTMLInputElement).value) })}
              />
            </label>

            <label class={styles.sliderField}>
              <span class={styles.sliderMeta}>
                <span>{t('cardThemeLineHeight')}</span>
                <span>{config.lineHeight.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min="1.35"
                max="1.9"
                step="0.05"
                value={config.lineHeight}
                onInput={(e) => onChange({ ...config, lineHeight: Number((e.currentTarget as HTMLInputElement).value) })}
              />
            </label>

            <label class={styles.sliderField}>
              <span class={styles.sliderMeta}>
                <span>{t('cardThemeRadius')}</span>
                <span>{config.radius}px</span>
              </span>
              <input
                type="range"
                min="0"
                max="20"
                step="1"
                value={config.radius}
                onInput={(e) => onChange({ ...config, radius: Number((e.currentTarget as HTMLInputElement).value) })}
              />
            </label>

            <div class={styles.miniToggleRow} style={{ alignSelf: 'end', paddingBottom: '4px' }}>
              <span>{t('cardThemeBlurVi')}</span>
              <ToggleSwitch
                checked={config.blurTranslation}
                label={t('cardThemeBlurVi')}
                onChange={(checked) => onChange({ ...config, blurTranslation: checked })}
              />
            </div>
          </div>

          <label class={styles.sliderField}>
            <span class={styles.sliderMeta}>
              <span>{t('studioCustomCss')}</span>
            </span>
            <textarea
              class={styles.customCssArea}
              rows={3}
              value={config.customCss}
              placeholder=".word { letter-spacing: 0.01em; }"
              onInput={(e) => onChange({ ...config, customCss: (e.currentTarget as HTMLTextAreaElement).value })}
            />
          </label>
        </div>
      )}

      <div class={styles.themeActionRow}>
        <div class={styles.themeActionLeft}>
          <Button size="small" variant="ghost" onClick={resetTheme}>
            {t('cardThemeReset')}
          </Button>
          <Button size="small" variant="ghost" onClick={() => void copyCss()}>
            {copied ? t('studioCopied') : t('studioCopyCss')}
          </Button>
          {hasBackup && (
            <Button
              size="small"
              variant="ghost"
              disabled={status !== 'connected' || applying}
              onClick={onRestoreBackup}
            >
              {t('cardThemeRestore')}
            </Button>
          )}
        </div>
        <Button
          size="small"
          variant="primary"
          disabled={status !== 'connected' || !modelName || applying}
          onClick={onApplyToAnki}
        >
          {applying && <IconLoader size={13} class={styles.spin} />}
          <span>{t('cardThemeApplyAnki')}</span>
        </Button>
      </div>

      {notice && (
        <div
          class={`${styles.callout} ${notice.tone === 'ok' ? styles.calloutNeutral : ''}`}
          role="status"
          style={{ marginTop: 0 }}
        >
          <span>{notice.text}</span>
        </div>
      )}
      </div>
    </section>
  );
}
