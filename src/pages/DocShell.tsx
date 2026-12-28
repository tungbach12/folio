import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { type DocLang, getExtensionVersion } from '../shared/i18n';
import { loadOptions } from '../shared/messaging';
import { applyThemeAttribute, normalizeTheme } from '../shared/theme';
import styles from './doc.module.css';

interface DocShellProps {
  lang: DocLang;
  onLangChange: (lang: DocLang) => void;
  title: string;
  children: ComponentChildren;
}

const LANG_OPTIONS: Array<{ value: DocLang; label: string }> = [
  { value: 'en', label: 'English' },
  { value: 'zh_CN', label: '简体中文' },
  { value: 'zh_TW', label: '繁體中文' },
];

export function DocShell({ lang, onLangChange, title, children }: DocShellProps) {
  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    let active = true;
    loadOptions()
      .then((opts) => {
        if (active) applyThemeAttribute(document.documentElement, normalizeTheme(opts.theme));
      })
      .catch(() => {
        if (active) applyThemeAttribute(document.documentElement, 'system');
      });
    return () => {
      active = false;
    };
  }, []);

  const version = getExtensionVersion();

  return (
    <div class={styles.page}>
      <header class={styles.topBar}>
        <div class={styles.brand}>
          <img class={styles.brandIcon} src="../img/icon48.png" alt="" />
          <span class={styles.brandTitle}>Folio</span>
        </div>

        <div class={styles.langTabs} role="group" aria-label="Language">
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              class={styles.langBtn}
              aria-pressed={lang === opt.value}
              onClick={() => onLangChange(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </header>

      <article class={styles.sheet}>{children}</article>

      <footer class={styles.metaFooter}>
        <nav class={styles.navLinks}>
          <a href="options.html">Settings</a>
          <a href="guide.html">Guide</a>
          <a href="update.html">Release Notes</a>
          <a href="legal.html">Legal</a>
        </nav>
        <span>v{version}</span>
      </footer>
    </div>
  );
}

export { styles as docStyles };
