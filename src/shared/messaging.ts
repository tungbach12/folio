import {
  DEFAULT_OPTIONS,
  ODH_DEFAULT_REQUEST_TIMEOUT_MS,
  ODH_UI_REQUEST_TIMEOUT_MS,
  SENSITIVE_OPTION_KEYS,
  TO_OFFSCREEN,
  TO_WORKER,
} from './constants';
import { odhError, odhErrorMessage, odhUnwrap, OdhRequestError } from './envelope';
import type { AnkiConnectBundle, AnkiModelPreview, ODHOptions } from './types';

export function odhWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  if (!(timeoutMs > 0)) return promise;
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(odhError('timeout', `No reply within ${timeoutMs}ms`));
    }, timeoutMs);
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function sendRuntimeMessage<T>(
  target: string,
  action: string,
  params: Record<string, unknown> = {},
  timeoutMs: number = ODH_DEFAULT_REQUEST_TIMEOUT_MS,
): Promise<T> {
  let raw: unknown;
  try {
    const call = chrome.runtime.sendMessage({ action, params, target });
    raw = await odhWithTimeout(Promise.resolve(call), timeoutMs);
  } catch (error) {
    if (error instanceof OdhRequestError) throw error;
    const maybeKind = (error as { kind?: unknown } | null)?.kind;
    if (typeof maybeKind === 'string') throw error;
    throw odhError('network', odhErrorMessage(error));
  }
  return odhUnwrap<T>(raw);
}

export function sendWorkerRequest<T>(
  action: string,
  params: Record<string, unknown> = {},
  timeoutMs: number = ODH_UI_REQUEST_TIMEOUT_MS,
): Promise<T> {
  return sendRuntimeMessage<T>(TO_WORKER, action, params, timeoutMs);
}

export function sendOffscreenRequest<T>(
  action: string,
  params: Record<string, unknown> = {},
  timeoutMs: number = ODH_DEFAULT_REQUEST_TIMEOUT_MS,
): Promise<T> {
  return sendRuntimeMessage<T>(TO_OFFSCREEN, action, params, timeoutMs);
}

export async function safeWorkerRequest<T>(
  action: string,
  params: Record<string, unknown> = {},
): Promise<T | null> {
  try {
    return await sendWorkerRequest<T>(action, params);
  } catch (error) {
    const kind = error instanceof OdhRequestError ? error.kind : 'unknown';
    console.warn(`Worker request failed: ${action} (${kind})`);
    return null;
  }
}

export function sanitizeOptions(raw: Record<string, unknown>): ODHOptions {
  const merged = { ...raw } as ODHOptions;
  for (const key of Object.keys(DEFAULT_OPTIONS) as Array<keyof ODHOptions>) {
    if (!Object.prototype.hasOwnProperty.call(merged, key)) {
      merged[key] = structuredClone(DEFAULT_OPTIONS[key]) as never;
    }
  }
  return merged;
}

export function sanitizeFrontendOptions(options: ODHOptions): Partial<ODHOptions> {
  const safe: Record<string, unknown> = { ...options };
  for (const key of SENSITIVE_OPTION_KEYS) {
    delete safe[key];
  }
  return safe as Partial<ODHOptions>;
}

export function loadOptions(): Promise<ODHOptions> {
  return new Promise<ODHOptions>((resolve, reject) => {
    try {
      chrome.storage.local.get(null, (result) => {
        const error = chrome.runtime.lastError;
        if (error) {
          reject(new Error(error.message));
          return;
        }
        resolve(sanitizeOptions((result ?? {}) as Record<string, unknown>));
      });
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

export function saveOptions(options: ODHOptions): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    try {
      chrome.storage.local.set(sanitizeOptions(options), () => {
        const error = chrome.runtime.lastError;
        if (error) {
          reject(new Error(error.message));
          return;
        }
        resolve();
      });
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

export const optionsClient = {
  getAnkiMetadata: (modelName?: string) =>
    safeWorkerRequest<AnkiConnectBundle>('getAnkiMetadata', modelName ? { modelName } : {}),
  getDeckNames: () => safeWorkerRequest<string[]>('getDeckNames'),
  getModelNames: () => safeWorkerRequest<string[]>('getModelNames'),
  getModelFieldNames: (modelName: string) => safeWorkerRequest<string[]>('getModelFieldNames', { modelName }),
  getModelPreview: (modelName: string) => safeWorkerRequest<AnkiModelPreview>('getModelPreview', { modelName }),
  ensureDefaultModel: () =>
    safeWorkerRequest<{ modelName: string; created: boolean; fields: string[] }>('ensureDefaultModel'),
  applyModelTheme: (params: { modelName: string; css: string; front?: string; back?: string }) =>
    safeWorkerRequest<{ ok: boolean; previousCss: string | null }>('applyModelTheme', params),
  getVersion: () => safeWorkerRequest<number>('getVersion'),
  optionsChanged: (options: ODHOptions) => safeWorkerRequest<ODHOptions>('optionsChanged', { options }),
};
