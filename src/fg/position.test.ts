import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type AnchorRect,
  captureAnchorRect,
  computePopupPlacement,
  isUsableRect,
} from './position';

describe('fg/position', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.getSelection()?.removeAllRanges();
  });

  it('rejects degenerate (0,0,0,0) DOMRects', () => {
    expect(isUsableRect({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 })).toBe(false);
    expect(isUsableRect({ left: 500, top: 700, right: 580, bottom: 730, width: 80, height: 30 })).toBe(true);
  });

  it('falls back to pointer coordinates when caretRangeFromPoint returns a zero rect', () => {
    const zeroRect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 } as DOMRect;
    Object.defineProperty(document, 'caretRangeFromPoint', {
      configurable: true,
      value: vi.fn(() => ({
        getClientRects: () => [],
        getBoundingClientRect: () => zeroRect,
      })),
    });

    const anchor = captureAnchorRect({ x: 780, y: 820 });
    expect(anchor).toEqual({ left: 780, top: 820, right: 780, bottom: 820, width: 0, height: 0 });
  });

  it('places popup right above a bottom YouTube subtitle using real measured height', () => {
    const subtitle: AnchorRect = {
      left: 720,
      top: 780,
      right: 840,
      bottom: 816,
      width: 120,
      height: 36,
    };
    const pos = computePopupPlacement(subtitle, { width: 400, height: 420 }, { width: 1440, height: 900 });
    expect(pos.x).toBe(720);
    expect(pos.y).toBe(780 - 420 - 8);
  });

  it('places popup below normal text when there is enough vertical room', () => {
    const word: AnchorRect = {
      left: 200,
      top: 120,
      right: 280,
      bottom: 142,
      width: 80,
      height: 22,
    };
    const pos = computePopupPlacement(word, { width: 400, height: 360 }, { width: 1440, height: 900 });
    expect(pos.x).toBe(200);
    expect(pos.y).toBe(142 + 8);
  });

  it('clamps horizontally inside viewport when selecting near the right edge', () => {
    const word: AnchorRect = {
      left: 1320,
      top: 150,
      right: 1400,
      bottom: 172,
      width: 80,
      height: 22,
    };
    const pos = computePopupPlacement(word, { width: 400, height: 300 }, { width: 1440, height: 900 });
    expect(pos.x).toBe(1440 - 400 - 8);
    expect(pos.y).toBe(180);
  });
});
