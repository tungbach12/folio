import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_OPTIONS } from '../shared/constants';
import type { ODHOptions } from '../shared/types';
import { PopupApp } from './PopupApp';

function installChromeMock(initial: Partial<ODHOptions> = {}, replyImpl?: (req: { action: string; params: Record<string, unknown> }) => unknown) {
  const state: Record<string, unknown> = {
    ...DEFAULT_OPTIONS,
    dictSelected: 'builtin_encn_Collins',
    dictNamelist: [
      { objectname: 'builtin_encn_Collins', displayname: 'Collins' },
      { objectname: 'encn_Oxford', displayname: 'Oxford' },
    ],
    ...initial,
  };
  const sendMessage = vi.fn(async (req: { action: string; params: Record<string, unknown> }) => {
    if (replyImpl) return replyImpl(req);
    if (req.action === 'optionsChanged') {
      const next = req.params.options as Record<string, unknown>;
      Object.assign(state, next);
      return { __odhReply: true, ok: true, value: structuredClone(state) };
    }
    if (req.action === 'getVersion') {
      return { __odhReply: true, ok: true, value: 6 };
    }
    if (req.action === 'getDeckNames') {
      return { __odhReply: true, ok: true, value: ['Default', 'Reading'] };
    }
    return { __odhReply: true, ok: true, value: null };
  });

  vi.stubGlobal('chrome', {
    runtime: {
      lastError: undefined,
      sendMessage,
      openOptionsPage: vi.fn(),
      getURL: (p: string) => `chrome-extension://test/${p}`,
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

describe('PopupApp', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-theme');
  });

  it('loads options, toggles enabled, changes dict and cycles theme', async () => {
    const { sendMessage } = installChromeMock();
    render(<PopupApp />);

    await waitFor(() => expect(screen.getByRole('switch', { name: 'baEnabled' })).toBeTruthy());

    const translateSwitch = screen.getByRole('switch', { name: 'baTranslate' }) as HTMLInputElement;
    const langSelect = screen.getByLabelText('baTargetLang') as HTMLSelectElement;
    expect(translateSwitch.getAttribute('aria-checked')).toBe('true');
    expect(langSelect.value).toBe('vi');

    fireEvent.change(langSelect, { target: { value: 'ja' } });
    await waitFor(() => {
      const calls = sendMessage.mock.calls.filter(([req]) => req.action === 'optionsChanged');
      expect(calls.at(-1)?.[0].params.options).toMatchObject({ targetLang: 'ja' });
    });

    fireEvent.change(screen.getByLabelText('baCurrentDict'), { target: { value: 'encn_Oxford' } });
    await waitFor(() => {
      const calls = sendMessage.mock.calls.filter(([req]) => req.action === 'optionsChanged');
      expect(calls.at(-1)?.[0].params.options).toMatchObject({ dictSelected: 'encn_Oxford' });
    });

    fireEvent.click(translateSwitch);
    await waitFor(() => {
      const calls = sendMessage.mock.calls.filter(([req]) => req.action === 'optionsChanged');
      expect(calls.at(-1)?.[0].params.options).toMatchObject({ autoTranslateVi: false });
      expect((screen.getByLabelText('baTargetLang') as HTMLSelectElement).disabled).toBe(true);
    });

    fireEvent.click(screen.getByRole('button', { name: /popupThemeToggle/i }));
    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    });

    fireEvent.click(screen.getByRole('switch', { name: 'baEnabled' }));
    await waitFor(() => {
      const calls = sendMessage.mock.calls.filter(([req]) => req.action === 'optionsChanged');
      expect(calls.at(-1)?.[0].params.options).toMatchObject({ enabled: false });
    });
  });

  it('displays save failure message when worker rejects acknowledgement', async () => {
    installChromeMock({}, (req) => {
      if (req.action === 'optionsChanged') {
        return { __odhReply: true, ok: false, error: { kind: 'handler-error', message: 'fail' } };
      }
      return { __odhReply: true, ok: true, value: null };
    });

    render(<PopupApp />);
    await waitFor(() => expect(screen.getByRole('switch', { name: 'baEnabled' })).toBeTruthy());
    fireEvent.click(screen.getByRole('switch', { name: 'baEnabled' }));

    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('msgSaveFailed'));
  });
});
