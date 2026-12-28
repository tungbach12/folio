import { useCallback, useEffect, useState } from 'preact/hooks';
import { StatusBadge, ToggleSwitch, uiStyles } from '../shared/components';
import { DEFAULT_TARGET_LANG, TARGET_LANGUAGES } from '../shared/constants';
import { t } from '../shared/i18n';
import { IconHelp, IconMonitor, IconMoon, IconSettings, IconSun } from '../shared/icons';
import { loadOptions, optionsClient } from '../shared/messaging';
import { applyThemeAttribute, cycleTheme, normalizeTheme } from '../shared/theme';
import type { ODHOptions, ThemeMode } from '../shared/types';
import styles from './popup.module.css';

export function PopupApp() {
  const [options, setOptions] = useState<ODHOptions | null>(null);
  const [decks, setDecks] = useState<string[]>([]);
  const [ankiVersion, setAnkiVersion] = useState<number | null>(null);
  const [saveError, setSaveError] = useState('');
  const [tagsDraft, setTagsDraft] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const loaded = await loadOptions();
        if (!active) return;
        const theme = normalizeTheme(loaded.theme);
        applyThemeAttribute(document.documentElement, theme);
        setOptions(loaded);
        setTagsDraft(loaded.tags ?? '');

        if (loaded.services === 'ankiconnect') {
          const version = await optionsClient.getVersion();
          if (!active) return;
          setAnkiVersion(version);
          if (version !== null) {
            const names = await optionsClient.getDeckNames();
            if (active && names) {
              setDecks(names);
            }
          }
        }
      } catch {
        if (active) setSaveError(t('msgSaveFailed'));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const persistPatch = useCallback(async (patch: Partial<ODHOptions>) => {
    setSaveError('');
    try {
      const latest = await loadOptions();
      const next: ODHOptions = { ...latest, ...patch };
      setOptions(next);
      if (patch.theme) {
        applyThemeAttribute(document.documentElement, normalizeTheme(patch.theme));
      }
      const confirmed = await optionsClient.optionsChanged(next);
      if (!confirmed) {
        throw new Error('Settings were not confirmed');
      }
      setOptions(confirmed);
    } catch {
      setSaveError(t('msgSaveFailed'));
    }
  }, []);

  const handleOpenOptions = () => {
    if (chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open(chrome.runtime.getURL('bg/options.html'));
    }
  };

  const handleOpenGuide = () => {
    window.open(chrome.runtime.getURL('bg/guide.html'));
  };

  const themeMode: ThemeMode = normalizeTheme(options?.theme);
  const ThemeIcon = themeMode === 'light' ? IconSun : themeMode === 'dark' ? IconMoon : IconMonitor;
  const themeLabel =
    themeMode === 'light' ? t('themeLight') : themeMode === 'dark' ? t('themeDark') : t('themeSystem');

  if (!options) {
    return (
      <div class={styles.shell}>
        <div class={styles.loading}>{saveError || '…'}</div>
      </div>
    );
  }

  const dicts = options.dictNamelist ?? [];
  const ankiEnabled = options.services === 'ankiconnect';
  const ankiConnected = ankiEnabled && ankiVersion !== null;
  const enabled = Boolean(options.enabled);
  const translateOn = options.autoTranslateVi !== false;
  const targetLang = options.targetLang || DEFAULT_TARGET_LANG;
  const targetLangActive = enabled && (translateOn || options.dictSelected === 'envn_GoogleTranslate');

  return (
    <div class={styles.shell}>
      <header class={styles.header}>
        <div class={styles.brand}>
          <img class={styles.brandIcon} src="../img/icon48.png" alt="" />
          <span class={styles.brandTitle}>{t('appName')}</span>
        </div>
        <div class={styles.headerRight}>
          <span class={styles.kbd}>Alt+Q</span>
          <StatusBadge tone={enabled ? 'ok' : 'neutral'} dot>
            {enabled ? t('popupStatusOn') : t('popupStatusOff')}
          </StatusBadge>
        </div>
      </header>

      <main class={styles.body}>
        <section class={styles.card}>
          <div class={styles.toggleRow}>
            <label class={styles.rowLabel} for="popup-enabled">
              {t('baEnabled')}
            </label>
            <ToggleSwitch
              id="popup-enabled"
              checked={enabled}
              onChange={(checked) => void persistPatch({ enabled: checked })}
              label={t('baEnabled')}
            />
          </div>

          <div class={enabled ? styles.dependentGroup : `${styles.dependentGroup} ${styles.dimmed}`}>
            <div class={styles.toggleRow}>
              <label class={styles.rowLabel} for="popup-mouse">
                {t('baMouseselection')}
              </label>
              <ToggleSwitch
                id="popup-mouse"
                checked={Boolean(options.mouseselection)}
                disabled={!enabled}
                onChange={(checked) => void persistPatch({ mouseselection: checked })}
                label={t('baMouseselection')}
              />
            </div>

            <div class={styles.field}>
              <label class={styles.fieldLabel} for="popup-dict">
                {t('baCurrentDict')}
              </label>
              <select
                id="popup-dict"
                class={uiStyles.select}
                value={options.dictSelected}
                disabled={!enabled}
                onChange={(e) => void persistPatch({ dictSelected: (e.currentTarget as HTMLSelectElement).value })}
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

            <hr class={styles.divider} />

            <div class={styles.inlinePairRow}>
              <div class={styles.inlineToggle}>
                <ToggleSwitch
                  id="popup-translate"
                  checked={translateOn}
                  disabled={!enabled}
                  onChange={(checked) => void persistPatch({ autoTranslateVi: checked })}
                  label={t('baTranslate')}
                />
                <label class={styles.rowLabelCompact} for="popup-translate">
                  {t('baTranslate')}
                </label>
              </div>
              <select
                id="popup-target-lang"
                aria-label={t('baTargetLang')}
                class={`${uiStyles.select} ${styles.compactSelect}`}
                value={targetLang}
                disabled={!targetLangActive}
                onChange={(e) => void persistPatch({ targetLang: (e.currentTarget as HTMLSelectElement).value })}
              >
                {TARGET_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            {translateOn && (
              <div class={styles.partChips} role="group" aria-label={t('trPartsTitle')}>
                <button
                  type="button"
                  class={styles.partChip}
                  disabled={!enabled}
                  aria-pressed={options.translateDefinitions !== false}
                  onClick={() => void persistPatch({ translateDefinitions: options.translateDefinitions === false })}
                >
                  {t('trPartDefinitions')}
                </button>
                <button
                  type="button"
                  class={styles.partChip}
                  disabled={!enabled}
                  aria-pressed={options.translateExamples !== false}
                  onClick={() => void persistPatch({ translateExamples: options.translateExamples === false })}
                >
                  {t('trPartExamples')}
                </button>
                <button
                  type="button"
                  class={styles.partChip}
                  disabled={!enabled}
                  aria-pressed={options.translateContext !== false}
                  onClick={() => void persistPatch({ translateContext: options.translateContext === false })}
                >
                  {t('trPartContext')}
                </button>
              </div>
            )}
          </div>
        </section>

        {ankiEnabled && (
          <section class={styles.card}>
            <div class={styles.ankiHeader}>
              <span class={styles.ankiTitle}>Anki</span>
              <StatusBadge tone={ankiConnected ? 'ok' : 'warn'} dot>
                {ankiConnected ? t('popupAnkiConnected') : t('popupAnkiOffline')}
              </StatusBadge>
            </div>

            {ankiConnected && (
              <div class={styles.ankiGrid}>
                <div class={styles.field}>
                  <label class={styles.fieldLabel} for="popup-deck">
                    {t('baDeckname')}
                  </label>
                  <select
                    id="popup-deck"
                    class={uiStyles.select}
                    value={options.deckname}
                    onChange={(e) => void persistPatch({ deckname: (e.currentTarget as HTMLSelectElement).value })}
                  >
                    {decks.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div class={styles.field}>
                  <label class={styles.fieldLabel} for="popup-tags">
                    {t('baTags')}
                  </label>
                  <input
                    id="popup-tags"
                    type="text"
                    class={uiStyles.input}
                    value={tagsDraft}
                    placeholder={t('popupTagsPlaceholder')}
                    onInput={(e) => setTagsDraft((e.currentTarget as HTMLInputElement).value)}
                    onBlur={() => {
                      if (tagsDraft !== options.tags) {
                        void persistPatch({ tags: tagsDraft });
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void persistPatch({ tags: tagsDraft });
                      }
                    }}
                  />
                </div>
              </div>
            )}
          </section>
        )}

        {saveError && (
          <div class={styles.statusAlert} role="status">
            {saveError}
          </div>
        )}
      </main>

      <footer class={styles.footer}>
        <div class={styles.footerLeft}>
          <button
            type="button"
            class={styles.footerBtn}
            title={`${t('popupThemeToggle')}: ${themeLabel}`}
            aria-label={`${t('popupThemeToggle')}: ${themeLabel}`}
            onClick={() => void persistPatch({ theme: cycleTheme(themeMode) })}
          >
            <ThemeIcon size={14} />
            <span>{themeLabel}</span>
          </button>
        </div>
        <div class={styles.footerRight}>
          <button
            type="button"
            class={styles.footerIconBtn}
            title={t('popupOpenGuide')}
            aria-label={t('popupOpenGuide')}
            onClick={handleOpenGuide}
          >
            <IconHelp size={14} />
          </button>
          <button type="button" class={styles.footerBtn} onClick={handleOpenOptions}>
            <IconSettings size={14} />
            <span>{t('popupOpenOptions')}</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
