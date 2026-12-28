import { useEffect, useMemo, useState } from 'preact/hooks';
import { FOLIO_BASIC_MODEL_NAME } from '../shared/ankiPresets';
import {
  buildCardCss,
  buildCardTemplates,
  type CardThemeConfig,
  normalizeCardTheme,
} from '../shared/cardTheme';
import { Button, StatusBadge, ToggleSwitch, uiStyles } from '../shared/components';
import { t } from '../shared/i18n';
import { IconAlert, IconChevronDown, IconLoader, IconRefresh } from '../shared/icons';
import { optionsClient } from '../shared/messaging';
import type { ODHOptions } from '../shared/types';
import { AnkiCardPreview } from './AnkiCardPreview';
import { CardThemeCustomizer } from './CardThemeCustomizer';
import styles from './options.module.css';

const CORE_FIELD_KEYS = ['expression', 'reading', 'definition', 'sentence', 'audio'] as const;
const ADVANCED_FIELD_KEYS = ['definitions', 'extrainfo', 'url'] as const;

const FIELD_LABEL_KEYS: Record<(typeof CORE_FIELD_KEYS)[number] | (typeof ADVANCED_FIELD_KEYS)[number], string> = {
  expression: 'lblExpression',
  reading: 'lblReading',
  definition: 'lblDefinition',
  definitions: 'lblDefinitions',
  sentence: 'lblSentence',
  extrainfo: 'lblExtrainfo',
  url: 'lblUrl',
  audio: 'lblAudio',
};

export type AnkiStatus = 'idle' | 'connecting' | 'connected' | 'disconnected';
type AnkiLeftTab = 'mapping' | 'studio';

interface AnkiSectionProps {
  options: ODHOptions;
  status: AnkiStatus;
  version: number | null;
  decks: string[];
  models: string[];
  fields: string[];
  settingUpModel?: boolean;
  modelNotice?: { tone: 'ok' | 'error'; text: string } | null;
  onPatch: (patch: Partial<ODHOptions>) => void;
  onTestConnection: (urlOverride?: string) => void;
  onRefreshLists: () => void;
  onModelChange: (modelName: string) => void;
  onUseDefaultModel?: () => void;
  onAutoMapFields?: () => void;
}

export function AnkiSection({
  options,
  status,
  version,
  decks,
  models,
  fields,
  settingUpModel = false,
  modelNotice = null,
  onPatch,
  onTestConnection,
  onRefreshLists,
  onModelChange,
  onUseDefaultModel,
  onAutoMapFields,
}: AnkiSectionProps) {
  const [urlDraft, setUrlDraft] = useState(options.ankiconnecturl || 'http://127.0.0.1:8765');
  const [tagsDraft, setTagsDraft] = useState(options.tags || '');
  const [editingConnection, setEditingConnection] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [leftTab, setLeftTab] = useState<AnkiLeftTab>('studio');
  const [updateLayout, setUpdateLayout] = useState(options.typename === FOLIO_BASIC_MODEL_NAME);
  const [applyingTheme, setApplyingTheme] = useState(false);
  const [themeNotice, setThemeNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    setUrlDraft(options.ankiconnecturl || 'http://127.0.0.1:8765');
  }, [options.ankiconnecturl]);

  useEffect(() => {
    setTagsDraft(options.tags || '');
  }, [options.tags]);

  useEffect(() => {
    setUpdateLayout(options.typename === FOLIO_BASIC_MODEL_NAME);
    setThemeNotice(null);
  }, [options.typename]);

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

  const handleThemeChange = (next: CardThemeConfig) => {
    setThemeNotice(null);
    onPatch({ cardTheme: next });
  };

  const handleApplyToAnki = async () => {
    if (!options.typename) return;
    setApplyingTheme(true);
    setThemeNotice(null);
    try {
      const payload = {
        modelName: options.typename,
        css: generatedCss,
        ...(updateLayout ? { front: generatedTemplates.front, back: generatedTemplates.back } : {}),
      };
      const res = await optionsClient.applyModelTheme(payload);
      if (!res?.ok) {
        setThemeNotice({ tone: 'error', text: t('cardThemeApplyFailed') });
        return;
      }
      const existingBackups = options.cardCssBackup ?? {};
      if (res.previousCss && !existingBackups[options.typename]) {
        onPatch({ cardCssBackup: { ...existingBackups, [options.typename]: res.previousCss } });
      }
      setRefreshToken((n) => n + 1);
      setThemeNotice({ tone: 'ok', text: t('cardThemeApplyOk', [options.typename]) });
    } catch {
      setThemeNotice({ tone: 'error', text: t('cardThemeApplyFailed') });
    } finally {
      setApplyingTheme(false);
    }
  };

  const handleRestoreBackup = async () => {
    const backupCss = options.cardCssBackup?.[options.typename];
    if (!backupCss || !options.typename) return;
    setApplyingTheme(true);
    setThemeNotice(null);
    try {
      const res = await optionsClient.applyModelTheme({ modelName: options.typename, css: backupCss });
      if (!res?.ok) {
        setThemeNotice({ tone: 'error', text: t('cardThemeApplyFailed') });
        return;
      }
      setRefreshToken((n) => n + 1);
      setThemeNotice({ tone: 'ok', text: t('cardThemeRestored', [options.typename]) });
    } catch {
      setThemeNotice({ tone: 'error', text: t('cardThemeApplyFailed') });
    } finally {
      setApplyingTheme(false);
    }
  };

  const enabled = options.services === 'ankiconnect';
  const tagsList = tagsDraft.trim().split(/\s+/).filter(Boolean);
  const deckValid = Boolean(options.deckname) && (decks.length === 0 || decks.includes(options.deckname));
  const modelValid = Boolean(options.typename) && (models.length === 0 || models.includes(options.typename));
  const isFieldValid = (val: string) => val.length > 0 && (fields.length === 0 || fields.includes(val));
  const missingRequired = enabled && (!deckValid || !modelValid || !isFieldValid(String(options.expression ?? '')));
  const usingFolioBasic = options.typename === FOLIO_BASIC_MODEL_NAME;
  const showFullConnectionCard = !enabled || status !== 'connected' || editingConnection;
  const hasBackup = Boolean(options.cardCssBackup?.[options.typename]);

  useEffect(() => {
    if (missingRequired) setLeftTab('mapping');
  }, [missingRequired]);

  const badgeTone =
    status === 'connected' ? 'ok' : status === 'connecting' ? 'accent' : status === 'disconnected' ? 'error' : 'neutral';
  const badgeText =
    status === 'connected' && version !== null
      ? t('msgSuccess', [String(version)])
      : status === 'connecting'
        ? t('msgConnecting')
        : t('msgFailed');

  const renderFieldSelect = (key: (typeof CORE_FIELD_KEYS)[number] | (typeof ADVANCED_FIELD_KEYS)[number]) => {
    const required = key === 'expression';
    const rawVal = String(options[key] ?? '');
    const choices = fields.length > 0 ? fields : rawVal ? [rawVal] : [];
    const effectiveVal = choices.includes(rawVal) ? rawVal : '';
    const invalid = required && enabled && !effectiveVal;

    return (
      <div key={key} class={styles.fieldItem}>
        <label class={styles.fieldLabelRow} for={`opt-field-${key}`}>
          <span>{t(FIELD_LABEL_KEYS[key])}</span>
          {required && (
            invalid
              ? <span class={styles.requiredTag}>{t('ankiRequiredBadge')}</span>
              : <span class={styles.requiredMark} aria-hidden="true">*</span>
          )}
        </label>
        <select
          key={`${key}:${fields.length}`}
          id={`opt-field-${key}`}
          class={uiStyles.select}
          value={effectiveVal}
          disabled={fields.length === 0}
          onChange={(e) => onPatch({ [key]: (e.currentTarget as HTMLSelectElement).value })}
        >
          <option value="">{t('ankiFieldNone')}</option>
          {choices.map((fieldName) => (
            <option key={fieldName} value={fieldName}>
              {fieldName}
            </option>
          ))}
        </select>
      </div>
    );
  };

  return (
    <div class={enabled ? styles.ankiSplitLayout : styles.sectionStack}>
      <div class={styles.sectionStack}>
        {showFullConnectionCard ? (
          <section class={styles.card}>
            <div class={styles.cardHeader}>
              <h2 class={styles.cardTitle}>{t('grpAnki')}</h2>
              <div class={styles.connectionBarActions}>
                {enabled && (
                  <StatusBadge tone={badgeTone} dot>
                    {badgeText}
                  </StatusBadge>
                )}
                {enabled && status === 'connected' && (
                  <Button size="small" variant="ghost" onClick={() => setEditingConnection(false)}>
                    {t('ankiDone')}
                  </Button>
                )}
              </div>
            </div>
            <div class={styles.cardBody}>
              <div class={styles.row}>
                <div class={styles.rowInfo}>
                  <label class={styles.rowLabel} for="opt-services">
                    {t('lblServices')}
                  </label>
                  {!enabled && <span class={styles.rowDesc}>{t('ankiDisabledHint')}</span>}
                </div>
                <div class={styles.rowControl}>
                  <select
                    id="opt-services"
                    class={uiStyles.select}
                    value={options.services}
                    onChange={(e) => onPatch({ services: (e.currentTarget as HTMLSelectElement).value })}
                  >
                    <option value="none">{t('ankiServiceNone')}</option>
                    <option value="ankiconnect">{t('ankiServiceConnect')}</option>
                  </select>
                </div>
              </div>

              {enabled && (
                <div class={styles.row}>
                  <div class={styles.rowInfo}>
                    <label class={styles.rowLabel} for="opt-anki-url">
                      {t('lblAnkiconnecturl')}
                    </label>
                  </div>
                  <div class={`${styles.rowControl} ${styles.rowControlUrl}`}>
                    <div class={styles.inlineFormRow}>
                      <input
                        id="opt-anki-url"
                        type="url"
                        class={uiStyles.input}
                        value={urlDraft}
                        placeholder="http://127.0.0.1:8765"
                        onInput={(e) => setUrlDraft((e.currentTarget as HTMLInputElement).value)}
                        onBlur={() => {
                          if (urlDraft !== options.ankiconnecturl) {
                            onPatch({ ankiconnecturl: urlDraft });
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            onTestConnection(urlDraft);
                          }
                        }}
                      />
                      <Button
                        disabled={status === 'connecting'}
                        onClick={() => onTestConnection(urlDraft)}
                      >
                        {status === 'connecting' && <IconLoader size={13} class={styles.spin} />}
                        <span>{t('ankiTestConnection')}</span>
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {enabled && status === 'disconnected' && (
              <div class={styles.calloutSection}>
                <div class={styles.callout}>
                  <IconAlert size={16} />
                  <span>{t('ankiTroubleshootHint')}</span>
                </div>
              </div>
            )}
          </section>
        ) : (
          <div class={styles.connectionBar}>
            <div class={styles.connectionBarInfo}>
              <StatusBadge tone="ok" dot>
                {badgeText}
              </StatusBadge>
              <span class={styles.connectionMeta}>{options.ankiconnecturl || 'http://127.0.0.1:8765'}</span>
            </div>
            <div class={styles.connectionBarActions}>
              <Button size="small" variant="ghost" onClick={() => setEditingConnection(true)}>
                {t('ankiEditConnection')}
              </Button>
            </div>
          </div>
        )}

        {enabled && (
          <div class={styles.segTrack} role="tablist" aria-label={t('navAnki')} style={{ alignSelf: 'flex-start' }}>
            <button
              type="button"
              role="tab"
              class={styles.segItem}
              aria-selected={leftTab === 'studio'}
              aria-pressed={leftTab === 'studio'}
              onClick={() => setLeftTab('studio')}
            >
              {t('ankiModeStudio')}
            </button>
            <button
              type="button"
              role="tab"
              class={styles.segItem}
              aria-selected={leftTab === 'mapping'}
              aria-pressed={leftTab === 'mapping'}
              onClick={() => setLeftTab('mapping')}
            >
              <span>{t('ankiModeMapping')}</span>
              {missingRequired && <span class={styles.navDot} aria-label={t('ankiRequiredBadge')} />}
            </button>
          </div>
        )}

        {enabled && leftTab === 'mapping' && (
          <section class={styles.card}>
            <div class={styles.cardHeaderStacked}>
              <div class={styles.fieldHeaderRow}>
                <div>
                  <h2 class={styles.cardTitle}>{t('ankiFieldMappingTitle')}</h2>
                </div>
                <div class={styles.fieldActionsBar}>
                  {onUseDefaultModel && !usingFolioBasic && (
                    <Button
                      size="small"
                      disabled={status !== 'connected' || settingUpModel}
                      onClick={onUseDefaultModel}
                    >
                      {settingUpModel && <IconLoader size={13} class={styles.spin} />}
                      <span>{t('ankiUseDefaultModel')}</span>
                    </Button>
                  )}
                  {onAutoMapFields && (
                    <Button
                      size="small"
                      variant="ghost"
                      disabled={status !== 'connected' || fields.length === 0}
                      onClick={onAutoMapFields}
                    >
                      <span>{t('ankiAutoMap')}</span>
                    </Button>
                  )}
                  <button
                    type="button"
                    class={styles.iconActionBtn}
                    disabled={status !== 'connected'}
                    title={t('ankiRefreshLists')}
                    aria-label={t('ankiRefreshLists')}
                    onClick={onRefreshLists}
                  >
                    <IconRefresh size={14} />
                  </button>
                </div>
              </div>
            </div>

            {modelNotice && (
              <div class={styles.calloutSection} style={{ paddingTop: '12px', paddingBottom: 0 }}>
                <div class={`${styles.callout} ${modelNotice.tone === 'ok' ? styles.calloutNeutral : ''}`} role="status">
                  <span>{modelNotice.text}</span>
                </div>
              </div>
            )}

            <div class={styles.cardBodyPadded}>
              <div class={styles.fieldGrid}>
                <div class={styles.fieldItem}>
                  <label class={styles.fieldLabelRow} for="opt-deck">
                    <span>{t('lblDeckname')}</span>
                    {!deckValid
                      ? <span class={styles.requiredTag}>{t('ankiRequiredBadge')}</span>
                      : <span class={styles.requiredMark} aria-hidden="true">*</span>}
                  </label>
                  <select
                    id="opt-deck"
                    class={uiStyles.select}
                    value={options.deckname}
                    disabled={decks.length === 0}
                    onChange={(e) => onPatch({ deckname: (e.currentTarget as HTMLSelectElement).value })}
                  >
                    {decks.length === 0 ? (
                      <option value={options.deckname}>{options.deckname || '—'}</option>
                    ) : (
                      decks.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div class={styles.fieldItem}>
                  <label class={styles.fieldLabelRow} for="opt-model">
                    <span>{t('lblTypename')}</span>
                    {!modelValid
                      ? <span class={styles.requiredTag}>{t('ankiRequiredBadge')}</span>
                      : <span class={styles.requiredMark} aria-hidden="true">*</span>}
                  </label>
                  <select
                    id="opt-model"
                    class={uiStyles.select}
                    value={options.typename}
                    disabled={models.length === 0}
                    onChange={(e) => onModelChange((e.currentTarget as HTMLSelectElement).value)}
                  >
                    {models.length === 0 ? (
                      <option value={options.typename}>{options.typename || '—'}</option>
                    ) : (
                      models.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div class={styles.fieldGrid}>
                {CORE_FIELD_KEYS.map((key) => renderFieldSelect(key))}
              </div>

              <button
                type="button"
                class={styles.advancedToggle}
                aria-expanded={advancedOpen}
                onClick={() => setAdvancedOpen((open) => !open)}
              >
                <IconChevronDown
                  size={13}
                  style={{ transform: advancedOpen ? 'rotate(180deg)' : undefined, transition: 'transform 140ms ease' }}
                />
                <span>{t('ankiAdvancedFields')}</span>
              </button>

              {advancedOpen && (
                <div class={`${styles.fieldGrid} ${styles.advancedGrid}`}>
                  {ADVANCED_FIELD_KEYS.map((key) => renderFieldSelect(key))}
                </div>
              )}

              {missingRequired && (
                <div class={styles.callout}>
                  <IconAlert size={16} />
                  <span>{t('ankiMissingRequired')}</span>
                </div>
              )}
            </div>

            <div class={styles.cardBodyPadded} style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <div class={styles.exportMetaGrid}>
                <div class={styles.fieldItem}>
                  <label class={styles.fieldLabelRow} for="opt-tags">
                    <span>{t('lblTags')}</span>
                  </label>
                  <input
                    id="opt-tags"
                    type="text"
                    class={uiStyles.input}
                    value={tagsDraft}
                    placeholder={t('popupTagsPlaceholder')}
                    onInput={(e) => setTagsDraft((e.currentTarget as HTMLInputElement).value)}
                    onBlur={() => {
                      if (tagsDraft !== options.tags) {
                        onPatch({ tags: tagsDraft });
                      }
                    }}
                  />
                  {tagsList.length > 0 && (
                    <div class={styles.tagChips}>
                      {tagsList.map((tag) => (
                        <StatusBadge key={tag} tone="neutral">
                          {tag}
                        </StatusBadge>
                      ))}
                    </div>
                  )}
                </div>

                <div class={styles.fieldItem} style={{ alignItems: 'flex-end', paddingBottom: tagsList.length > 0 ? '26px' : '4px' }}>
                  <label class={styles.rowLabel} for="opt-duplicate" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    {t('lblAllowDuplicate')}
                  </label>
                  <ToggleSwitch
                    id="opt-duplicate"
                    checked={String(options.duplicate) === '1'}
                    onChange={(checked) => onPatch({ duplicate: checked ? '1' : '0' })}
                    label={t('lblAllowDuplicate')}
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {enabled && leftTab === 'studio' && (
          <CardThemeCustomizer
            config={themeConfig}
            modelName={options.typename}
            status={status}
            updateLayout={updateLayout}
            hasBackup={hasBackup}
            applying={applyingTheme}
            notice={themeNotice}
            onChange={handleThemeChange}
            onUpdateLayoutChange={setUpdateLayout}
            onApplyToAnki={() => void handleApplyToAnki()}
            onRestoreBackup={() => void handleRestoreBackup()}
          />
        )}

        {enabled && (
          <div class={styles.translateStrip}>
            <div class={styles.translateStripHead}>
              <span class={styles.translateStripTitle}>{t('trPartsTitle')}</span>
              <ToggleSwitch
                checked={options.autoTranslateVi !== false}
                label={t('baTranslate')}
                onChange={(checked) => onPatch({ autoTranslateVi: checked })}
              />
            </div>
            <div
              class={styles.filterChips}
              role="group"
              aria-label={t('trPartsTitle')}
              style={{ opacity: options.autoTranslateVi !== false ? 1 : 0.45 }}
            >
              <button
                type="button"
                class={styles.chip}
                disabled={options.autoTranslateVi === false}
                aria-pressed={options.autoTranslateVi !== false && options.translateDefinitions !== false}
                onClick={() => onPatch({ translateDefinitions: options.translateDefinitions === false })}
              >
                {t('trPartDefinitions')}
              </button>
              <button
                type="button"
                class={styles.chip}
                disabled={options.autoTranslateVi === false}
                aria-pressed={options.autoTranslateVi !== false && options.translateExamples !== false}
                onClick={() => onPatch({ translateExamples: options.translateExamples === false })}
              >
                {t('trPartExamples')}
              </button>
              <button
                type="button"
                class={styles.chip}
                disabled={options.autoTranslateVi === false}
                aria-pressed={options.autoTranslateVi !== false && options.translateContext !== false}
                onClick={() => onPatch({ translateContext: options.translateContext === false })}
              >
                {t('trPartContext')}
              </button>
            </div>
          </div>
        )}
      </div>

      {enabled && (
        <aside class={styles.ankiPreviewColumn}>
          <AnkiCardPreview
            options={options}
            status={status}
            updateLayout={updateLayout}
            refreshToken={refreshToken}
          />
        </aside>
      )}
    </div>
  );
}
