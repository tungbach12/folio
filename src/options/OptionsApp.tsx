import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { StatusBadge } from '../shared/components';
import { inferFieldMapping } from '../shared/ankiPresets';
import { getExtensionVersion, t } from '../shared/i18n';
import { IconBook, IconHelp, IconLayers, IconPalette, IconSliders } from '../shared/icons';
import { loadOptions, optionsClient } from '../shared/messaging';
import { applyThemeAttribute, normalizeTheme } from '../shared/theme';
import type { ODHOptions } from '../shared/types';
import { AnkiSection, type AnkiStatus } from './AnkiSection';
import { AppearanceSection } from './AppearanceSection';
import { GeneralSection } from './GeneralSection';
import { HelpSection } from './HelpSection';
import styles from './options.module.css';
import { ScriptsSection } from './ScriptsSection';

type SectionId = 'general' | 'scripts' | 'anki' | 'appearance' | 'help';
type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export function OptionsApp() {
  const [section, setSection] = useState<SectionId>('general');
  const [options, setOptions] = useState<ODHOptions | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');

  const [sysDraft, setSysDraft] = useState('');
  const [reloading, setReloading] = useState(false);
  const [reloadStatus, setReloadStatus] = useState<'idle' | 'ok' | 'error'>('idle');

  const [ankiStatus, setAnkiStatus] = useState<AnkiStatus>('idle');
  const [ankiVersion, setAnkiVersion] = useState<number | null>(null);
  const [decks, setDecks] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);
  const [fields, setFields] = useState<string[]>([]);
  const [settingUpModel, setSettingUpModel] = useState(false);
  const [modelNotice, setModelNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const patchQueueRef = useRef<Promise<void>>(Promise.resolve());

  const loadAnkiMetadata = useCallback(async (opts: ODHOptions) => {
    if (opts.services !== 'ankiconnect') {
      setAnkiStatus('idle');
      setAnkiVersion(null);
      setDecks([]);
      setModels([]);
      setFields([]);
      return;
    }
    setAnkiStatus('connecting');
    const bundle = await optionsClient.getAnkiMetadata(opts.typename);
    if (!bundle || bundle.version === null) {
      setAnkiStatus('disconnected');
      setAnkiVersion(null);
      setDecks([]);
      setModels([]);
      setFields([]);
      return;
    }
    setAnkiVersion(bundle.version);
    setAnkiStatus('connected');
    setDecks(bundle.decks);
    setModels(bundle.models);
    setFields(bundle.fields);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const loaded = await loadOptions();
        if (!active) return;
        applyThemeAttribute(document.documentElement, normalizeTheme(loaded.theme));
        setOptions(loaded);
        setSysDraft(loaded.sysscripts ?? '');
        void loadAnkiMetadata(loaded);
      } catch {
        if (active) setSaveState('error');
      }
    })();
    return () => {
      active = false;
    };
  }, [loadAnkiMetadata]);

  const handlePatch = useCallback(
    (patch: Partial<ODHOptions>) => {
      const run = patchQueueRef.current.then(async () => {
        setSaveState('saving');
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
          setSaveState('saved');
          if (patch.services !== undefined) {
            void loadAnkiMetadata(confirmed);
          }
        } catch {
          setSaveState('error');
        }
      });
      patchQueueRef.current = run;
      return run;
    },
    [loadAnkiMetadata],
  );

  const handleTestAnki = useCallback(
    async (urlOverride?: string) => {
      setAnkiStatus('connecting');
      try {
        const latest = await loadOptions();
        const next: ODHOptions = {
          ...latest,
          ankiconnecturl: urlOverride ?? latest.ankiconnecturl,
        };
        const confirmed = await optionsClient.optionsChanged(next);
        if (!confirmed) throw new Error('Settings were not confirmed');
        setOptions(confirmed);
        await loadAnkiMetadata(confirmed);
      } catch {
        setAnkiStatus('disconnected');
        setSaveState('error');
      }
    },
    [loadAnkiMetadata],
  );

  const handleModelChange = useCallback(
    async (modelName: string) => {
      setModelNotice(null);
      const fieldNames = await optionsClient.getModelFieldNames(modelName);
      const patch: Partial<ODHOptions> = { typename: modelName };
      if (fieldNames) {
        setFields(fieldNames);
        Object.assign(patch, inferFieldMapping(fieldNames));
      }
      await handlePatch(patch);
    },
    [handlePatch],
  );

  const handleUseDefaultModel = useCallback(async () => {
    setSettingUpModel(true);
    setModelNotice(null);
    try {
      const res = await optionsClient.ensureDefaultModel();
      if (!res) {
        setModelNotice({ tone: 'error', text: t('ankiDefaultModelFailed') });
        return;
      }
      setModels((prev) => (prev.includes(res.modelName) ? prev : [...prev, res.modelName]));
      setFields(res.fields);
      await handlePatch({ typename: res.modelName, ...inferFieldMapping(res.fields) });
      setModelNotice({ tone: 'ok', text: t('ankiDefaultModelReady') });
    } catch {
      setModelNotice({ tone: 'error', text: t('ankiDefaultModelFailed') });
    } finally {
      setSettingUpModel(false);
    }
  }, [handlePatch]);

  const handleAutoMapFields = useCallback(async () => {
    if (fields.length === 0) return;
    setModelNotice(null);
    await handlePatch(inferFieldMapping(fields));
  }, [fields, handlePatch]);

  const scriptsDirty = options !== null && sysDraft !== (options.sysscripts ?? '');

  const handleApplyScripts = useCallback(async () => {
    setReloading(true);
    setReloadStatus('idle');
    try {
      const latest = await loadOptions();
      const next: ODHOptions = { ...latest, sysscripts: sysDraft };
      const confirmed = await optionsClient.optionsChanged(next);
      if (!confirmed) throw new Error('Script reload failed');
      setOptions(confirmed);
      setSysDraft(confirmed.sysscripts ?? '');
      setReloadStatus('ok');
      setSaveState('saved');
    } catch {
      setReloadStatus('error');
      setSaveState('error');
    } finally {
      setReloading(false);
    }
  }, [sysDraft]);

  const handleDiscardScripts = () => {
    if (!options) return;
    setSysDraft(options.sysscripts ?? '');
    setReloadStatus('idle');
  };

  const navItems: Array<{ id: SectionId; label: string; subtitle: string; icon: typeof IconSliders; dirty?: boolean }> = [
    { id: 'general', label: t('navGeneral'), subtitle: t('subGeneral'), icon: IconSliders },
    { id: 'scripts', label: t('navDictionaries'), subtitle: t('subScripts'), icon: IconBook, dirty: scriptsDirty },
    { id: 'anki', label: t('navAnki'), subtitle: t('subAnki'), icon: IconLayers },
    { id: 'appearance', label: t('navAppearance'), subtitle: t('subAppearance'), icon: IconPalette },
    { id: 'help', label: t('navHelp'), subtitle: t('subHelp'), icon: IconHelp },
  ];

  const activeNav = navItems.find((item) => item.id === section) ?? navItems[0];
  const version = getExtensionVersion();

  if (!options) {
    return (
      <div class={styles.loading}>
        {saveState === 'error' ? t('msgSaveFailed') : '…'}
      </div>
    );
  }

  return (
    <div class={styles.layout}>
      <header class={styles.topbar}>
        <div class={styles.topbarInner}>
          <div class={styles.brand}>
            <img class={styles.brandIcon} src="../img/icon48.png" alt="" />
            <div class={styles.brandTextRow}>
              <span class={styles.brandName}>{t('appName')}</span>
              <span class={styles.brandVersion}>v{version}</span>
            </div>
          </div>

          <nav class={styles.nav} aria-label={t('appName')}>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  class={styles.navItem}
                  aria-current={section === item.id ? 'page' : undefined}
                  onClick={() => setSection(item.id)}
                >
                  <Icon size={14} />
                  <span>{item.label}</span>
                  {item.dirty && <span class={styles.navDot} aria-label={t('scriptsDirtyNotice')} />}
                </button>
              );
            })}
          </nav>

          <div class={styles.topbarRight}>
            {saveState !== 'idle' && (
              <StatusBadge
                tone={saveState === 'saved' ? 'ok' : saveState === 'error' ? 'error' : 'accent'}
                dot
              >
                {saveState === 'saving'
                  ? t('optStatusSaving')
                  : saveState === 'saved'
                    ? t('optStatusSaved')
                    : t('optStatusSaveFailed')}
              </StatusBadge>
            )}
            <span class={styles.kbd}>Alt+Q</span>
          </div>
        </div>
      </header>

      <main class={`${styles.main} ${section === 'anki' || section === 'appearance' ? styles.mainWide : section === 'general' ? styles.mainDashboard : ''}`}>
        <header class={styles.pageHeader}>
          <div>
            <h1 class={styles.pageTitle}>{activeNav.label}</h1>
            <p class={styles.pageSubtitle}>{activeNav.subtitle}</p>
          </div>
        </header>

        {section === 'general' && (
          <GeneralSection
            options={options}
            ankiStatus={ankiStatus}
            ankiVersion={ankiVersion}
            onPatch={(p) => void handlePatch(p)}
            onNavigate={(target) => setSection(target)}
          />
        )}
        {section === 'scripts' && (
          <ScriptsSection
            sysDraft={sysDraft}
            dirty={scriptsDirty}
            reloading={reloading}
            reloadStatus={reloadStatus}
            onSysChange={(val) => {
              setSysDraft(val);
              setReloadStatus('idle');
            }}
            onDiscard={handleDiscardScripts}
            onApply={() => void handleApplyScripts()}
          />
        )}
        {section === 'anki' && (
          <AnkiSection
            options={options}
            status={ankiStatus}
            version={ankiVersion}
            decks={decks}
            models={models}
            fields={fields}
            onPatch={(p) => void handlePatch(p)}
            onTestConnection={(url) => void handleTestAnki(url)}
            onRefreshLists={() => void loadAnkiMetadata(options)}
            onModelChange={(modelName) => void handleModelChange(modelName)}
            onUseDefaultModel={() => void handleUseDefaultModel()}
            onAutoMapFields={() => void handleAutoMapFields()}
            settingUpModel={settingUpModel}
            modelNotice={modelNotice}
          />
        )}
        {section === 'appearance' && <AppearanceSection options={options} onPatch={(p) => void handlePatch(p)} />}
        {section === 'help' && <HelpSection />}
      </main>
    </div>
  );
}
