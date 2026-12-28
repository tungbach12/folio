import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FOLIO_BASIC_MODEL, inferFieldMapping } from '../shared/ankiPresets';
import {
  buildCardCss,
  buildCardTemplates,
  CARD_THEME_PRESETS,
  DEFAULT_CARD_THEME_CONFIG,
  LAYOUT_PRESET_DEFAULTS,
  moveOrderItem,
} from '../shared/cardTheme';
import { DEFAULT_OPTIONS } from '../shared/constants';
import type { ODHOptions } from '../shared/types';
import { renderAnkiTemplate } from './AnkiCardPreview';
import { OptionsApp } from './OptionsApp';

function installChromeMock(initial: Partial<ODHOptions> = {}) {
  const state: Record<string, unknown> = {
    ...DEFAULT_OPTIONS,
    dictSelected: 'envn_TraCau',
    dictNamelist: [{ objectname: 'envn_TraCau', displayname: 'TraCau' }],
    sysscripts: 'envn_TraCau,enen_Oxford',
    legacyField: 'preserve-me',
    ...initial,
  };
  const sendMessage = vi.fn(async (req: { action: string; params: Record<string, unknown> }) => {
    if (req.action === 'optionsChanged') {
      Object.assign(state, req.params.options as Record<string, unknown>);
      return { __odhReply: true, ok: true, value: structuredClone(state) };
    }
    if (req.action === 'getAnkiMetadata') {
      return {
        __odhReply: true,
        ok: true,
        value: { version: 6, decks: ['Default'], models: ['Basic'], fields: ['Front', 'Back'] },
      };
    }
    if (req.action === 'getModelFieldNames') {
      return { __odhReply: true, ok: true, value: ['Front', 'Back'] };
    }
    if (req.action === 'ensureDefaultModel') {
      return {
        __odhReply: true,
        ok: true,
        value: { modelName: FOLIO_BASIC_MODEL.modelName, created: true, fields: FOLIO_BASIC_MODEL.inOrderFields },
      };
    }
    if (req.action === 'applyModelTheme') {
      return { __odhReply: true, ok: true, value: { ok: true, previousCss: '.old{}' } };
    }
    return { __odhReply: true, ok: true, value: null };
  });

  vi.stubGlobal('chrome', {
    runtime: {
      lastError: undefined,
      sendMessage,
      getManifest: () => ({ version: '1.0.1' }),
    },
    storage: {
      local: {
        get: (_keys: unknown, cb: (res: Record<string, unknown>) => void) => cb(structuredClone(state)),
      },
    },
    i18n: {
      getMessage: (key: string) => key,
    },
  });

  return { sendMessage, state };
}

describe('OptionsApp', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-theme');
  });

  it('auto-saves general preferences while preserving legacy fields', async () => {
    const { sendMessage } = installChromeMock();
    render(<OptionsApp />);

    await waitFor(() => expect(screen.getByRole('switch', { name: 'lblEnabled' })).toBeTruthy());
    fireEvent.click(screen.getByRole('switch', { name: 'lblEnabled' }));

    await waitFor(() => {
      const saveCall = sendMessage.mock.calls.find(([req]) => req.action === 'optionsChanged');
      expect(saveCall?.[0].params.options).toMatchObject({
        enabled: false,
        legacyField: 'preserve-me',
      });
    });
  });

  it('shows dirty sticky bar for dictionary toggles and applies changes cleanly', async () => {
    const { sendMessage } = installChromeMock();
    render(<OptionsApp />);

    await waitFor(() => expect(screen.getByRole('button', { name: 'navDictionaries' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'navDictionaries' }));

    await waitFor(() => expect(screen.getAllByText('enen_Oxford').length).toBeGreaterThanOrEqual(1));
    fireEvent.click(screen.getByRole('switch', { name: 'enen_FreeDict' }));
    expect(screen.getByText('scriptsDirtyNotice')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'btnApplyReload' }));
    await waitFor(() => {
      const saveCall = sendMessage.mock.calls.find(([req]) => req.action === 'optionsChanged');
      const saved = saveCall?.[0].params.options as ODHOptions;
      expect(saved.sysscripts).toContain('envn_TraCau');
      expect(saved.sysscripts).toContain('enen_Oxford');
      expect(saved.sysscripts).toContain('enen_FreeDict');
    });
  });

  it('loads Anki metadata via batched call, flags stale Expression, and switches theme', async () => {
    const { sendMessage } = installChromeMock({ services: 'ankiconnect', expression: 'NonExistentField' });
    render(<OptionsApp />);

    await waitFor(() => expect(screen.getByRole('button', { name: 'navAnki' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'navAnki' }));

    await waitFor(() => expect(screen.getByText('ankiMissingRequired')).toBeTruthy());
    expect(sendMessage.mock.calls.some(([req]) => req.action === 'getAnkiMetadata')).toBe(true);
    const expressionSelect = screen.getByLabelText(/lblExpression/i) as HTMLSelectElement;
    expect(expressionSelect.value).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'navAppearance' }));
    fireEvent.click(screen.getByRole('button', { name: /themeDark/i }));

    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });
  });

  it('renders Anki Mustache templates safely and toggles preview Front/Back', async () => {
    const html = renderAnkiTemplate(
      '{{FrontSide}}{{#Reading}}<div class="r">{{Reading}}</div>{{/Reading}}{{^Other}}<span>none</span>{{/Other}}<script>evil()</script>',
      { Word: 'casual', Reading: '/ˈkæʒuəl/' },
      '<b>casual</b>',
    );
    expect(html).toContain('<b>casual</b>');
    expect(html).toContain('<div class="r">/ˈkæʒuəl/</div>');
    expect(html).toContain('<span>none</span>');
    expect(html).not.toContain('<script');

    installChromeMock({ services: 'ankiconnect', expression: 'Front', definition: 'Back' });
    render(<OptionsApp />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'navAnki' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'navAnki' }));

    await waitFor(() => expect(screen.getByTestId('anki-card-preview')).toBeTruthy());
    const host = screen.getByTestId('anki-card-preview');
    expect(host.shadowRoot?.textContent).toContain('without paying attention to detail');

    fireEvent.click(screen.getByRole('button', { name: 'ankiPreviewFront' }));
    expect(host.shadowRoot?.textContent).toContain('casual');
    expect(host.shadowRoot?.textContent).not.toContain('without paying attention to detail');
  });

  it('auto-maps fields for bản sao Basic+ and sets up Folio Basic in one click', async () => {
    expect(
      inferFieldMapping(['IPA', 'Reading', 'Word', 'Definition', 'Sentence(s)', 'Other(s)', 'Sound', 'Image', 'Translation']),
    ).toMatchObject({
      expression: 'Word',
      reading: 'IPA',
      definition: 'Definition',
      definitions: '',
      sentence: 'Sentence(s)',
      extrainfo: 'Other(s)',
      url: '',
      audio: 'Sound',
    });

    const { sendMessage } = installChromeMock({ services: 'ankiconnect' });
    render(<OptionsApp />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'navAnki' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'navAnki' }));

    await waitFor(() => expect(screen.getByRole('tab', { name: 'ankiModeMapping' })).toBeTruthy());
    fireEvent.click(screen.getByRole('tab', { name: 'ankiModeMapping' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'ankiUseDefaultModel' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'ankiUseDefaultModel' }));

    await waitFor(() => {
      const saveCalls = sendMessage.mock.calls.filter(([req]) => req.action === 'optionsChanged');
      expect(saveCalls.at(-1)?.[0].params.options).toMatchObject({
        typename: 'Folio Basic',
        expression: 'Word',
        reading: 'IPA',
        definition: 'Definition',
        sentence: 'Sentence(s)',
        extrainfo: 'Extra',
        url: 'URL',
        audio: 'Sound',
      });
    });
  });

  it('generates identical dynamic card CSS/HTML and pushes theme to Anki', async () => {
    const customCss = buildCardCss({
      ...DEFAULT_CARD_THEME_CONFIG,
      preset: 'custom',
      ...CARD_THEME_PRESETS.paper,
      surfaceStyle: 'editorial',
      accent: '#ff5500',
      blurTranslation: true,
      customCss: '.word { opacity: 0.9; }</style>',
    });
    expect(customCss).toContain('--folio-accent: #ff5500;');
    expect(customCss).toContain('filter: blur(5px);');
    expect(customCss).not.toContain('</style>');
    expect(CARD_THEME_PRESETS.nord.accent).toBe('#88c0d0');
    expect(moveOrderItem(['definition', 'sentence', 'extrainfo', 'url'], 'sentence', -1)).toEqual([
      'sentence',
      'definition',
      'extrainfo',
      'url',
    ]);

    const inlineTpl = buildCardTemplates(
      {
        ...DEFAULT_CARD_THEME_CONFIG,
        ...LAYOUT_PRESET_DEFAULTS.inline,
        surfaceStyle: 'editorial',
      },
      { expression: 'Word', reading: 'IPA', audio: 'Sound', definition: 'Definition' },
    );
    expect(inlineTpl.front).toContain('layout-inline surface-editorial');
    expect(inlineTpl.front).toContain('folio-head-row');

    const termCss = buildCardCss({ ...DEFAULT_CARD_THEME_CONFIG, surfaceStyle: 'terminal' });
    expect(termCss).toContain("content: '$ ';");
    expect(termCss).toContain("content: '> ';");

    const tpl = buildCardTemplates(
      {
        ...DEFAULT_CARD_THEME_CONFIG,
        showIpaOnFront: false,
        showUrl: false,
      },
      {
        expression: 'Word',
        reading: 'IPA',
        audio: 'Sound',
        definition: 'Definition',
        sentence: 'Sentence(s)',
        extrainfo: 'Extra',
        url: 'URL',
      },
    );
    expect(tpl.front).not.toContain('{{IPA}}');
    expect(tpl.back).toContain('{{IPA}}');
    expect(tpl.back).not.toContain('{{URL}}');

    const { sendMessage } = installChromeMock({
      services: 'ankiconnect',
      typename: 'Folio Basic',
      expression: 'Word',
    });
    render(<OptionsApp />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'navAnki' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'navAnki' }));

    await waitFor(() => expect(screen.getByRole('tab', { name: 'ankiModeStudio' })).toBeTruthy());
    fireEvent.click(screen.getByRole('tab', { name: 'ankiModeStudio' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'cardThemePaper' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'cardThemePaper' }));
    fireEvent.click(screen.getByRole('button', { name: 'cardThemeApplyAnki' }));

    await waitFor(() => {
      const applyCall = sendMessage.mock.calls.find(([req]) => req.action === 'applyModelTheme');
      expect(applyCall?.[0].params.css).toContain(CARD_THEME_PRESETS.paper.cardBg);
      expect(applyCall?.[0].params.modelName).toBe('Folio Basic');
      expect(applyCall?.[0].params.front).toContain('{{Word}}');
    });
  });
});
