import { useState } from 'preact/hooks';
import {
  buildCardThemeStyleVars,
  type CardThemeConfig,
  normalizeCardTheme,
  resolveCardThemePalette,
} from '../shared/cardTheme';
import { t } from '../shared/i18n';
import {
  IconAlert,
  IconBook,
  IconCheck,
  IconChevronDown,
  IconLoader,
  IconPin,
  IconPlus,
  IconRefresh,
  IconVolume,
  IconX,
} from '../shared/icons';
import type { DictInfo, NoteDef, ResolvedTheme } from '../shared/types';
import { NoteShadow } from './NoteShadow';

const INVALIDATED_FALLBACKS = {
  fgInvalidatedTitle: 'Folio was updated',
  fgInvalidatedDesc: 'Refresh this tab to continue looking up words.',
  fgReloadPage: 'Reload tab',
} as const;

function textOrFallback(key: keyof typeof INVALIDATED_FALLBACKS): string {
  const resolved = t(key);
  return resolved === key ? INVALIDATED_FALLBACKS[key] : resolved;
}

export type PopupPhase = 'loading' | 'results' | 'empty' | 'error';
export type AddNoteState = 'idle' | 'loading' | 'ok' | 'error';

export interface LookupPopupProps {
  phase: PopupPhase;
  expression: string;
  notes: NoteDef[];
  dicts: DictInfo[];
  dictSelected: string;
  resolvedTheme: ResolvedTheme;
  cardTheme?: CardThemeConfig;
  monolingual: boolean;
  showAnki: boolean;
  ankiConnected: boolean;
  pinned: boolean;
  contextText: string;
  addStates: Record<string, AddNoteState>;
  widthPx: number;
  errorMessage?: string;
  onDictChange: (dictName: string) => void;
  onTogglePin: () => void;
  onClose: () => void;
  onRetry: () => void;
  onPlayAudio: (nindex: number, dindex: number) => void;
  onPlaySound: (url: string) => void;
  onAddNote: (nindex: number, dindex: number) => void;
  onContextChange: (text: string) => void;
  onHeaderPointerDown: (event: PointerEvent) => void;
}

export function LookupPopup({
  phase,
  expression,
  notes,
  dicts,
  dictSelected,
  resolvedTheme,
  cardTheme,
  monolingual,
  showAnki,
  ankiConnected,
  pinned,
  contextText,
  addStates,
  widthPx,
  errorMessage,
  onDictChange,
  onTogglePin,
  onClose,
  onRetry,
  onPlayAudio,
  onPlaySound,
  onAddNote,
  onContextChange,
  onHeaderPointerDown,
}: LookupPopupProps) {
  const [contextOpen, setContextOpen] = useState(false);

  const hasDicts = dicts.length > 0;
  const displayDicts = hasDicts
    ? dicts
    : dictSelected
      ? [{ objectname: dictSelected, displayname: dictSelected }]
      : [];

  const isContextInvalidated =
    phase === 'error' && /extension context invalidated/i.test(errorMessage ?? '');

  const normalizedCardTheme = cardTheme ? normalizeCardTheme(cardTheme) : null;
  const effectiveTheme = normalizedCardTheme
    ? resolveCardThemePalette(normalizedCardTheme, resolvedTheme).resolvedMode
    : resolvedTheme;
  const cardStyleVars: Record<string, string> = {
    '--popup-width': `${widthPx}px`,
    ...(normalizedCardTheme ? buildCardThemeStyleVars(normalizedCardTheme, resolvedTheme) : {}),
  };

  return (
    <div
      class="card"
      data-surface={normalizedCardTheme?.surfaceStyle ?? 'carded'}
      role="dialog"
      aria-label={expression || t('appName')}
      style={cardStyleVars}
    >
      <div class="header" onPointerDown={onHeaderPointerDown}>
        <div
          class="dictWrap"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <select
            class="dictSelect"
            aria-label={t('fgSwitchDict')}
            value={dictSelected}
            disabled={isContextInvalidated || displayDicts.length <= 1}
            onChange={(e) => onDictChange((e.currentTarget as HTMLSelectElement).value)}
          >
            {displayDicts.map((item) => (
              <option key={item.objectname} value={item.objectname}>
                {item.displayname.replace(/\s*\(\(([^)]+)\)\)/g, ' ($1)')}
              </option>
            ))}
          </select>
        </div>

        <div
          class="headerActions"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            class="iconBtn"
            aria-label={pinned ? t('fgUnpin') : t('fgPin')}
            aria-pressed={pinned}
            title={pinned ? t('fgUnpin') : t('fgPin')}
            onClick={onTogglePin}
          >
            <IconPin size={14} />
          </button>
          <button
            type="button"
            class="iconBtn"
            aria-label={t('fgClose')}
            title={t('fgClose')}
            onClick={onClose}
          >
            <IconX size={15} />
          </button>
        </div>
      </div>

      <div class="body">
        {phase === 'loading' && (
          <div class="skeleton" role="status" aria-label={t('fgLoading')}>
            <div class="skBar skTitle" />
            <div class="skBar skMeta" />
            <div class="skBar skFull" />
            <div class="skBar skWide" />
            <div class="skBar skFull" />
          </div>
        )}

        {phase === 'empty' && (
          <div class="stateBox" role="status">
            <IconBook size={22} />
            <h3 class="stateTitle">{t('fgNoResultsTitle')}</h3>
            <p class="stateDesc">{t('fgNoResultsDesc')}</p>
          </div>
        )}

        {phase === 'error' && (
          <div class="stateBox" role="alert">
            <IconAlert size={22} />
            <h3 class="stateTitle">
              {isContextInvalidated ? textOrFallback('fgInvalidatedTitle') : t('fgErrorTitle')}
            </h3>
            <p class="stateDesc">
              {isContextInvalidated ? textOrFallback('fgInvalidatedDesc') : errorMessage || t('fgErrorDesc')}
            </p>
            <button
              type="button"
              class="retryBtn"
              onClick={isContextInvalidated ? () => window.location.reload() : onRetry}
            >
              <IconRefresh size={13} />
              <span>{isContextInvalidated ? textOrFallback('fgReloadPage') : t('fgRetry')}</span>
            </button>
          </div>
        )}

        {phase === 'results' && (
          <>
            {notes.map((note, nindex) => (
              <section key={`${nindex}-${note.expression}`} class="note">
                <div class="headSection">
                  <div class="headText">
                    <h2 class="expression">{note.expression}</h2>
                    {(note.reading || note.extrainfo) && (
                      <div class="metaLine">
                        {note.reading && <span class="reading">{note.reading}</span>}
                        {note.extrainfo && <span class="extra">{note.extrainfo}</span>}
                      </div>
                    )}
                  </div>
                  {note.audios?.some(Boolean) && (
                    <div class="audioGroup">
                      {note.audios.map((url, dindex) =>
                        url ? (
                          <button
                            key={dindex}
                            type="button"
                            class="audioBtn"
                            aria-label={t('fgPlayAudio')}
                            title={t('fgPlayAudio')}
                            onClick={() => onPlayAudio(nindex, dindex)}
                          >
                            <IconVolume size={13} />
                          </button>
                        ) : null,
                      )}
                    </div>
                  )}
                </div>

                <div class="definitions">
                  {note.definitions.map((definition, dindex) => {
                    const key = `${nindex}:${dindex}`;
                    const state = addStates[key] ?? 'idle';
                    return (
                      <div key={key} class="defCard">
                        <NoteShadow
                          css={note.css}
                          html={definition}
                          theme={effectiveTheme}
                          surfaceStyle={normalizedCardTheme?.surfaceStyle}
                          blurTranslation={normalizedCardTheme?.blurTranslation}
                          monolingual={monolingual}
                          onPlaySound={onPlaySound}
                          title={t('fgToggleTranslationHint')}
                        />
                        {showAnki && (
                          <button
                            type="button"
                            class="addBtn"
                            data-state={state}
                            disabled={!ankiConnected || state === 'loading'}
                            aria-label={
                              !ankiConnected
                                ? t('fgAddNoteDisabled')
                                : state === 'ok'
                                  ? t('fgNoteAdded')
                                  : state === 'error'
                                    ? t('fgNoteFailed')
                                    : t('fgAddNote')
                            }
                            title={
                              !ankiConnected
                                ? t('fgAddNoteDisabled')
                                : state === 'ok'
                                  ? t('fgNoteAdded')
                                  : state === 'error'
                                    ? t('fgNoteFailed')
                                    : t('fgAddNote')
                            }
                            onClick={() => onAddNote(nindex, dindex)}
                          >
                            {state === 'loading' ? (
                              <IconLoader size={13} class="spin" />
                            ) : state === 'ok' ? (
                              <IconCheck size={14} />
                            ) : state === 'error' ? (
                              <IconAlert size={14} />
                            ) : (
                              <IconPlus size={14} />
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
            <div class="hintRow">{t('fgToggleTranslationHint')}</div>
          </>
        )}
      </div>

      {phase === 'results' && (
        <div class="contextSection">
          <button
            type="button"
            class="contextToggle"
            aria-expanded={contextOpen}
            onClick={() => setContextOpen((open) => !open)}
          >
            <span class="contextLabel">{t('fgContextLabel')}</span>
            <span class="contextPreview">{contextText}</span>
            <span class="contextChevron" data-open={contextOpen ? 'true' : 'false'}>
              <IconChevronDown size={14} />
            </span>
          </button>
          {contextOpen && (
            <div class="contextEditorWrap">
              <textarea
                class="contextTextarea"
                value={contextText}
                placeholder={t('fgContextPlaceholder')}
                onInput={(e) => onContextChange((e.currentTarget as HTMLTextAreaElement).value)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
