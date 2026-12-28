import { useMemo, useState } from 'preact/hooks';
import { Button, StatusBadge, ToggleSwitch, uiStyles } from '../shared/components';
import { SYSTEM_SCRIPTS } from '../shared/constants';
import { t } from '../shared/i18n';
import { IconLoader, IconSearch } from '../shared/icons';
import type { ScriptCategory } from '../shared/types';
import styles from './options.module.css';

type FilterKind = 'all' | 'active' | ScriptCategory;

function parseCsv(raw: string): string[] {
  return Array.from(
    new Set(
      (raw || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  );
}

interface ScriptsSectionProps {
  sysDraft: string;
  dirty: boolean;
  reloading: boolean;
  reloadStatus: 'idle' | 'ok' | 'error';
  onSysChange: (nextCsv: string) => void;
  onDiscard: () => void;
  onApply: () => void;
}

export function ScriptsSection({
  sysDraft,
  dirty,
  reloading,
  reloadStatus,
  onSysChange,
  onDiscard,
  onApply,
}: ScriptsSectionProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKind>('all');

  const enabledTokens = useMemo(() => parseCsv(sysDraft), [sysDraft]);
  const activeIds = useMemo(() => {
    const set = new Set<string>(['enen_Oxford']);
    for (const token of enabledTokens) {
      set.add(token.startsWith('lib://') ? token.slice('lib://'.length) : token);
    }
    return set;
  }, [enabledTokens]);

  const filteredScripts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SYSTEM_SCRIPTS.filter((script) => {
      const isActive = activeIds.has(script.id);
      if (filter === 'active' && !isActive) return false;
      if (filter !== 'all' && filter !== 'active' && script.category !== filter) return false;
      if (!q) return true;
      const desc = t(script.id).toLowerCase();
      return script.id.toLowerCase().includes(q) || desc.includes(q);
    });
  }, [query, filter, activeIds]);

  const toggleScript = (id: string, checked: boolean) => {
    if (id === 'enen_Oxford') return;
    const nextTokens: string[] = [];
    for (const script of SYSTEM_SCRIPTS) {
      if (script.isDefault) {
        nextTokens.push(script.id);
        continue;
      }
      if (script.id === id ? checked : activeIds.has(script.id)) {
        nextTokens.push(script.id);
      }
    }
    onSysChange(nextTokens.join(','));
  };

  const activeCount = SYSTEM_SCRIPTS.filter((script) => activeIds.has(script.id)).length;

  const filters: Array<{ id: FilterKind; label: string }> = [
    { id: 'all', label: t('scriptsFilterAll') },
    { id: 'active', label: t('scriptsFilterActive') },
    { id: 'envn', label: 'EN→VN' },
    { id: 'enen', label: t('scriptsFilterEnEn') },
  ];

  return (
    <div class={styles.sectionStack}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <div>
            <h2 class={styles.cardTitle}>{t('grpSysScripts')}</h2>
          </div>
          <StatusBadge tone="accent">{t('scriptsActiveCount', [String(activeCount)])}</StatusBadge>
        </div>

        <div class={styles.toolbar}>
          <div class={styles.searchWrap}>
            <IconSearch size={14} class={styles.searchIcon} />
            <input
              type="search"
              class={`${uiStyles.input} ${styles.searchInput}`}
              value={query}
              placeholder={t('scriptsSearchPlaceholder')}
              onInput={(e) => setQuery((e.currentTarget as HTMLInputElement).value)}
            />
          </div>
          <div class={styles.filterChips} role="group">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                class={styles.chip}
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div class={styles.scriptList}>
          {filteredScripts.length === 0 ? (
            <div class={styles.emptyState}>{t('scriptsEmptyMatch')}</div>
          ) : (
            filteredScripts.map((script) => {
              const isActive = activeIds.has(script.id);
              return (
                <div key={script.id} class={styles.scriptRow}>
                  <div class={styles.scriptMeta}>
                    <div class={styles.scriptNameRow}>
                      <span class={styles.scriptId}>{script.id}</span>
                      {script.isBuiltin && <StatusBadge tone="neutral">{t('scriptsBuiltinBadge')}</StatusBadge>}
                    </div>
                    <div class={styles.scriptDesc}>{t(script.id)}</div>
                  </div>
                  <ToggleSwitch
                    checked={isActive}
                    disabled={script.isDefault}
                    label={script.id}
                    onChange={(checked) => toggleScript(script.id, checked)}
                  />
                </div>
              );
            })
          )}
        </div>
      </section>

      {reloadStatus === 'ok' && !dirty && (
        <div class={`${styles.callout} ${styles.calloutNeutral}`} role="status">
          {t('scriptsReloaded')}
        </div>
      )}
      {reloadStatus === 'error' && (
        <div class={styles.callout} role="alert">
          {t('scriptsReloadFailed')}
        </div>
      )}

      {(dirty || reloading) && (
        <div class={styles.stickyBar} role="status">
          <span class={styles.stickyText}>
            {reloading ? t('scriptsReloading') : t('scriptsDirtyNotice')}
          </span>
          <Button variant="ghost" size="small" disabled={reloading} onClick={onDiscard}>
            {t('btnDiscard')}
          </Button>
          <Button variant="primary" size="small" disabled={reloading} onClick={onApply}>
            {reloading && <IconLoader size={13} class={styles.spin} />}
            <span>{t('btnApplyReload')}</span>
          </Button>
        </div>
      )}
    </div>
  );
}
