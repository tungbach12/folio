import { FOLIO_BASIC_MODEL } from '../shared/ankiPresets';
import { odhLog } from '../shared/envelope';
import type { AnkiConnectBundle, AnkiModelPreview } from '../shared/types';

interface AnkiInvokeOptions {
  timeout?: number;
  quiet?: boolean;
}

interface AnkiActionSpec {
  action: string;
  params?: Record<string, unknown>;
}

export class Ankiconnect {
  url = 'http://127.0.0.1:8765';

  initConnection(options: { ankiconnecturl?: string }): void {
    if (options.ankiconnecturl) {
      this.url = options.ankiconnecturl;
    }
  }

  async ankiInvoke<T = unknown>(
    action: string,
    params: Record<string, unknown> = {},
    { timeout = 3000, quiet = false }: AnkiInvokeOptions = {},
  ): Promise<T | null> {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeout) : null;
    try {
      const rawResponse = await fetch(this.url, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: JSON.stringify({ action, version: 6, params }),
        ...(controller ? { signal: controller.signal } : {}),
      });
      if (rawResponse.ok === false) {
        throw new Error(`HTTP ${rawResponse.status}`);
      }
      const response = (await rawResponse.json()) as Record<string, unknown>;
      if (Object.getOwnPropertyNames(response).length !== 2) {
        throw new Error('response has an unexpected number of fields');
      }
      if (!Object.prototype.hasOwnProperty.call(response, 'error')) {
        throw new Error('response is missing required error field');
      }
      if (!Object.prototype.hasOwnProperty.call(response, 'result')) {
        throw new Error('response is missing required result field');
      }
      if (response.error) {
        throw new Error(String(response.error));
      }
      return response.result as T;
    } catch (error) {
      if (!quiet) {
        console.error('Anki request failed:', odhLog(action, error));
      }
      return null;
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  }

  async multi<T extends unknown[]>(
    actions: AnkiActionSpec[],
    options: AnkiInvokeOptions = {},
  ): Promise<T | null> {
    return this.ankiInvoke<T>(
      'multi',
      { actions: actions.map((item) => ({ action: item.action, version: 6, params: item.params ?? {} })) },
      options,
    );
  }

  async getMetadataBundle(preferredModel?: string): Promise<AnkiConnectBundle> {
    const results = await this.multi<
      [
        { result: number | null; error: string | null },
        { result: string[] | null; error: string | null },
        { result: string[] | null; error: string | null },
      ]
    >(
      [
        { action: 'version' },
        { action: 'deckNames' },
        { action: 'modelNames' },
      ],
      { timeout: 1500, quiet: true },
    );

    if (!Array.isArray(results) || results.length !== 3) {
      return { version: null, decks: [], models: [], fields: [] };
    }

    const version = results[0]?.error ? null : (results[0]?.result ?? null);
    const decks = Array.isArray(results[1]?.result) ? results[1].result : [];
    const models = Array.isArray(results[2]?.result) ? results[2].result : [];

    let fields: string[] = [];
    if (version !== null && models.length > 0) {
      const targetModel = preferredModel && models.includes(preferredModel) ? preferredModel : models[0];
      const fieldList = await this.getModelFieldNames(targetModel);
      if (Array.isArray(fieldList)) fields = fieldList;
    }

    return { version, decks, models, fields };
  }

  addNote(note: Record<string, unknown> | null): Promise<number | null> {
    if (!note) return Promise.resolve(null);
    return this.ankiInvoke<number>('addNote', { note });
  }

  getDeckNames(): Promise<string[] | null> {
    return this.ankiInvoke<string[]>('deckNames');
  }

  getModelNames(): Promise<string[] | null> {
    return this.ankiInvoke<string[]>('modelNames');
  }

  getModelFieldNames(modelName: string): Promise<string[] | null> {
    return this.ankiInvoke<string[]>('modelFieldNames', { modelName });
  }

  async ensureDefaultModel(): Promise<{ modelName: string; created: boolean; fields: string[] } | null> {
    const models = await this.getModelNames();
    if (!Array.isArray(models)) return null;

    let created = false;
    if (!models.includes(FOLIO_BASIC_MODEL.modelName)) {
      const res = await this.ankiInvoke<unknown>('createModel', {
        modelName: FOLIO_BASIC_MODEL.modelName,
        inOrderFields: FOLIO_BASIC_MODEL.inOrderFields,
        css: FOLIO_BASIC_MODEL.css,
        isCloze: FOLIO_BASIC_MODEL.isCloze,
        cardTemplates: FOLIO_BASIC_MODEL.cardTemplates,
      });
      if (res === null) return null;
      created = true;
    }

    const fields = (await this.getModelFieldNames(FOLIO_BASIC_MODEL.modelName)) ?? [...FOLIO_BASIC_MODEL.inOrderFields];
    return { modelName: FOLIO_BASIC_MODEL.modelName, created, fields };
  }

  async applyModelTheme(params: {
    modelName: string;
    css: string;
    front?: string;
    back?: string;
  }): Promise<{ ok: boolean; previousCss: string | null } | null> {
    const { modelName, css, front, back } = params;
    if (!modelName) return null;

    const currentStyling = await this.ankiInvoke<{ css?: string }>('modelStyling', { modelName });
    if (!currentStyling) return null;
    const previousCss = typeof currentStyling.css === 'string' ? currentStyling.css : null;

    await this.ankiInvoke<unknown>('updateModelStyling', {
      model: { name: modelName, css },
    });
    const verifiedStyling = await this.ankiInvoke<{ css?: string }>('modelStyling', { modelName });
    if (!verifiedStyling || (verifiedStyling.css ?? '').trim() !== css.trim()) {
      return null;
    }

    if (typeof front === 'string' && typeof back === 'string') {
      const existingTemplates = await this.ankiInvoke<Record<string, { Front?: string; Back?: string }>>(
        'modelTemplates',
        { modelName },
      );
      const firstTemplateName = existingTemplates ? Object.keys(existingTemplates)[0] : null;
      if (!firstTemplateName) return null;
      await this.ankiInvoke<unknown>('updateModelTemplates', {
        model: {
          name: modelName,
          templates: {
            [firstTemplateName]: { Front: front, Back: back },
          },
        },
      });
      const verifiedTemplates = await this.ankiInvoke<Record<string, { Front?: string; Back?: string }>>(
        'modelTemplates',
        { modelName },
      );
      const updated = verifiedTemplates?.[firstTemplateName];
      if (!updated || (updated.Front ?? '').trim() !== front.trim() || (updated.Back ?? '').trim() !== back.trim()) {
        return null;
      }
    }

    return { ok: true, previousCss };
  }

  async getModelPreview(modelName: string): Promise<AnkiModelPreview | null> {
    if (!modelName) return null;
    const results = await this.multi<
      [
        { result: Record<string, { Front?: string; Back?: string }> | null; error: string | null },
        { result: { css?: string } | null; error: string | null },
      ]
    >(
      [
        { action: 'modelTemplates', params: { modelName } },
        { action: 'modelStyling', params: { modelName } },
      ],
      { timeout: 2500, quiet: true },
    );
    if (!Array.isArray(results) || results.length !== 2) return null;
    const templates = results[0]?.error ? null : results[0]?.result;
    const styling = results[1]?.error ? null : results[1]?.result;
    const firstCard = templates ? Object.values(templates)[0] : null;
    if (!firstCard) return null;
    return {
      modelName,
      front: String(firstCard.Front ?? ''),
      back: String(firstCard.Back ?? ''),
      css: String(styling?.css ?? ''),
    };
  }

  getVersion(): Promise<number | null> {
    return this.ankiInvoke<number>('version', {}, { timeout: 1500, quiet: true });
  }
}
