import { buildCardCss, buildCardTemplates, DEFAULT_CARD_THEME_CONFIG } from './cardTheme';
import type { AnkiFieldKey } from './constants';

export const FOLIO_BASIC_MODEL_NAME = 'Folio Basic' as const;

const defaultTemplates = buildCardTemplates(DEFAULT_CARD_THEME_CONFIG, {
  expression: 'Word',
  reading: 'IPA',
  audio: 'Sound',
  definition: 'Definition',
  sentence: 'Sentence(s)',
  extrainfo: 'Extra',
  url: 'URL',
});

export const FOLIO_BASIC_MODEL = {
  modelName: FOLIO_BASIC_MODEL_NAME,
  inOrderFields: ['Word', 'IPA', 'Sound', 'Definition', 'Sentence(s)', 'Extra', 'URL'] as string[],
  isCloze: false,
  css: buildCardCss(DEFAULT_CARD_THEME_CONFIG),
  cardTemplates: [
    {
      Name: 'Card 1',
      Front: defaultTemplates.front,
      Back: defaultTemplates.back,
    },
  ],
};

const FIELD_CANDIDATES: Record<AnkiFieldKey, readonly string[]> = {
  expression: ['word', 'expression', 'term', 'front', 'vocab', 'vocabulary'],
  reading: ['ipa', 'reading', 'phonetic', 'pronunciation', 'hiragana', 'kana'],
  definition: ['definition', 'meaning', 'glossary', 'back'],
  definitions: ['definitions', 'all definitions'],
  sentence: ['sentence(s)', 'sentence', 'sentences', 'example', 'examples', 'context'],
  extrainfo: ['extra', 'extrainfo', 'other(s)', 'other', 'note', 'notes'],
  url: ['url', 'source', 'link'],
  audio: ['sound', 'audio', 'pronunciation audio'],
};

/**
 * Infers best-fit Folio → Anki field mapping for any note type (Folio Basic,
 * `bản sao Basic+`, Basic, etc.) so switching card types requires zero manual setup.
 */
export function inferFieldMapping(availableFields: string[]): Record<AnkiFieldKey, string> {
  const byLower = new Map<string, string>();
  for (const field of availableFields) {
    byLower.set(field.trim().toLowerCase(), field);
  }

  const mapped: Record<AnkiFieldKey, string> = {
    expression: '',
    reading: '',
    definition: '',
    definitions: '',
    sentence: '',
    extrainfo: '',
    url: '',
    audio: '',
  };

  for (const key of Object.keys(FIELD_CANDIDATES) as AnkiFieldKey[]) {
    for (const candidate of FIELD_CANDIDATES[key]) {
      const hit = byLower.get(candidate);
      if (hit) {
        mapped[key] = hit;
        break;
      }
    }
  }
  return mapped;
}
