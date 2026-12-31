import { describe, expect, it } from 'vite-plus/test';
import { projectScrollTarget } from './projectScroll';

describe('project browsing', () => {
  it.each([200, 264])('advances by one card and its gap (%i px)', (step) => {
    expect(projectScrollTarget(0, 1200, step, 1)).toBe(step);
    expect(projectScrollTarget(step, 1200, step, 1)).toBe(2 * step);
    expect(projectScrollTarget(2 * step, 1200, step, -1)).toBe(step);
  });

  it('lands on the partial final step in both directions and wraps', () => {
    expect(projectScrollTarget(800, 867, 200, 1)).toBe(867);
    expect(projectScrollTarget(867, 867, 200, -1)).toBe(800);
    expect(projectScrollTarget(867, 867, 200, 1)).toBe(0);
    expect(projectScrollTarget(0, 867, 200, -1)).toBe(867);
  });

  it('moves from a touch position and tolerates fractional offsets', () => {
    expect(projectScrollTarget(135, 867, 200, 1)).toBe(200);
    expect(projectScrollTarget(135, 867, 200, -1)).toBe(0);
    expect(projectScrollTarget(199.75, 867, 200, 1)).toBe(400);
    expect(projectScrollTarget(200.25, 867, 200, -1)).toBe(0);
  });

  it('ignores overscroll beyond either edge of the track', () => {
    expect(projectScrollTarget(-35, 867, 200, 1)).toBe(200);
    expect(projectScrollTarget(1010, 867, 200, -1)).toBe(800);
  });

  it('does nothing when all cards fit or the list is hidden', () => {
    expect(projectScrollTarget(0, 0, 264, -1)).toBe(0);
    expect(projectScrollTarget(0, 867, 0, 1)).toBe(0);
  });
});
