import { Button, ToggleSwitch, uiStyles } from '../shared/components';
import { DEFAULT_TARGET_LANG, TARGET_LANGUAGES } from '../shared/constants';
import { t } from '../shared/i18n';
import type { ODHOptions } from '../shared/types';
import type { AnkiStatus } from './AnkiSection';
import styles from './options.module.css';

interface GeneralSectionProps {
  options: ODHOptions;
  ankiStatus?: AnkiStatus;
  ankiVersion?: number | null;
  onPatch: (patch: Partial<ODHOptions>) => void;
  onNavigate?: (section: 'scripts' | 'anki') => void;
}

export function GeneralSection({
  options,
  ankiStatus = 'idle',
  ankiVersion = null,
  onPatch,
  onNavigate,
}: GeneralSectionProps) {
  const dicts = options.dictNamelist ?? [];
  const activeDictName =
    dicts.find((item) => item.objectname === options.dictSelected)?.displayname
    || options.dictSelected
    || 'enen_Oxford';
  const shortDictName = activeDictName.replace(/\s*\([^)]*\)\s*/g, '').trim();
  const translateOn = options.autoTranslateVi !== false;
  const targetLang = options.targetLang || DEFAULT_TARGET_LANG;
  const targetLabel = TARGET_LANGUAGES.find((l) => l.code === targetLang)?.code.toUpperCase() || targetLang.toUpperCase();
  const ankiEnabled = options.services === 'ankiconnect';
  const ankiConnected = ankiEnabled && ankiStatus === 'connected';

  const openShortcuts = () => {
    try {
      void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    } catch {
      // Ignore outside extension tab context.
    }
  };

  return (
    <div class={styles.dashboardStack}>
      <section class={styles.ledgerBar} aria-label={t('dashOverview')}>
        <button
          type="button"
          class={styles.ledgerCell}
          onClick={() => onPatch({ enabled: !options.enabled })}
        >
          <span class={styles.ledgerLabel}>{t('dashStatusLabel')}</span>
          <span class={styles.ledgerValue}>
            <span class={`${styles.ledgerDot} ${options.enabled ? styles.dotOk : styles.dotMuted}`} aria-hidden="true" />
            <span>{options.enabled ? t('popupStatusOn') : t('popupStatusOff')}</span>
          </span>
          <span class={styles.ledgerMeta}>Alt+Q</span>
        </button>

        <button
          type="button"
          class={styles.ledgerCell}
          onClick={() => onNavigate?.('scripts')}
        >
          <span class={styles.ledgerLabel}>{t('dashDictLabel')}</span>
          <span class={styles.ledgerValue}>{shortDictName}</span>
          <span class={styles.ledgerMeta}>{dicts.length} {t('dashActiveCount')}</span>
        </button>

        <button
          type="button"
          class={styles.ledgerCell}
          onClick={() => onPatch({ autoTranslateVi: !translateOn })}
        >
          <span class={styles.ledgerLabel}>{t('dashTranslateLabel')}</span>
          <span class={styles.ledgerValue}>
            <span class={`${styles.ledgerDot} ${translateOn ? styles.dotAccent : styles.dotMuted}`} aria-hidden="true" />
            <span>{translateOn ? `EN → ${targetLabel}` : t('popupStatusOff')}</span>
          </span>
          <span class={styles.ledgerMeta}>{translateOn ? 'Google · MyMemory' : t('dashClickToEnable')}</span>
        </button>

        <button
          type="button"
          class={styles.ledgerCell}
          onClick={() => onNavigate?.('anki')}
        >
          <span class={styles.ledgerLabel}>{t('dashAnkiLabel')}</span>
          <span class={styles.ledgerValue}>
            <span
              class={`${styles.ledgerDot} ${ankiConnected ? styles.dotOk : ankiEnabled ? styles.dotWarn : styles.dotMuted}`}
              aria-hidden="true"
            />
            <span>
              {ankiConnected
                ? (options.deckname || `v${ankiVersion ?? 6}`)
                : ankiEnabled
                  ? t('msgFailed')
                  : t('ankiServiceNone')}
            </span>
          </span>
          <span class={styles.ledgerMeta}>
            {ankiConnected ? (options.typename || `v${ankiVersion ?? 6}`) : t('dashConfigure')}
          </span>
        </button>
      </section>

      <div class={styles.dashboardColumns}>
        <section class={styles.ruledGroup}>
          <div class={styles.groupHeading}>
            <span class={styles.groupIndex}>01</span>
            <h2 class={styles.groupTitle}>{t('grpGeneral')}</h2>
          </div>

          <div class={styles.ruledList}>
            <div class={styles.ruledRow}>
              <div class={styles.rowInfo}>
                <label class={styles.rowLabel} for="opt-enabled">
                  {t('lblEnabled')}
                </label>
                <span class={styles.rowDesc}>{t('descEnabled')}</span>
                <div class={styles.shortcutRow}>
                  <span class={styles.kbd}>Alt+Q</span>
                  <Button variant="ghost" size="small" onClick={openShortcuts}>
                    {t('optOpenShortcuts')}
                  </Button>
                </div>
              </div>
              <ToggleSwitch
                id="opt-enabled"
                checked={Boolean(options.enabled)}
                onChange={(checked) => onPatch({ enabled: checked })}
                label={t('lblEnabled')}
              />
            </div>

            <div class={styles.ruledRow}>
              <div class={styles.rowInfo}>
                <label class={styles.rowLabel} for="opt-mouse">
                  {t('lblMouseselection')}
                </label>
                <span class={styles.rowDesc}>{t('descMouseselection')}</span>
              </div>
              <ToggleSwitch
                id="opt-mouse"
                checked={Boolean(options.mouseselection)}
                onChange={(checked) => onPatch({ mouseselection: checked })}
                label={t('lblMouseselection')}
              />
            </div>

            <div class={styles.ruledRow}>
              <div class={styles.rowInfo}>
                <label class={styles.rowLabel} for="opt-monolingual">
                  {t('lblLingualType')}
                </label>
                <span class={styles.rowDesc}>{t('descLingualType')}</span>
              </div>
              <div class={styles.inlineControl}>
                <select
                  id="opt-monolingual"
                  class={uiStyles.select}
                  value={String(options.monolingual)}
                  onChange={(e) => onPatch({ monolingual: (e.currentTarget as HTMLSelectElement).value })}
                >
                  <option value="0">{t('selBilingual')}</option>
                  <option value="1">{t('selMonolingual')}</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        <section class={styles.ruledGroup}>
          <div class={styles.groupHeading}>
            <span class={styles.groupIndex}>02</span>
            <h2 class={styles.groupTitle}>{t('grpDictionary')}</h2>
          </div>

          <div class={styles.ruledList}>
            <div class={styles.ruledField}>
              <label class={styles.rowLabel} for="opt-dict">
                {t('lblCurrentDict')}
              </label>
              <span class={styles.rowDesc}>{t('descCurrentDict')}</span>
              <select
                id="opt-dict"
                class={uiStyles.select}
                value={options.dictSelected}
                onChange={(e) => onPatch({ dictSelected: (e.currentTarget as HTMLSelectElement).value })}
              >
                {dicts.length > 0 ? (
                  dicts.map((item) => (
                    <option key={item.objectname} value={item.objectname}>
                      {item.displayname}
                    </option>
                  ))
                ) : (
                  <option value={options.dictSelected || 'enen_Oxford'}>
                    {options.dictSelected || 'enen_Oxford'}
                  </option>
                )}
              </select>
            </div>

            <div class={styles.ruledRow}>
              <div class={styles.rowInfo}>
                <label class={styles.rowLabel} for="opt-auto-translate-vi">
                  {t('lblAutoTranslateVi')}
                </label>
                <span class={styles.rowDesc}>{t('descAutoTranslateVi')}</span>
                <div
                  class={styles.filterChips}
                  role="group"
                  aria-label={t('trPartsTitle')}
                  style={{ marginTop: '8px', opacity: translateOn ? 1 : 0.45 }}
                >
                  <button
                    type="button"
                    class={styles.chip}
                    disabled={!translateOn}
                    aria-pressed={translateOn && options.translateDefinitions !== false}
                    onClick={() => onPatch({ translateDefinitions: options.translateDefinitions === false })}
                  >
                    {t('trPartDefinitions')}
                  </button>
                  <button
                    type="button"
                    class={styles.chip}
                    disabled={!translateOn}
                    aria-pressed={translateOn && options.translateExamples !== false}
                    onClick={() => onPatch({ translateExamples: options.translateExamples === false })}
                  >
                    {t('trPartExamples')}
                  </button>
                  <button
                    type="button"
                    class={styles.chip}
                    disabled={!translateOn}
                    aria-pressed={translateOn && options.translateContext !== false}
                    onClick={() => onPatch({ translateContext: options.translateContext === false })}
                  >
                    {t('trPartContext')}
                  </button>
                </div>
              </div>
              <ToggleSwitch
                id="opt-auto-translate-vi"
                checked={translateOn}
                onChange={(checked) => onPatch({ autoTranslateVi: checked })}
                label={t('lblAutoTranslateVi')}
              />
            </div>

            <div class={styles.ruledRow}>
              <div class={styles.rowInfo}>
                <label class={styles.rowLabel} for="opt-target-lang">
                  {t('lblTargetLang')}
                </label>
                <span class={styles.rowDesc}>{t('descTargetLang')}</span>
              </div>
              <div class={styles.inlineControl}>
                <select
                  id="opt-target-lang"
                  class={uiStyles.select}
                  value={targetLang}
                  disabled={!translateOn && options.dictSelected !== 'envn_GoogleTranslate'}
                  onChange={(e) => onPatch({ targetLang: (e.currentTarget as HTMLSelectElement).value })}
                >
                  {TARGET_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div class={styles.compactMetaGrid}>
              <div class={styles.fieldItem}>
                <label class={styles.fieldLabelRow} for="opt-maxcontext">
                  <span>{t('lblMaxContext')}</span>
                </label>
                <select
                  id="opt-maxcontext"
                  class={uiStyles.select}
                  value={String(options.maxcontext)}
                  onChange={(e) => onPatch({ maxcontext: (e.currentTarget as HTMLSelectElement).value })}
                >
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                </select>
              </div>

              <div class={styles.fieldItem}>
                <label class={styles.fieldLabelRow} for="opt-maxexample">
                  <span>{t('lblMaxExample')}</span>
                </label>
                <select
                  id="opt-maxexample"
                  class={uiStyles.select}
                  value={String(options.maxexample)}
                  onChange={(e) => onPatch({ maxexample: (e.currentTarget as HTMLSelectElement).value })}
                >
                  <option value="0">0</option>
                  <option value="1">1</option>
                  <option value="2">2</option>
                </select>
              </div>

              <div class={styles.fieldItem}>
                <label class={styles.fieldLabelRow} for="opt-audio">
                  <span>{t('lblAudioPref')}</span>
                </label>
                <select
                  id="opt-audio"
                  class={uiStyles.select}
                  value={String(options.preferredaudio)}
                  onChange={(e) => onPatch({ preferredaudio: (e.currentTarget as HTMLSelectElement).value })}
                >
                  <option value="0">{t('lblAudioPref0')}</option>
                  <option value="1">{t('lblAudioPref1')}</option>
                </select>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
