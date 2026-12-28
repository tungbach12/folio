import { rangeFromPoint, type ScreenPoint } from './range';

export interface AnchorRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface PopupSizePx {
  width: number;
  height: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

const VIEWPORT_MARGIN = 8;
const ANCHOR_GAP = 8;

export function isUsableRect(rect: Partial<AnchorRect> | null | undefined): rect is AnchorRect {
  if (!rect) return false;
  const { left, top, right, bottom, width, height } = rect;
  if (![left, top, right, bottom, width, height].every((v) => typeof v === 'number' && Number.isFinite(v))) {
    return false;
  }
  return (width as number) > 0 || (height as number) > 0;
}

function fromDomRect(rect: DOMRect): AnchorRect {
  return {
    left: rect.left,
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
    width: rect.width,
    height: rect.height,
  };
}

function pickBestRangeRect(range: Range | null | undefined): AnchorRect | null {
  if (!range) return null;
  if (typeof range.getClientRects === 'function') {
    const rects = range.getClientRects();
    for (let i = 0; i < rects.length; i += 1) {
      const candidate = rects[i];
      if (isUsableRect(candidate)) return fromDomRect(candidate);
    }
  }
  if (typeof range.getBoundingClientRect === 'function') {
    const bounding = range.getBoundingClientRect();
    if (isUsableRect(bounding)) return fromDomRect(bounding);
  }
  return null;
}

/**
 * Resolves the screen rect of the active selection first, then falls back to a
 * non-degenerate caret range from the pointer coordinates, and finally to the
 * raw pointer point itself. This avoids degenerate (0,0,0,0) rects from
 * overlay layers such as YouTube subtitles.
 */
export function captureAnchorRect(point: ScreenPoint | null): AnchorRect | null {
  const selection = typeof window !== 'undefined' ? window.getSelection() : null;
  if (selection && selection.rangeCount > 0) {
    const selRect = pickBestRangeRect(selection.getRangeAt(0));
    if (selRect) return selRect;
  }

  if (point) {
    const caretRect = pickBestRangeRect(rangeFromPoint(point));
    if (caretRect) return caretRect;
    return {
      left: point.x,
      top: point.y,
      right: point.x,
      bottom: point.y,
      width: 0,
      height: 0,
    };
  }

  return null;
}

export function clampPopupPosition(
  pos: ScreenPoint,
  popup: PopupSizePx,
  viewport: ViewportSize,
): ScreenPoint {
  const maxX = Math.max(VIEWPORT_MARGIN, viewport.width - popup.width - VIEWPORT_MARGIN);
  const maxY = Math.max(VIEWPORT_MARGIN, viewport.height - popup.height - VIEWPORT_MARGIN);
  return {
    x: Math.min(Math.max(VIEWPORT_MARGIN, pos.x), maxX),
    y: Math.min(Math.max(VIEWPORT_MARGIN, pos.y), maxY),
  };
}

/**
 * Places the popup snugly below or above the anchor rect using its real
 * measured dimensions. Prefers below unless it would clip; flips above when
 * there is room (or when the top half has strictly more space).
 */
export function computePopupPlacement(
  anchor: AnchorRect | null,
  popup: PopupSizePx,
  viewport: ViewportSize,
): ScreenPoint {
  if (!anchor) {
    return clampPopupPosition({ x: 16, y: 16 }, popup, viewport);
  }

  const gap = anchor.height > 0 ? ANCHOR_GAP : 14;
  const spaceBelow = viewport.height - anchor.bottom - VIEWPORT_MARGIN - gap;
  const spaceAbove = anchor.top - VIEWPORT_MARGIN - gap;

  const preferAbove = spaceBelow < popup.height && spaceAbove > spaceBelow;
  const rawY = preferAbove
    ? anchor.top - popup.height - gap
    : anchor.bottom + gap;

  // Align left edge with the word's left edge, then clamp horizontally.
  const rawX = anchor.left;

  return clampPopupPosition({ x: rawX, y: rawY }, popup, viewport);
}
