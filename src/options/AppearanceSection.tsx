import {
  CARD_THEME_PRESETS,
  type CardSurfaceStyle,
  type CardThemePalette,
  DEFAULT_POPUP_THEME_CONFIG,
  normalizeCardTheme,
  normalizePopupTheme,
  type PopupThemeConfig,
  type PopupThemePreset,
  resolveEffectivePopupTheme,
} from '../shared/cardTheme';
import { Button, ToggleSwitch } from '../shared/components';
import { t } from '../shared/i18n';
import type { ODHOptions, PopupSize, ThemeMode } from '../shared/types';
import { LookupPopupPreview } from './LookupPopupPreview';
import styles from './options.module.css';

interface AppearanceSectionProps {
  options: ODHOptions;
  onPatch: (patch: Partial<ODHOptions>) => void;
}

const THEMES: Array<{ id: ThemeMode; titleKey: string; descKey: string }> = [
  { id: 'system', titleKey: 'themeSystem', descKey: 'themeSystemDesc' },
  { id: 'light', titleKey: 'themeLight', descKey: 'themeLightDesc' },
  { id: 'dark', titleKey: 'themeDark', descKey: 'themeDarkDesc' },
];

const SIZES: Array<{ id: PopupSize; labelKey: string; px: string; barWidth: string }> = [
  { id: 'compact', labelKey: 'sizeCompact', px: '340px', barWidth: '58%' },
  { id: 'comfortable', labelKey: 'sizeComfortable', px: '400px', barWidth: '76%' },
  { id: 'large', labelKey: 'sizeLarge', px: '460px', barWidth: '94%' },
];

const POPUP_PRESETS: Array<{
  id: Exclude<PopupThemePreset, 'custom'>;
  labelKey: string;
  bg: string;
  surface: string;
  accent: string;
}> = [
  { id: 'auto', labelKey: 'cardThemeAuto', bg: 'linear-gradient(135deg, #f5f1ea 50%, #191715 50%)', surface: '#ffffff', accent: '#7fa7ce' },
  { id: 'card', labelKey: 'popupThemeFollowCard', bg: '#f5f1ea', surface: '#fffdf9', accent: '#224b70' },
  { id: 'charcoal', labelKey: 'cardThemeCharcoal', bg: '#191715', surface: '#221f1c', accent: '#7fa7ce' },
  { id: 'midnight', labelKey: 'cardThemeMidnight', bg: '#0d1117', surface: '#161b22', accent: '#7fa7ce' },
  { id: 'nord', labelKey: 'cardThemeNord', bg: '#242933', surface: '#2e3440', accent: '#88c0d0' },
  { id: 'forest', labelKey: 'cardThemeForest', bg: '#141b17', surface: '#1d2621', accent: '#7ab896' },
  { id: 'paper', labelKey: 'cardThemePaper', bg: '#f5f1ea', surface: '#fffdf9', accent: '#224b70' },
  { id: 'sepia', labelKey: 'cardThemeSepia', bg: '#f3ead5', surface: '#fbf6ea', accent: '#854d27' },
  { id: 'snow', labelKey: 'cardThemeSnow', bg: '#f4f6f9', surface: '#ffffff', accent: '#2563eb' },
];

const SURFACE_OPTIONS: Array<{ id: CardSurfaceStyle; labelKey: string }> = [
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

export function AppearanceSection({ options, onPatch }: AppearanceSectionProps) {
  const popupTheme = normalizePopupTheme(options.popupTheme);
  const cardTheme = normalizeCardTheme(options.cardTheme);
  const { config: effectivePopup, followsCard } = resolveEffectivePopupTheme(popupTheme, cardTheme);

  const patchPopupTheme = (next: PopupThemeConfig) => {
    onPatch({ popupTheme: next });
  };

  const selectPopupPreset = (preset: Exclude<PopupThemePreset, 'custom'>) => {
    if (preset === 'auto' || preset === 'card') {
      patchPopupTheme({ ...popupTheme, preset });
      return;
    }
    patchPopupTheme({
      ...popupTheme,
      ...CARD_THEME_PRESETS[preset],
      preset,
    });
  };

  const setPopupColor = (key: keyof CardThemePalette, value: string) => {
    patchPopupTheme({
      ...effectivePopup,
      [key]: value,
      preset: 'custom',
    });
  };

  return (
    <div class={styles.ankiSplitLayout}>
      <div class={styles.sectionStack}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <div>
            <h2 class={styles.cardTitle}>{t('appearanceThemeTitle')}</h2>
            <p class={styles.cardDesc}>{t('appearanceThemeDesc')}</p>
          </div>
        </div>
        <div class={styles.cardBodyPadded}>
          <div class={styles.themeGrid} role="group" aria-label={t('appearanceThemeTitle')}>
            {THEMES.map((item) => (
              <button
                key={item.id}
                type="button"
                class={styles.choiceCard}
                aria-pressed={options.theme === item.id}
                onClick={() => onPatch({ theme: item.id })}
              >
                <div class={styles.themeSwatch} aria-hidden="true">
                  {(item.id === 'system' || item.id === 'light') && (
                    <div class={styles.swatchLight}>
                      <div class={`${styles.swatchLine} ${styles.swatchLineLight}`} />
                      <div class={`${styles.swatchLine} ${styles.swatchLineLightSub}`} />
                    </div>
                  )}
                  {(item.id === 'system' || item.id === 'dark') && (
                    <div class={styles.swatchDark}>
                      <div class={`${styles.swatchLine} ${styles.swatchLineDark}`} />
                      <div class={`${styles.swatchLine} ${styles.swatchLineDarkSub}`} />
                    </div>
                  )}
                </div>
                <div>
                  <div class={styles.choiceTitle}>{t(item.titleKey)}</div>
                  <div class={styles.choiceDesc}>{t(item.descKey)}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <div>
            <h2 class={styles.cardTitle}>{t('appearancePopupThemeTitle')}</h2>
            <p class={styles.cardDesc}>{t('appearancePopupThemeDesc')}</p>
          </div>
          <Button
            variant="ghost"
            onClick={() => patchPopupTheme({ ...DEFAULT_POPUP_THEME_CONFIG })}
          >
            {t('cardThemeReset')}
          </Button>
        </div>
        <div class={styles.cardBodyPadded}>
          <div class={styles.studioSection}>
            <div class={styles.swatchGrid} role="group" aria-label={t('appearancePopupThemeTitle')}>
              {POPUP_PRESETS.map((item) => {
                const isCard = item.id === 'card';
                const swatchBg = isCard
                  ? cardTheme.preset === 'auto'
                    ? 'linear-gradient(135deg, #f5f1ea 50%, #191715 50%)'
                    : cardTheme.cardBg
                  : item.bg;
                const swatchSurface = isCard ? cardTheme.surfaceBg : item.surface;
                const swatchAccent = isCard ? cardTheme.accent : item.accent;

                return (
                  <button
                    key={item.id}
                    type="button"
                    class={styles.swatchCard}
                    aria-pressed={popupTheme.preset === item.id}
                    onClick={() => selectPopupPreset(item.id)}
                  >
                    <span class={styles.swatchMini} style={{ background: swatchBg }} aria-hidden="true">
                      <span
                        class={styles.swatchMiniCard}
                        style={{ background: item.id === 'auto' ? 'rgba(255,255,255,0.22)' : swatchSurface }}
                      />
                      <span class={styles.swatchMiniAccent} style={{ background: swatchAccent }} />
                    </span>
                    <span class={styles.swatchLabel}>{t(item.labelKey)}</span>
                  </button>
                );
              })}
            </div>

            {followsCard ? (
              <p class={styles.cardDesc}>{t('popupThemeFollowCardHint')}</p>
            ) : (
              <>
                <div class={styles.colorGrid}>
                  {COLOR_FIELDS.map((item) => (
                    <label key={item.key} class={styles.colorField}>
                      <input
                        type="color"
                        class={styles.colorInput}
                        value={popupTheme[item.key]}
                        aria-label={t(item.labelKey)}
                        onInput={(e) => setPopupColor(item.key, (e.currentTarget as HTMLInputElement).value)}
                      />
                      <span class={styles.colorLabel}>{t(item.labelKey)}</span>
                    </label>
                  ))}
                </div>

                <div class={styles.segTrack} role="group" aria-label={t('studioTabStyle')}>
                  {SURFACE_OPTIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      class={styles.segItem}
                      aria-pressed={popupTheme.surfaceStyle === item.id}
                      onClick={() => patchPopupTheme({ ...popupTheme, surfaceStyle: item.id })}
                    >
                      {t(item.labelKey)}
                    </button>
                  ))}
                </div>

                <div class={styles.styleGrid}>
                  <div class={styles.segTrack} role="group" aria-label={t('cardThemeFont')}>
                    <button
                      type="button"
                      class={styles.segItem}
                      aria-pressed={popupTheme.fontFamily === 'sans'}
                      onClick={() => patchPopupTheme({ ...popupTheme, fontFamily: 'sans' })}
                    >
                      Sans
                    </button>
                    <button
                      type="button"
                      class={styles.segItem}
                      aria-pressed={popupTheme.fontFamily === 'serif'}
                      onClick={() => patchPopupTheme({ ...popupTheme, fontFamily: 'serif' })}
                    >
                      Serif
                    </button>
                  </div>

                  <label class={styles.sliderField}>
                    <span class={styles.sliderMeta}>
                      <span>{t('cardThemeRadius')}</span>
                      <span>{popupTheme.radius}px</span>
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="20"
                      step="1"
                      value={popupTheme.radius}
                      onInput={(e) =>
                        patchPopupTheme({
                          ...popupTheme,
                          radius: Number((e.currentTarget as HTMLInputElement).value),
                        })
                      }
                    />
                  </label>

                  <div class={styles.miniToggleRow} style={{ alignSelf: 'end', paddingBottom: '4px' }}>
                    <span>{t('cardThemeBlurVi')}</span>
                    <ToggleSwitch
                      checked={popupTheme.blurTranslation}
                      label={t('cardThemeBlurVi')}
                      onChange={(checked) => patchPopupTheme({ ...popupTheme, blurTranslation: checked })}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <div>
            <h2 class={styles.cardTitle}>{t('appearancePopupSizeTitle')}</h2>
            <p class={styles.cardDesc}>{t('appearancePopupSizeDesc')}</p>
          </div>
        </div>
        <div class={styles.cardBodyPadded}>
          <div class={styles.themeGrid} role="group" aria-label={t('appearancePopupSizeTitle')}>
            {SIZES.map((item) => (
              <button
                key={item.id}
                type="button"
                class={styles.choiceCard}
                aria-pressed={(options.popupSize || 'comfortable') === item.id}
                onClick={() => onPatch({ popupSize: item.id })}
              >
                <div class={styles.sizePreview} aria-hidden="true">
                  <div class={styles.sizeBlock} style={{ width: item.barWidth }} />
                </div>
                <div>
                  <div class={styles.choiceTitle}>{t(item.labelKey)}</div>
                  <div class={styles.choiceDesc}>{item.px}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
      </div>

      <aside class={styles.ankiPreviewColumn}>
        <LookupPopupPreview
          theme={options.theme}
          popupSize={options.popupSize || 'comfortable'}
          popupTheme={options.popupTheme}
          cardTheme={options.cardTheme}
        />
      </aside>
    </div>
  );
}
