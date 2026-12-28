export function t(key: string, substitutions?: string | string[]): string {
  try {
    if (typeof chrome !== 'undefined' && chrome.i18n && typeof chrome.i18n.getMessage === 'function') {
      const value = chrome.i18n.getMessage(key, substitutions);
      if (value) return value;
    }
  } catch {
    // Fallback to key in test/standalone environments.
  }
  return key;
}

export type DocLang = 'zh_CN' | 'en' | 'zh_TW';

export function detectDocLang(): DocLang {
  try {
    const uiLang = (chrome?.i18n?.getUILanguage?.() || navigator.language || 'en').toLowerCase();
    if (uiLang.startsWith('zh-tw') || uiLang.startsWith('zh-hk') || uiLang.startsWith('zh-hant')) {
      return 'zh_TW';
    }
    if (uiLang.startsWith('zh')) {
      return 'zh_CN';
    }
  } catch {
    // Default to English.
  }
  return 'en';
}

export function getExtensionVersion(): string {
  try {
    return chrome?.runtime?.getManifest?.().version || '1.0.1';
  } catch {
    return '1.0.1';
  }
}
