export interface ScreenPoint {
  x: number;
  y: number;
}

export function rangeFromPoint(point: ScreenPoint): Range | null {
  if (typeof document.caretRangeFromPoint === 'function') {
    return document.caretRangeFromPoint(point.x, point.y);
  }
  if (typeof document.caretPositionFromPoint === 'function') {
    const position = document.caretPositionFromPoint(point.x, point.y);
    if (position?.offsetNode && position.offsetNode.nodeType === Node.TEXT_NODE) {
      const range = document.createRange();
      range.setStart(position.offsetNode, position.offset);
      range.setEnd(position.offsetNode, position.offset);
      return range;
    }
  }
  return null;
}
