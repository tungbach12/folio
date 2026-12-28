import type { DictInfo } from '../../shared/types';
import { enenFreeDict } from './enen_FreeDict';
import { enenLongman } from './enen_Longman';
import { enenOxford } from './enen_Oxford';
import { enenUrbanDict } from './enen_UrbanDict';
import { envnGoogleTranslate } from './envn_GoogleTranslate';
import { envnTraCau } from './envn_TraCau';
import { generalMakenotes } from './general_Makenotes';
import type { DictAdapter } from './types';

export const DICT_ADAPTERS: ReadonlyMap<string, DictAdapter> = new Map<string, DictAdapter>([
  [enenOxford.id, enenOxford],
  [envnTraCau.id, envnTraCau],
  [envnGoogleTranslate.id, envnGoogleTranslate],
  [enenFreeDict.id, enenFreeDict],
  [enenLongman.id, enenLongman],
  [enenUrbanDict.id, enenUrbanDict],
  [generalMakenotes.id, generalMakenotes],
]);

export function resolveEnabledDictIds(sysscripts: string): string[] {
  const requested = String(sysscripts || '')
    .split(',')
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((raw) => (raw.startsWith('lib://') ? raw.slice('lib://'.length) : raw))
    .filter((id) => DICT_ADAPTERS.has(id));
  const ids = Array.from(new Set(['enen_Oxford', ...requested]));
  return ids;
}

export function buildDictList(ids: string[], locale: string): DictInfo[] {
  const list: DictInfo[] = [];
  for (const id of ids) {
    const adapter = DICT_ADAPTERS.get(id);
    if (!adapter) continue;
    list.push({ objectname: adapter.id, displayname: adapter.displayName(locale) });
  }
  return list;
}
