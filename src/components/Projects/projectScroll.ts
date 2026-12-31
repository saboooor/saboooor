/** The last card may reach the right edge before it can align with the left. */
export function projectScrollTarget(
  offset: number,
  end: number,
  step: number,
  direction: 1 | -1
) {
  if (step <= 0 || end <= 1) return 0;

  // scrollLeft can be fractional or temporarily outside the track during a swipe.
  const position = Math.max(0, Math.min(offset, end));
  if (direction === 1) {
    if (position >= end - 1) return 0;
    return Math.min(end, (Math.floor((position + 1) / step) + 1) * step);
  }
  if (position <= 1) return end;
  return Math.max(0, (Math.ceil((position - 1) / step) - 1) * step);
}
