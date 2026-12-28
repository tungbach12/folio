import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_OPTIONS } from '../shared/constants';
import { odhFail, odhOk, odhUnwrap } from '../shared/envelope';
import type { NoteDef, ODHOptions } from '../shared/types';
import { Ankiconnect } from './ankiconnect';
import { parseFreeDictResponse } from './dicts/enen_FreeDict';
import { parseUrbanResponse } from './dicts/enen_UrbanDict';
import { envnGoogleTranslate } from './dicts/envn_GoogleTranslate';
import { parseTraCauResponse } from './dicts/envn_TraCau';
import { generalMakenotes } from './dicts/general_Makenotes';
import { parseLongmanHtml, parseOxfordHtml } from './dicts/parsers';
import { LookupCache } from './lookupCache';
import { ODHServiceworker, senderSource } from './serviceworker';
import { appendViTranslationsToNotes, extractEngTranText, translateEnToVi } from './translate';

function sampleNote(expr: string): NoteDef {
  return {
    css: '',
    expression: expr,
    reading: '',
    extrainfo: '',
    definitions: [`<b>${expr}</b>`],
    sentence: '',
    url: '',
    audios: [],
  };
}

function makeChromeStub(initial: Partial<ODHOptions> = {}) {
  const runtimeId = 'test-ext-id';
  const stored: Record<string, unknown> = { ...DEFAULT_OPTIONS, ...initial };
  const sessionData: Record<string, unknown> = {};
  const event = { addListener: vi.fn() };
  return {
    stored,
    sessionData,
    chrome: {
      runtime: {
        id: runtimeId,
        lastError: undefined,
        getURL: (p: string) => `chrome-extension://${runtimeId}/${p}`,
        getContexts: vi.fn(async () => []),
        onMessage: event,
        onInstalled: event,
        sendMessage: vi.fn(async () => odhOk([])),
      },
      storage: {
        local: {
          get: vi.fn((_k: unknown, cb: (res: Record<string, unknown>) => void) => cb(structuredClone(stored))),
          set: vi.fn((items: Record<string, unknown>, cb: () => void) => {
            Object.assign(stored, structuredClone(items));
            cb();
          }),
        },
        session: {
          get: vi.fn((key: string, cb: (res: Record<string, unknown>) => void) => cb({ [key]: sessionData[key] })),
          set: vi.fn(async (items: Record<string, unknown>) => {
            Object.assign(sessionData, structuredClone(items));
          }),
          remove: vi.fn(async (key: string) => {
            delete sessionData[key];
          }),
        },
      },
      tabs: {
        onCreated: event,
        onUpdated: event,
        query: vi.fn((_f: unknown, cb: (tabs: unknown[]) => void) => cb([])),
        sendMessage: vi.fn(),
        create: vi.fn(),
      },
      commands: { onCommand: event },
      action: { setBadgeText: vi.fn() },
      i18n: { getUILanguage: () => 'en' },
      offscreen: {
        Reason: { DOM_PARSER: 'DOM_PARSER', AUDIO_PLAYBACK: 'AUDIO_PLAYBACK' },
        createDocument: vi.fn(async () => {}),
      },
    },
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('envelope helpers', () => {
  it('round-trips success and null values and throws on failures', () => {
    expect(odhUnwrap(odhOk('ok'))).toBe('ok');
    expect(odhUnwrap(odhOk(null))).toBeNull();
    expect(() => odhUnwrap(odhFail('not-ready', 'booting'))).toThrow(/booting/);
    expect(() => odhUnwrap('bare')).toThrow(/envelope/i);
  });
});

describe('LookupCache', () => {
  it('caches positive hits, expires negative hits after 60s, and hydrates from session storage', async () => {
    vi.useFakeTimers();
    const { chrome } = makeChromeStub();
    vi.stubGlobal('chrome', chrome);

    const cache = new LookupCache();
    await cache.ensureHydrated();
    cache.set('k:pos', [sampleNote('ephemeral')]);
    cache.set('k:neg', []);

    expect(cache.get('k:pos')?.[0].expression).toBe('ephemeral');
    expect(cache.get('k:neg')).toEqual([]);

    vi.advanceTimersByTime(200);
    const hydrated = new LookupCache();
    await hydrated.ensureHydrated();
    expect(hydrated.get('k:pos')?.[0].expression).toBe('ephemeral');

    vi.advanceTimersByTime(61_000);
    expect(cache.get('k:neg')).toBeUndefined();
    expect(cache.get('k:pos')?.[0].expression).toBe('ephemeral');
  });
});

describe('Ankiconnect', () => {
  it('batches version, deckNames, and modelNames into one multi request and fetches fields', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { action: string };
      if (body.action === 'multi') {
        return {
          ok: true,
          json: async () => ({
            error: null,
            result: [
              { result: 6, error: null },
              { result: ['Default', '英語'], error: null },
              { result: ['Basic', 'bản sao Basic+'], error: null },
            ],
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({ error: null, result: ['Word', 'Definition'] }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const anki = new Ankiconnect();
    const bundle = await anki.getMetadataBundle('bản sao Basic+');
    expect(bundle).toEqual({
      version: 6,
      decks: ['Default', '英語'],
      models: ['Basic', 'bản sao Basic+'],
      fields: ['Word', 'Definition'],
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('handles HTTP error statuses cleanly without crashing on invalid JSON', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 403, json: async () => ({}) })));
    const anki = new Ankiconnect();
    expect(await anki.getVersion()).toBeNull();
  });
});

describe('Dictionary adapters and parsers', () => {
  it('parses TraCau fulltext HTML without DOMParser and preserves bilingual sentences', () => {
    const notes = parseTraCauResponse(
      'ephemeral',
      {
        tratu: [{
          fields: {
            fulltext:
              '<article id="dict_ev"><table id="definition">'
              + '<tr id="pa"><td>◘</td><td>[i\'femərəl]</td></tr>'
              + '<tr id="tl"><td>*</td><td><b>tính từ</b></td></tr>'
              + '<tr id="mn"><td></td><td>phù du, chóng tàn</td></tr>'
              + '</table></article>',
          },
        }],
        sentences: [{ fields: { en: 'Fame is <em>ephemeral</em>.', vi: 'Danh vọng phù du.' } }],
      },
      1,
    );
    expect(notes).toHaveLength(1);
    expect(notes[0].reading).toBe("[i'femərəl]");
    expect(notes[0].definitions[0]).toContain('<span class="pos">tính từ</span>');
    expect(notes[0].definitions[0]).toContain('phù du, chóng tàn');
    expect(notes[0].definitions[0]).toContain('<b>ephemeral</b>');
    expect(notes[0].definitions[0]).toContain('Danh vọng phù du.');
  });

  it('parses FreeDict JSON, UrbanDict v0 JSON, Oxford HTML, Longman HTML, and Makenotes', async () => {
    const free = parseFreeDictResponse(
      'ephemeral',
      [{
        word: 'ephemeral',
        phonetic: '/əˈfɛ.mə.ɹəl/',
        phonetics: [{ audio: 'https://example.test/a.mp3' }],
        meanings: [{ partOfSpeech: 'adjective', definitions: [{ definition: 'Short-lived.', example: 'Ephemeral joy.' }] }],
      }],
      1,
    );
    expect(free[0].reading).toBe('/əˈfɛ.mə.ɹəl/');
    expect(free[0].audios).toEqual(['https://example.test/a.mp3']);

    const urban = parseUrbanResponse(
      'ephemeral',
      { list: [{ word: 'ephemeral', definition: 'Brief [moment] <script>', example: 'So [brief]' }] },
      1,
    );
    expect(urban[0].definitions[0]).toContain('Brief moment &lt;script&gt;');
    expect(urban[0].definitions[0]).not.toContain('<script>');

    const oxford = parseOxfordHtml(
      '<div class="entry"><h1 class="headword">ephemeral</h1><div class="webtop"><span class="pos">adjective</span>'
      + '<span class="phons_br"><span class="phon">/ɪˈfemərəl/</span><span data-src-mp3="https://ox/uk.mp3"></span></span></div>'
      + '<li class="sense" cefr="c1"><span class="def">short period</span><div class="examples"><span class="x">ephemeral fame</span></div></li></div>',
      'ephemeral',
      1,
    );
    expect(oxford[0].expression).toBe('ephemeral');
    expect(oxford[0].definitions[0]).toContain('C1');
    expect(oxford[0].audios).toEqual(['https://ox/uk.mp3']);

    const longman = parseLongmanHtml(
      '<div class="ldoceEntry"><div class="Head"><span class="HWD">ephemeral</span><span class="PRON">ɪˈfem</span>'
      + '<span class="POS">adjective</span><span class="brefile" data-src-mp3="https://ld/uk.mp3"></span></div>'
      + '<div class="Sense"><span class="SIGNPOST">TIME</span><span class="DEF">existing briefly</span>'
      + '<span class="EXAMPLE"><span class="speaker">Play</span>ephemeral fame</span></div></div>',
      'ephemeral',
      1,
    );
    expect(longman[0].definitions[0]).toContain('TIME');
    expect(longman[0].definitions[0]).not.toContain('Play');
    expect(longman[0].audios).toEqual(['https://ld/uk.mp3']);

    const made = await generalMakenotes.findTerm('hello', {
      maxexample: 0,
      targetLang: 'vi',
      signal: new AbortController().signal,
      parseHtml: async () => [],
    });
    expect(made[0].definitions[0]).toBe('<b>hello</b>');
  });

  it('extracts EN definitions, falls back from Google to MyMemory, and appends vie_tran before examples', async () => {
    expect(
      extractEngTranText('<span class="pos">noun</span><span class="tran"><span class="eng_tran">playing video games</span></span><ul class="sents"><li>x</li></ul>'),
    ).toBe('playing video games');

    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('translate.googleapis.com')) {
        return { ok: false, status: 429, text: async () => 'Too Many Requests' };
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ responseStatus: 200, responseData: { translatedText: 'chơi trò chơi điện tử' } }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const single = await translateEnToVi('playing video games', new AbortController().signal);
    expect(single).toEqual({ text: 'chơi trò chơi điện tử', provider: 'mymemory' });

    const standalone = await envnGoogleTranslate.findTerm('playing video games', {
      maxexample: 0,
      targetLang: 'vi',
      signal: new AbortController().signal,
      parseHtml: async () => [],
    });
    expect(standalone[0].extrainfo).toBe('MyMemory · EN→VI');
    expect(standalone[0].definitions[0]).toContain('chơi trò chơi điện tử');

    const notes: NoteDef[] = [{
      css: '',
      expression: 'gaming',
      reading: '/ˈɡeɪmɪŋ/',
      extrainfo: '',
      definitions: [
        '<span class="pos">noun</span><span class="tran"><span class="eng_tran">playing video games</span></span><ul class="sents"><li class="sent"><span class="eng_sent">online gaming</span></li></ul>',
        '<span class="pos">noun</span><span class="tran"><span class="eng_tran">gambling</span></span>',
      ],
      sentence: '',
      url: '',
      audios: [],
    }];
    fetchMock.mockImplementationOnce(async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify([[['chơi trò chơi điện tử\nchơi game trực tuyến\ncờ bạc', 'playing video games\nonline gaming\ngambling']]]),
    }));
    const enriched = await appendViTranslationsToNotes(notes, new AbortController().signal);
    expect(enriched.complete).toBe(true);
    expect(enriched.notes[0].definitions[0]).toContain('<div class="vie_tran">chơi trò chơi điện tử</div><ul class="sents">');
    expect(enriched.notes[0].definitions[0]).toContain('<span class="eng_sent">online gaming</span><span class="tgt_sent">chơi game trực tuyến</span></li>');
    expect(enriched.notes[0].definitions[1]).toContain('<div class="vie_tran">cờ bạc</div>');

    fetchMock.mockImplementationOnce(async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify([[['chơi game trực tuyến', 'online gaming']]]),
    }));
    const onlyEx = await appendViTranslationsToNotes(notes, new AbortController().signal, 'vi', {
      definitions: false,
      examples: true,
    });
    expect(onlyEx.notes[0].definitions[0]).not.toContain('vie_tran');
    expect(onlyEx.notes[0].definitions[0]).toContain('<span class="tgt_sent">chơi game trực tuyến</span>');

    const onlyDef = await appendViTranslationsToNotes(notes, new AbortController().signal, 'vi', {
      definitions: true,
      examples: false,
    });
    expect(onlyDef.notes[0].definitions[0]).toContain('vie_tran');
    expect(onlyDef.notes[0].definitions[0]).not.toContain('tgt_sent');
  });
});

describe('ODHServiceworker routing and migration', () => {
  it('routes open_in_tab options.html with sender.tab to options handlers', () => {
    const { chrome } = makeChromeStub();
    vi.stubGlobal('chrome', chrome);
    expect(
      senderSource({
        id: chrome.runtime.id,
        tab: { id: 12 } as chrome.tabs.Tab,
        url: chrome.runtime.getURL('bg/options.html'),
      }),
    ).toBe('options');
    expect(
      senderSource({
        id: chrome.runtime.id,
        tab: { id: 9 } as chrome.tabs.Tab,
        url: 'https://example.com',
      }),
    ).toBe('frontend');
  });

  it('auto-migrates legacy deleted sysscripts and strips sensitive fields for content scripts', async () => {
    const { chrome, stored } = makeChromeStub({
      sysscripts: 'builtin_encn_Collins,encn_Oxford,encn_Cambridge',
      dictSelected: 'encn_Oxford',
      id: 'legacy-user',
      password: 'legacy-password',
      ankiconnecturl: 'http://127.0.0.1:8765',
    });
    vi.stubGlobal('chrome', chrome);

    const worker = new ODHServiceworker();
    const responses: unknown[] = [];
    worker.onMessage(
      { target: 'serviceworker', action: 'getFrontendOptions', params: {} },
      { id: chrome.runtime.id, tab: { id: 4 } as chrome.tabs.Tab, url: 'https://example.com' },
      (res) => responses.push(res),
    );
    await new Promise((r) => setTimeout(r, 20));

    const safeOpts = odhUnwrap<Record<string, unknown>>(responses[0]);
    expect(safeOpts.dictSelected).toBe('enen_Oxford');
    expect(String(safeOpts.sysscripts)).toContain('enen_Oxford');
    expect(Object.hasOwn(safeOpts, 'id')).toBe(false);
    expect(Object.hasOwn(safeOpts, 'password')).toBe(false);
    expect(Object.hasOwn(safeOpts, 'ankiconnecturl')).toBe(false);
    expect(stored.password).toBe('legacy-password');
  });
});
