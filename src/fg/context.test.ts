import { describe, expect, it } from 'vitest';
import { formatContextForAnki, stripContextHtml } from './context';

describe('context sentence helpers', () => {
  it('strips <b> highlight tags and decodes escaped HTML entities', () => {
    expect(stripContextHtml('Read &amp; <b>study</b> every &lt;day&gt;.')).toBe('Read & study every <day>.');
  });

  it('returns empty string for nullish input', () => {
    expect(stripContextHtml(null)).toBe('');
    expect(stripContextHtml(undefined)).toBe('');
  });

  it('escapes HTML and re-wraps expression tokens in <b> tags for Anki', () => {
    expect(formatContextForAnki('Use <tags> & study hard.', 'study')).toBe(
      'Use &lt;tags&gt; &amp; <b>study</b> hard.',
    );
  });

  it('handles multi-word phrases and case-insensitive matches', () => {
    expect(formatContextForAnki('Look up a phrase quickly.', 'look up')).toBe(
      '<b>Look</b> <b>up</b> a phrase quickly.',
    );
  });
});
