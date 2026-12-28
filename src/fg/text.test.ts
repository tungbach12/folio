import { afterEach, describe, expect, it } from 'vitest';
import { cutSentence, getSentence } from './text';

describe('fg/text', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    window.getSelection()?.removeAllRanges();
  });

  it('isolates YouTube subtitle text and never climbs into #movie_player chrome', () => {
    document.body.innerHTML = `
      <div id="movie_player">
        <div>This Is Not What I Expected From Linux</div>
        <div>Nhấn để bật tiếng 2x Thông tin Mua sắm 0:04 / 7:36 Trực tiếp</div>
        <div class="caption-window">
          <span class="ytp-caption-segment" id="cap">Let's start from the beginning.</span>
        </div>
        <div>LUCA &amp; haruka nakamura - the world [Full Album]</div>
      </div>
    `;
    const textNode = document.getElementById('cap')!.firstChild!;
    const range = document.createRange();
    range.setStart(textNode, 21);
    range.setEnd(textNode, 30);
    const sel = window.getSelection()!;
    sel.removeAllRanges();
    sel.addRange(range);

    expect(getSentence(1)).toBe("Let's start from the <b>beginning</b>.");
  });

  it('splits newline-separated UI chrome so subtitle sentences stay clean', () => {
    const playerDump = [
      'This Is Not What I Expected From Linux',
      'Nhấn để bật tiếng',
      "Let's start from the beginning.",
      'Tiếp theo',
      'Trực tiếp',
    ].join('\n');

    expect(cutSentence('beginning', 0, playerDump, 1)).toBe("Let's start from the <b>beginning</b>.");
  });

  it('truncates giant unpunctuated blobs to a bounded window around the word', () => {
    const huge = `${'noise '.repeat(80)}I did not expect this result ${'more '.repeat(80)}`;
    const out = cutSentence('expect', 0, huge, 1);
    expect(out.length).toBeLessThanOrEqual(290);
    expect(out).toContain('<b>expect</b>');
    expect(out.startsWith('…')).toBe(true);
    expect(out.endsWith('…')).toBe(true);
  });

  it('escapes HTML safely when highlighting matched words', () => {
    expect(cutSentence('study', 0, 'Read <tags> & study every day.', 1)).toBe(
      'Read &lt;tags&gt; &amp; <b>study</b> every day.',
    );
  });

  it('keeps common abbreviations together inside one sentence', () => {
    expect(cutSentence('meeting', 0, 'Dr. Smith arrived early. The meeting started at nine.', 1)).toBe(
      'The <b>meeting</b> started at nine.',
    );
  });

  it('extracts subtitle sentence from an open shadow root inside #movie_player', () => {
    document.body.innerHTML = `<div id="movie_player"><div id="imt-host"></div></div>`;
    const host = document.getElementById('imt-host')!;
    const sr = host.attachShadow({ mode: 'open' });
    const sub = document.createElement('div');
    sub.className = 'immersive-translate-subtitle';
    sub.textContent = "never used it before, and i really didn't expect a linux distro to look this clean.\nChưa từng dùng trước đây.";
    sr.appendChild(sub);

    const player = document.getElementById('movie_player')!;
    const fakeSelection = {
      rangeCount: 1,
      anchorNode: player,
      anchorOffset: 0,
      toString: () => 'expect',
      getRangeAt: () => ({
        startContainer: player,
        startOffset: 0,
        commonAncestorContainer: player,
      }),
    };
    const orig = window.getSelection;
    window.getSelection = (() => fakeSelection) as unknown as typeof window.getSelection;
    try {
      expect(getSentence(1)).toBe(
        "never used it before, and i really didn't <b>expect</b> a linux distro to look this clean.",
      );
    } finally {
      window.getSelection = orig;
    }
  });
});
