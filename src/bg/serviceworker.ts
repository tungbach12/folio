import { DEFAULT_SYS_SCRIPTS, TO_FRONTEND, TO_WORKER } from '../shared/constants';
import { odhFail, odhLog, odhOk } from '../shared/envelope';
import {
  loadOptions,
  sanitizeFrontendOptions,
  saveOptions,
  sendOffscreenRequest,
} from '../shared/messaging';
import type { NoteDef, ODHOptions } from '../shared/types';
import { Ankiconnect } from './ankiconnect';
import { buildDictList, DICT_ADAPTERS, resolveEnabledDictIds } from './dicts';
import type { HtmlParserKind } from './dicts/types';
import { escapeHtml } from './dicts/types';
import { LookupCache } from './lookupCache';
import {
  appendViTranslationsToNotes,
  cleanPlainText,
  normalizeTargetLang,
  translateEnTo,
} from './translate';

let creatingOffscreen: Promise<void> | null = null;

async function ensureOffscreenDocument(): Promise<void> {
  const path = '/bg/offscreen.html';
  const offscreenUrl = chrome.runtime.getURL(path);
  const existing = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [offscreenUrl],
  });
  if (existing.length > 0) return;

  if (creatingOffscreen) {
    await creatingOffscreen;
    return;
  }

  creatingOffscreen = chrome.offscreen.createDocument({
    url: path,
    reasons: [chrome.offscreen.Reason.DOM_PARSER, chrome.offscreen.Reason.AUDIO_PLAYBACK],
    justification: 'Parse HTML dictionary responses and play pronunciation audio.',
  });
  try {
    await creatingOffscreen;
  } finally {
    creatingOffscreen = null;
  }
}

/**
 * Match exact extension page URLs first because `open_in_tab: true` options pages
 * also carry `sender.tab`; content scripts fall through to the `sender.tab` check.
 */
export function senderSource(sender: chrome.runtime.MessageSender | undefined): string | null {
  if (!sender || sender.id !== chrome.runtime.id) return null;
  switch (sender.url) {
    case chrome.runtime.getURL('bg/options.html'):
      return 'options';
    case chrome.runtime.getURL('bg/popup.html'):
      return 'popup';
    case chrome.runtime.getURL('bg/offscreen.html'):
      return 'offscreen';
  }
  if (sender.tab) return 'frontend';
  return null;
}

type HandlerParams = Record<string, unknown> & { callback: (response: unknown) => void };
type HandlerFn = (params: HandlerParams) => Promise<void> | void;

export class ODHServiceworker {
  options: ODHOptions | null = null;
  target: Ankiconnect | null = null;
  ankiconnect = new Ankiconnect();
  cache = new LookupCache();

  private initInFlight: Promise<void> | null = null;
  private inFlightLookups = new Map<string, Promise<NoteDef[]>>();
  private activeControllers = new Map<string, AbortController>();

  constructor() {
    chrome.runtime.onMessage.addListener((req, sender, cb) => this.onMessage(req, sender, cb));
    chrome.runtime.onInstalled.addListener((details) => this.onInstalled(details));
    chrome.tabs.onCreated.addListener((tab) => {
      if (typeof tab.id === 'number') this.onTabReady(tab.id);
    });
    chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
      if (changeInfo.status === 'complete') this.onTabReady(tabId);
    });
    chrome.commands.onCommand.addListener((command) => {
      void this.onCommand(command);
    });
  }

  private async ensureReady(): Promise<ODHOptions> {
    if (this.options) return this.options;
    this.initInFlight ??= (async () => {
      try {
        const loaded = await loadOptions();
        await this.applyOptions(loaded, { initialLoad: true });
      } finally {
        this.initInFlight = null;
      }
    })();
    await this.initInFlight;
    if (!this.options) {
      throw new Error('Options failed to initialize');
    }
    return this.options;
  }

  private locale(): string {
    try {
      return chrome.i18n.getUILanguage() || 'en';
    } catch {
      return 'en';
    }
  }

  private onInstalled(details: chrome.runtime.InstalledDetails): void {
    if (details.reason === 'install') {
      void chrome.tabs.create({ url: chrome.runtime.getURL('bg/guide.html') });
    } else if (details.reason === 'update') {
      void chrome.tabs.create({ url: chrome.runtime.getURL('bg/update.html') });
    }
  }

  private async onCommand(command: string): Promise<void> {
    if (command !== 'enabled') return;
    try {
      const current = await this.ensureReady();
      const next: ODHOptions = { ...current, enabled: !current.enabled };
      this.options = next;
      this.broadcastFrontendOptions(next);
      await saveOptions(next);
    } catch {
      console.error('Unable to save shortcut settings.');
    }
  }

  private onTabReady(tabId: number): void {
    if (!this.options) return;
    this.sendToTab(tabId, {
      action: 'setFrontendOptions',
      params: { options: sanitizeFrontendOptions(this.options) },
      target: TO_FRONTEND,
    });
  }

  private sendToTab(tabId: number, request: Record<string, unknown>): void {
    try {
      chrome.tabs.sendMessage(tabId, request, () => {
        void chrome.runtime.lastError;
      });
    } catch {
      // Tab may not host a content script.
    }
  }

  private broadcastFrontendOptions(options: ODHOptions): void {
    try {
      chrome.action.setBadgeText({ text: options.enabled ? '' : 'off' });
    } catch {
      // Ignore outside full extension context.
    }
    const payload = {
      action: 'setFrontendOptions',
      params: { options: sanitizeFrontendOptions(options) },
      target: TO_FRONTEND,
    };
    chrome.tabs.query({ url: ['*://*/*', 'file://*/*'] }, (tabs) => {
      for (const tab of tabs) {
        if (typeof tab.id === 'number') this.sendToTab(tab.id, payload);
      }
    });
  }

  private formatNote(notedef: NoteDef): Record<string, unknown> | null {
    const options = this.options;
    if (!options || !options.deckname || !options.typename || !options.expression) return null;

    const note: Record<string, unknown> = {
      deckName: options.deckname,
      modelName: options.typename,
      options: { allowDuplicate: String(options.duplicate) === '1' },
      fields: {} as Record<string, string>,
      tags: options.tags.trim() ? options.tags.trim().split(/\s+/) : [],
    };

    const fields = note.fields as Record<string, string>;
    for (const key of ['expression', 'reading', 'extrainfo', 'definition', 'definitions', 'sentence', 'url'] as const) {
      const targetField = String(options[key] ?? '');
      if (!targetField) continue;
      fields[targetField] = String((notedef as unknown as Record<string, unknown>)[key] ?? '');
    }

    const audioField = String(options.audio ?? '');
    if (audioField && Array.isArray(notedef.audios) && notedef.audios.length > 0) {
      fields[audioField] = '';
      const preferred = Number(options.preferredaudio);
      const index = preferred && notedef.audios[preferred] ? preferred : 0;
      const url = notedef.audios[index];
      note.audio = {
        url,
        filename: `ODH_${options.dictSelected}_${encodeURIComponent(notedef.expression)}_${index}.mp3`,
        fields: [audioField],
      };
    }

    return note;
  }

  async applyOptions(incoming: ODHOptions, { initialLoad = false } = {}): Promise<ODHOptions> {
    const prev = this.options;
    let next: ODHOptions = { ...incoming };

    this.target = next.services === 'ankiconnect' ? this.ankiconnect : null;
    const serviceChanged =
      !prev || prev.services !== next.services || prev.ankiconnecturl !== next.ankiconnecturl;
    if (serviceChanged && this.target) {
      this.target.initConnection(next);
    }

    const rawSys = String(next.sysscripts || '');
    const hadAnyLocal = rawSys
      .split(',')
      .map((s) => s.trim())
      .some((s) => s.length > 0 && !s.includes('://'));

    let enabledIds = resolveEnabledDictIds(rawSys);
    if (initialLoad && hadAnyLocal && enabledIds.length === 1 && !rawSys.includes('enen_Oxford')) {
      // Auto-migrate profiles that only had removed legacy CN/MDX scripts.
      next = { ...next, sysscripts: DEFAULT_SYS_SCRIPTS };
      enabledIds = resolveEnabledDictIds(DEFAULT_SYS_SCRIPTS);
    } else {
      const cleaned = enabledIds.join(',');
      if (cleaned !== rawSys) {
        next = { ...next, sysscripts: cleaned };
      }
    }

    const dictList = buildDictList(enabledIds, this.locale());
    const idsSet = new Set(dictList.map((d) => d.objectname));
    next.dictNamelist = dictList;
    next.dictSelected = idsSet.has(next.dictSelected) ? next.dictSelected : (dictList[0]?.objectname ?? 'enen_Oxford');

    const maxExampleChanged = !prev || String(prev.maxexample) !== String(next.maxexample);
    if (maxExampleChanged) {
      this.cache.clear();
      this.inFlightLookups.clear();
    }

    this.options = next;
    await saveOptions(next);
    this.broadcastFrontendOptions(next);
    return next;
  }

  private async parseHtmlViaOffscreen(
    parser: HtmlParserKind,
    html: string,
    word: string,
    maxexample: number,
  ): Promise<NoteDef[]> {
    await ensureOffscreenDocument();
    return sendOffscreenRequest<NoteDef[]>('parseHtml', { parser, html, word, maxexample });
  }

  async findTerm(expression: string, cancelScope = 'global'): Promise<NoteDef[]> {
    const options = await this.ensureReady();
    const dictId = DICT_ADAPTERS.has(options.dictSelected) ? options.dictSelected : 'enen_Oxford';
    const adapter = DICT_ADAPTERS.get(dictId);
    if (!adapter) return [];

    const maxexample = Number(options.maxexample ?? 2);
    const targetLang = normalizeTargetLang(options.targetLang);
    const trDefs = options.translateDefinitions !== false;
    const trExamples = options.translateExamples !== false;
    const autoTranslate = dictId.startsWith('enen_') && options.autoTranslateVi !== false && (trDefs || trExamples);
    const partsKey = `${trDefs ? 'd' : ''}${trExamples ? 'e' : ''}`;
    const cacheTag = autoTranslate
      ? `tr:${targetLang}:${partsKey}`
      : dictId === 'envn_GoogleTranslate'
        ? `tr:${targetLang}`
        : 'en';
    const cacheKey = `${dictId}::${maxexample}::${cacheTag}::${expression}`;

    await this.cache.ensureHydrated();
    const cached = this.cache.get(cacheKey);
    if (cached !== undefined) return cached;

    const existing = this.inFlightLookups.get(cacheKey);
    if (existing) return existing;

    // Abort any slower superseded lookup from the same tab so sockets are freed immediately.
    const prevController = this.activeControllers.get(cancelScope);
    if (prevController) prevController.abort();
    const controller = new AbortController();
    this.activeControllers.set(cancelScope, controller);

    const pending = adapter
      .findTerm(expression, {
        maxexample,
        targetLang,
        signal: controller.signal,
        parseHtml: (parser, html, w, max) => this.parseHtmlViaOffscreen(parser, html, w, max),
      })
      .then(async (notes) => {
        const result = Array.isArray(notes) ? notes : [];
        if (autoTranslate && result.length > 0) {
          const translated = await appendViTranslationsToNotes(result, controller.signal, targetLang, {
            definitions: trDefs,
            examples: trExamples,
          });
          if (translated.complete) {
            this.cache.set(cacheKey, translated.notes);
          }
          return translated.notes;
        }
        this.cache.set(cacheKey, result);
        return result;
      })
      .finally(() => {
        if (this.inFlightLookups.get(cacheKey) === pending) {
          this.inFlightLookups.delete(cacheKey);
        }
        if (this.activeControllers.get(cancelScope) === controller) {
          this.activeControllers.delete(cancelScope);
        }
      });

    this.inFlightLookups.set(cacheKey, pending);
    return pending;
  }

  onMessage(
    request: { target?: string; action?: string; params?: Record<string, unknown> },
    sender: chrome.runtime.MessageSender,
    callback: (response: unknown) => void,
  ): boolean | undefined {
    if (!sender || sender.id !== chrome.runtime.id) return undefined;
    if (!request || request.target !== TO_WORKER) return undefined;

    let answered = false;
    const replyOnce = (payload: unknown) => {
      if (answered) return;
      answered = true;
      callback(payload);
    };
    const fail = (kind: string, detail: unknown) => replyOnce(odhFail(kind, detail));

    const { action, params } = request;
    if (!action || !params || typeof params !== 'object') {
      fail('unknown', `Missing params for action: ${String(action)}`);
      return true;
    }

    const source = senderSource(sender);
    const handlerName = source ? `${source}_${action}` : '';
    const method = handlerName ? (this as unknown as Record<string, HandlerFn | undefined>)[handlerName] : undefined;

    if (typeof method !== 'function') {
      console.warn('UNAUTHORIZED', { source: source || 'unrecognized', action, url: sender.url, tab: Boolean(sender.tab) });
      fail('handler-error', `Action not allowed for source: ${action}`);
      return true;
    }

    const fullParams: HandlerParams = {
      ...params,
      __senderTabId: sender.tab?.id,
      callback: replyOnce,
    };

    try {
      Promise.resolve(method.call(this, fullParams)).catch((error: unknown) => {
        console.error('Handler threw:', action, (error as { message?: string } | null)?.message);
        fail('handler-error', error);
      });
    } catch (error) {
      console.error('Handler threw:', action, (error as { message?: string } | null)?.message);
      fail('handler-error', error);
    }
    return true;
  }

  // --- Frontend handlers ---------------------------------------------------

  async frontend_getTranslation(params: HandlerParams): Promise<void> {
    const raw = typeof params.expression === 'string' ? params.expression : '';
    const expression = raw.endsWith('.') ? raw.slice(0, -1) : raw;
    const scope = typeof params.__senderTabId === 'number' ? `tab:${params.__senderTabId}` : 'global';
    try {
      const notes = await this.findTerm(expression, scope);
      params.callback(odhOk(notes));
    } catch (error) {
      const err = error as { name?: string; kind?: string } | null;
      if (err?.name === 'AbortError') {
        params.callback(odhOk([]));
        return;
      }
      console.error('Translation lookup failed:', odhLog('getTranslation', error, err?.kind));
      params.callback(odhFail(err?.kind ?? 'network', error));
    }
  }

  async frontend_getFrontendOptions(params: HandlerParams): Promise<void> {
    const options = await this.ensureReady();
    params.callback(odhOk(sanitizeFrontendOptions(options)));
  }

  async frontend_setDictionary(params: HandlerParams): Promise<void> {
    const dictName = typeof params.dictName === 'string' ? params.dictName.trim() : '';
    if (!dictName) {
      params.callback(odhFail('handler-error', 'Invalid dictionary name'));
      return;
    }
    const current = await this.ensureReady();
    const isLoaded = current.dictNamelist.some((item) => item.objectname === dictName);
    if (!isLoaded || !DICT_ADAPTERS.has(dictName)) {
      params.callback(odhFail('not-ready', `Dictionary is not loaded: ${dictName}`));
      return;
    }
    const next: ODHOptions = { ...current, dictSelected: dictName };
    await saveOptions(next);
    this.options = next;
    this.broadcastFrontendOptions(next);
    params.callback(odhOk(dictName));
  }

  async frontend_addNote(params: HandlerParams): Promise<void> {
    const options = await this.ensureReady();
    if (!this.target) {
      params.callback(odhFail('not-ready', 'No Anki service is configured'));
      return;
    }
    const rawDef = params.notedef as NoteDef;
    let notedef = rawDef;
    const shouldTranslateContext =
      options.autoTranslateVi !== false
      && options.translateContext !== false
      && Boolean(options.sentence)
      && typeof rawDef?.sentence === 'string'
      && rawDef.sentence.trim().length > 0
      && !/class=["'][^"']*\btgt_sent\b/i.test(rawDef.sentence);

    if (shouldTranslateContext) {
      const plain = cleanPlainText(rawDef.sentence);
      if (plain) {
        const controller = new AbortController();
        const translated = await translateEnTo(plain, normalizeTargetLang(options.targetLang), controller.signal);
        if (translated?.text) {
          notedef = {
            ...rawDef,
            sentence: `${rawDef.sentence}<span class="tgt_sent">${escapeHtml(translated.text)}</span>`,
          };
        }
      }
    }

    const note = this.formatNote(notedef);
    try {
      const result = await this.target.addNote(note);
      params.callback(odhOk(result));
    } catch (error) {
      console.error('Add note failed:', odhLog('addNote', error));
      params.callback(odhFail('network', error));
    }
  }

  async frontend_playAudio(params: HandlerParams): Promise<void> {
    const url = typeof params.url === 'string' ? params.url : '';
    if (!url) {
      params.callback(odhFail('handler-error', 'Missing audio URL'));
      return;
    }
    await ensureOffscreenDocument();
    const result = await sendOffscreenRequest<string>('playAudio', { url });
    params.callback(odhOk(result));
  }

  async frontend_getVersion(params: HandlerParams): Promise<void> {
    await this.options_getVersion(params);
  }

  // --- Options & popup handlers -------------------------------------------

  async options_optionsChanged(params: HandlerParams): Promise<void> {
    try {
      const applied = await this.applyOptions(params.options as ODHOptions);
      params.callback(odhOk(applied));
    } catch (error) {
      console.error('Unable to save settings.');
      params.callback(odhFail('handler-error', error));
    }
  }

  async options_getAnkiMetadata(params: HandlerParams): Promise<void> {
    await this.ensureReady();
    if (!this.target) {
      params.callback(odhFail('not-ready', 'No Anki service is configured'));
      return;
    }
    const modelName = typeof params.modelName === 'string' ? params.modelName : this.options?.typename;
    params.callback(odhOk(await this.target.getMetadataBundle(modelName)));
  }

  async options_getDeckNames(params: HandlerParams): Promise<void> {
    await this.ensureReady();
    if (!this.target) {
      params.callback(odhFail('not-ready', 'No Anki service is configured'));
      return;
    }
    params.callback(odhOk(await this.target.getDeckNames()));
  }

  async options_getModelNames(params: HandlerParams): Promise<void> {
    await this.ensureReady();
    if (!this.target) {
      params.callback(odhFail('not-ready', 'No Anki service is configured'));
      return;
    }
    params.callback(odhOk(await this.target.getModelNames()));
  }

  async options_getModelFieldNames(params: HandlerParams): Promise<void> {
    await this.ensureReady();
    if (!this.target) {
      params.callback(odhFail('not-ready', 'No Anki service is configured'));
      return;
    }
    params.callback(odhOk(await this.target.getModelFieldNames(String(params.modelName ?? ''))));
  }

  async options_getModelPreview(params: HandlerParams): Promise<void> {
    await this.ensureReady();
    if (!this.target) {
      params.callback(odhFail('not-ready', 'No Anki service is configured'));
      return;
    }
    params.callback(odhOk(await this.target.getModelPreview(String(params.modelName ?? ''))));
  }

  async options_ensureDefaultModel(params: HandlerParams): Promise<void> {
    await this.ensureReady();
    if (!this.target) {
      params.callback(odhFail('not-ready', 'No Anki service is configured'));
      return;
    }
    params.callback(odhOk(await this.target.ensureDefaultModel()));
  }

  async options_applyModelTheme(params: HandlerParams): Promise<void> {
    await this.ensureReady();
    if (!this.target) {
      params.callback(odhFail('not-ready', 'No Anki service is configured'));
      return;
    }
    const modelName = String(params.modelName ?? '').trim();
    const css = String(params.css ?? '');
    const front = typeof params.front === 'string' ? params.front : undefined;
    const back = typeof params.back === 'string' ? params.back : undefined;
    params.callback(odhOk(await this.target.applyModelTheme({ modelName, css, front, back })));
  }

  async options_getVersion(params: HandlerParams): Promise<void> {
    await this.ensureReady();
    if (!this.target) {
      params.callback(odhFail('not-ready', 'No Anki service is configured'));
      return;
    }
    params.callback(odhOk(await this.target.getVersion()));
  }

  async popup_optionsChanged(params: HandlerParams): Promise<void> {
    await this.options_optionsChanged(params);
  }

  async popup_getDeckNames(params: HandlerParams): Promise<void> {
    await this.options_getDeckNames(params);
  }

  async popup_getVersion(params: HandlerParams): Promise<void> {
    await this.options_getVersion(params);
  }
}

// Only auto-start inside a real extension worker context (tests import the class cleanly).
if (typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.id === 'string') {
  new ODHServiceworker();
}
