import type { ODHOptions, PopupSize, ScriptMeta } from './types';

export const TO_WORKER = 'serviceworker' as const;
export const TO_OFFSCREEN = 'offscreen' as const;
export const TO_FRONTEND = 'frontend' as const;

export const ODH_ENVELOPE_TAG = '__odhReply' as const;
export const ODH_DEFAULT_REQUEST_TIMEOUT_MS = 8000;
export const ODH_UI_REQUEST_TIMEOUT_MS = 10000;

export const SYSTEM_SCRIPTS: readonly ScriptMeta[] = [
  { id: 'enen_Oxford', category: 'enen', isDefault: true },
  { id: 'envn_TraCau', category: 'envn' },
  { id: 'envn_GoogleTranslate', category: 'envn' },
  { id: 'enen_FreeDict', category: 'enen' },
  { id: 'enen_Longman', category: 'enen' },
  { id: 'enen_UrbanDict', category: 'enen' },
  { id: 'general_Makenotes', category: 'builtin', isBuiltin: true },
] as const;

export const DEFAULT_SYS_SCRIPTS = SYSTEM_SCRIPTS.map((s) => s.id).join(',');

export const POPUP_WIDTH_PX: Record<PopupSize, number> = {
  compact: 340,
  comfortable: 400,
  large: 460,
};

export const DEFAULT_TARGET_LANG = 'vi' as const;

export const TARGET_LANGUAGES = [
  { code: 'vi', label: 'Tiếng Việt (VI)' },
  { code: 'zh-CN', label: '中文 简体 (ZH-CN)' },
  { code: 'zh-TW', label: '中文 繁體 (ZH-TW)' },
  { code: 'ja', label: '日本語 (JA)' },
  { code: 'ko', label: '한국어 (KO)' },
  { code: 'fr', label: 'Français (FR)' },
  { code: 'de', label: 'Deutsch (DE)' },
  { code: 'es', label: 'Español (ES)' },
  { code: 'ru', label: 'Русский (RU)' },
  { code: 'th', label: 'ไทย (TH)' },
] as const;

export const DEFAULT_OPTIONS: ODHOptions = {
  enabled: true,
  mouseselection: true,
  maxcontext: '1',
  maxexample: '2',
  monolingual: '0',
  autoTranslateVi: true,
  translateDefinitions: true,
  translateExamples: true,
  translateContext: true,
  targetLang: DEFAULT_TARGET_LANG,
  preferredaudio: '0',
  services: 'none',
  id: '',
  password: '',
  ankiconnecturl: 'http://127.0.0.1:8765',
  duplicate: '1',
  tags: 'Folio',
  deckname: 'Default',
  typename: 'Basic',
  expression: 'Front',
  reading: '',
  extrainfo: '',
  definition: 'Back',
  definitions: '',
  sentence: '',
  url: '',
  audio: '',
  sysscripts: DEFAULT_SYS_SCRIPTS,
  dictSelected: 'enen_Oxford',
  dictNamelist: [],
  theme: 'system',
  popupSize: 'comfortable',
};

export const ANKI_FIELD_KEYS = [
  'expression',
  'reading',
  'definition',
  'definitions',
  'sentence',
  'extrainfo',
  'url',
  'audio',
] as const;

export type AnkiFieldKey = (typeof ANKI_FIELD_KEYS)[number];
export const SENSITIVE_OPTION_KEYS = ['id', 'password', 'ankiconnecturl'] as const;
