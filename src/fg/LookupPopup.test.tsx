import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CARD_THEME_CONFIG, DEFAULT_POPUP_THEME_CONFIG } from '../shared/cardTheme';
import { LookupPopup, type LookupPopupProps } from './LookupPopup';
import { sanitizeDictHtml } from './NoteShadow';

function baseProps(overrides: Partial<LookupPopupProps> = {}): LookupPopupProps {
  return {
    phase: 'results',
    expression: 'ephemeral',
    notes: [
      {
        css: '<style>.chn_tran{color:#0d47a1;}</style>',
        expression: 'ephemeral',
        reading: '/ɪˈfem.ər.əl/',
        extrainfo: 'adj.',
        definitions: ['<span class="pos">adj</span><span class="chn_tran">短暂的</span>'],
        sentence: 'Fame is <b>ephemeral</b>.',
        url: 'https://example.test',
        audios: ['https://example.test/uk.mp3'],
      },
    ],
    dicts: [
      { objectname: 'builtin_encn_Collins', displayname: 'Collins (builtin)' },
      { objectname: 'encn_Oxford', displayname: 'Oxford' },
    ],
    dictSelected: 'builtin_encn_Collins',
    resolvedTheme: 'dark',
    monolingual: false,
    showAnki: true,
    ankiConnected: true,
    pinned: false,
    contextText: 'Fame is ephemeral.',
    addStates: {},
    widthPx: 400,
    onDictChange: vi.fn(),
    onTogglePin: vi.fn(),
    onClose: vi.fn(),
    onRetry: vi.fn(),
    onPlayAudio: vi.fn(),
    onPlaySound: vi.fn(),
    onAddNote: vi.fn(),
    onContextChange: vi.fn(),
    onHeaderPointerDown: vi.fn(),
    ...overrides,
  };
}

describe('LookupPopup', () => {
  it('renders headword, reading, nested Shadow DOM definition, and toggles context editor', () => {
    const onContextChange = vi.fn();
    const { container } = render(<LookupPopup {...baseProps({ onContextChange })} />);

    expect(screen.getByText('ephemeral')).toBeTruthy();
    expect(screen.getByText('/ɪˈfem.ər.əl/')).toBeTruthy();

    const defHost = container.querySelector('.defContent');
    expect(defHost?.shadowRoot).toBeTruthy();
    expect(defHost?.shadowRoot?.querySelector('.def-root')?.getAttribute('data-theme')).toBe('dark');
    expect(defHost?.shadowRoot?.textContent).toContain('短暂的');

    const toggle = screen.getByRole('button', { name: /fgContextLabel/i });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
    fireEvent.input(textarea, { target: { value: 'Edited sentence.' } });
    expect(onContextChange).toHaveBeenCalledWith('Edited sentence.');
  });

  it('triggers dictionary switch, pin toggle, close, audio, and add note callbacks', () => {
    const props = baseProps();
    render(<LookupPopup {...props} />);

    fireEvent.change(screen.getByLabelText('fgSwitchDict'), { target: { value: 'encn_Oxford' } });
    expect(props.onDictChange).toHaveBeenCalledWith('encn_Oxford');

    fireEvent.click(screen.getByRole('button', { name: 'fgPin' }));
    expect(props.onTogglePin).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: 'fgClose' }));
    expect(props.onClose).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: 'fgPlayAudio' }));
    expect(props.onPlayAudio).toHaveBeenCalledWith(0, 0);

    fireEvent.click(screen.getByRole('button', { name: 'fgAddNote' }));
    expect(props.onAddNote).toHaveBeenCalledWith(0, 0);
  });

  it('renders loading, empty, and retryable error states', () => {
    const onRetry = vi.fn();
    const { rerender } = render(<LookupPopup {...baseProps({ phase: 'loading' })} />);
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('fgLoading');

    rerender(<LookupPopup {...baseProps({ phase: 'empty', notes: [] })} />);
    expect(screen.getByText('fgNoResultsTitle')).toBeTruthy();

    rerender(<LookupPopup {...baseProps({ phase: 'error', notes: [], errorMessage: 'Timeout', onRetry })} />);
    expect(screen.getByText('Timeout')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'fgRetry' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('renders reload prompt with fallback copy when extension context is invalidated', () => {
    render(
      <LookupPopup
        {...baseProps({
          phase: 'error',
          notes: [],
          errorMessage: 'Extension context invalidated.',
        })}
      />,
    );
    expect(screen.getByText('Folio was updated')).toBeTruthy();
    expect(screen.getByText('Refresh this tab to continue looking up words.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reload tab' })).toBeTruthy();
    expect((screen.getByLabelText('fgSwitchDict') as HTMLSelectElement).disabled).toBe(true);
  });

  it('hides and toggles vie_tran translations inside Shadow DOM', () => {
    const { container } = render(
      <LookupPopup
        {...baseProps({
          monolingual: true,
          notes: [{
            css: '',
            expression: 'gaming',
            reading: '/ˈɡeɪmɪŋ/',
            extrainfo: '',
            definitions: ['<span class="eng_tran">playing video games</span><div class="vie_tran">chơi trò chơi điện tử</div>'],
            sentence: '',
            url: '',
            audios: [],
          }],
        })}
      />,
    );
    const root = container.querySelector('.defContent')?.shadowRoot?.querySelector('.def-root') as HTMLElement;
    const vi = root.querySelector('div.vie_tran') as HTMLElement;
    expect(vi.classList.contains('hidden')).toBe(true);
    fireEvent.click(root);
    expect(vi.classList.contains('hidden')).toBe(false);
  });

  it('defaults Lookup Popup to auto/carded independently of Card Studio and applies custom popupTheme', () => {
    const defaultRender = render(<LookupPopup {...baseProps({ resolvedTheme: 'dark' })} />);
    const defaultCard = defaultRender.container.querySelector('.card') as HTMLElement;
    expect(defaultCard.getAttribute('data-surface')).toBe('carded');
    expect(defaultCard.style.getPropertyValue('--bg-canvas')).toBe('');
    expect(defaultCard.style.getPropertyValue('--radius-lg')).toBe('10px');
    const defaultRoot = defaultRender.container.querySelector('.defContent')?.shadowRoot?.querySelector('.def-root') as HTMLElement;
    expect(defaultRoot.getAttribute('data-theme')).toBe('dark');
    expect(defaultRoot.getAttribute('data-blur')).toBeNull();
    defaultRender.unmount();

    const { container } = render(
      <LookupPopup
        {...baseProps({
          popupTheme: {
            ...DEFAULT_POPUP_THEME_CONFIG,
            preset: 'paper',
            surfaceStyle: 'soft',
            radius: 10,
            blurTranslation: true,
          },
        })}
      />,
    );
    const card = container.querySelector('.card') as HTMLElement;
    expect(card.getAttribute('data-surface')).toBe('soft');
    expect(card.style.getPropertyValue('--bg-canvas')).toBe('#f5f1ea');
    expect(card.style.getPropertyValue('--radius-lg')).toBe('10px');
    expect(card.style.getPropertyValue('--radius-md')).toBe('8px');
    expect(card.style.getPropertyValue('--radius-sm')).toBe('6px');
    const root = container.querySelector('.defContent')?.shadowRoot?.querySelector('.def-root') as HTMLElement;
    expect(root.getAttribute('data-surface')).toBe('soft');
    expect(root.getAttribute('data-blur')).toBe('true');
    expect(root.getAttribute('data-theme')).toBe('light');
  });

  it('follows Card Studio theme only when popupTheme preset is set to card', () => {
    const customCard = {
      ...DEFAULT_CARD_THEME_CONFIG,
      preset: 'nord' as const,
      cardBg: '#242933',
      surfaceBg: '#2e3440',
      surfaceStyle: 'editorial' as const,
      radius: 8,
      blurTranslation: true,
    };

    const autoRender = render(<LookupPopup {...baseProps({ cardTheme: customCard })} />);
    const autoCard = autoRender.container.querySelector('.card') as HTMLElement;
    expect(autoCard.getAttribute('data-surface')).toBe('carded');
    expect(autoCard.style.getPropertyValue('--bg-canvas')).toBe('');
    autoRender.unmount();

    const followRender = render(
      <LookupPopup
        {...baseProps({
          cardTheme: customCard,
          popupTheme: { ...DEFAULT_POPUP_THEME_CONFIG, preset: 'card' },
        })}
      />,
    );
    const followCard = followRender.container.querySelector('.card') as HTMLElement;
    expect(followCard.getAttribute('data-surface')).toBe('editorial');
    expect(followCard.style.getPropertyValue('--bg-canvas')).toBe('#242933');
    expect(followCard.style.getPropertyValue('--radius-lg')).toBe('8px');
    const followRoot = followRender.container.querySelector('.defContent')?.shadowRoot?.querySelector('.def-root') as HTMLElement;
    expect(followRoot.getAttribute('data-surface')).toBe('editorial');
    expect(followRoot.getAttribute('data-blur')).toBe('true');
    expect(followRoot.getAttribute('data-theme')).toBe('dark');
  });

  it('sanitizes active HTML from dictionary definitions while preserving markup', () => {
    const cleaned = sanitizeDictHtml(
      '<span class="pos" onclick="alert(1)">n</span><script>evil()</script><iframe src="https://bad"></iframe><a href="javascript:alert(2)">link</a><img class="odh-playsound" data-sound="https://example.test/a.mp3" onerror="alert(3)">',
    );
    expect(cleaned).toContain('<span class="pos">n</span>');
    expect(cleaned).toContain('class="odh-playsound"');
    expect(cleaned).not.toContain('<script');
    expect(cleaned).not.toContain('<iframe');
    expect(cleaned).not.toContain('onclick');
    expect(cleaned).not.toContain('onerror');
    expect(cleaned).not.toContain('javascript:');
  });
});
