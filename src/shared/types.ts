import type { CardThemeConfig, PopupThemeConfig } from './cardTheme';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';
export type PopupSize = 'compact' | 'comfortable' | 'large';
export type ServiceKind = 'none' | 'ankiconnect' | string;

export interface DictInfo {
  objectname: string;
  displayname: string;
}

export interface ODHOptions {
  enabled: boolean;
  mouseselection: boolean;
  maxcontext: string;
  maxexample: string;
  monolingual: string;
  autoTranslateVi: boolean;
  translateDefinitions: boolean;
  translateExamples: boolean;
  translateContext: boolean;
  targetLang: string;
  preferredaudio: string;
  services: ServiceKind;
  id?: string;
  password?: string;
  ankiconnecturl: string;
  duplicate: string;
  tags: string;
  deckname: string;
  typename: string;
  expression: string;
  reading: string;
  extrainfo: string;
  definition: string;
  definitions: string;
  sentence: string;
  url: string;
  audio: string;
  sysscripts: string;
  dictSelected: string;
  dictNamelist: DictInfo[];
  theme: ThemeMode;
  popupSize: PopupSize;
  popupTheme?: PopupThemeConfig;
  cardTheme?: CardThemeConfig;
  cardCssBackup?: Record<string, string>;
  [key: string]: unknown;
}

export interface NoteDef {
  css: string;
  expression: string;
  reading: string;
  extrainfo: string;
  definitions: string[];
  sentence: string;
  url: string;
  audios: string[];
}

export type OdhErrorKind =
  | 'not-found'
  | 'not-ready'
  | 'missing-data'
  | 'network'
  | 'handler-error'
  | 'timeout'
  | 'protocol-error'
  | 'unknown';

export interface OdhReplyOk<T = unknown> {
  __odhReply: true;
  ok: true;
  value: T;
}

export interface OdhReplyFail {
  __odhReply: true;
  ok: false;
  error: {
    kind: OdhErrorKind;
    message: string;
  };
}

export type OdhReply<T = unknown> = OdhReplyOk<T> | OdhReplyFail;

export interface AnkiConnectBundle {
  version: number | null;
  decks: string[];
  models: string[];
  fields: string[];
}

export interface AnkiModelPreview {
  modelName: string;
  front: string;
  back: string;
  css: string;
}

export type ScriptCategory = 'builtin' | 'envn' | 'enen';

export interface ScriptMeta {
  id: string;
  category: ScriptCategory;
  isDefault?: boolean;
  isBuiltin?: boolean;
}
