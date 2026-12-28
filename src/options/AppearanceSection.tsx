import { t } from '../shared/i18n';
import type { ODHOptions, PopupSize, ThemeMode } from '../shared/types';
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

export function AppearanceSection({ options, onPatch }: AppearanceSectionProps) {
  return (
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
  );
}
