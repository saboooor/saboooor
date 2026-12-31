import { describe, expect, it } from 'vite-plus/test';
import { musicIdentity, type MusicPlay } from './LastMusic';
import {
  findMusicPlay,
  groupMusicHistory,
  mergeMusicHistory,
} from './MusicHistory';

function play(name: string, date: number, hour = 12, plays = 1): MusicPlay {
  const activity = { type: 2, name: 'Player', details: name, state: 'Artist' };
  return {
    activity,
    id: musicIdentity(activity),
    caughtAt: Date.UTC(2026, 11, date, hour),
    plays,
  };
}

describe('live history and pagination', () => {
  it('keeps a loaded date while the same song plays on the next day', () => {
    const first = play('Example', 1);
    const next = play('Example', 2, 14, 2);
    const entries = mergeMusicHistory([first], [next]);
    expect(entries).toEqual([next, { ...first, plays: 2 }]);
    expect(first.plays).toBe(1);
    expect(mergeMusicHistory(entries, [next])).toEqual(entries);
  });

  it('handles a late response with an older count and overlapping pages', () => {
    const newest = play('Again', 3, 1, 3);
    const middle = play('Also', 2);
    const old = play('Again', 1);
    const current = [newest, middle];
    const entries = mergeMusicHistory(current, [middle, old]);
    expect(entries).toEqual([newest, middle, { ...old, plays: 3 }]);
    expect(mergeMusicHistory(entries, [])).toBe(entries);
    expect(mergeMusicHistory([middle, old], current)).toEqual(entries);
  });

  it('keeps separate artists with the same title and date', () => {
    const first = play('Example', 1);
    const activity = { ...first.activity, state: 'Other artist' };
    const other = { ...first, activity, id: musicIdentity(activity) };
    expect(mergeMusicHistory([first], [other])).toEqual([first, other]);
    expect(findMusicPlay(activity, [first], [other])).toBe(other);
    expect(findMusicPlay(null, [first], [other])).toBeUndefined();
  });

  it('hides only the featured occurrence, keeping earlier dates for that song', () => {
    const entries = [
      play('Example', 3),
      play('Example', 2),
      play('Example', 1),
    ];
    const featured = findMusicPlay(entries[0].activity, entries, []);
    expect(featured).toBe(entries[0]);
    expect([...groupMusicHistory(entries, featured).values()].flat()).toEqual(
      entries.slice(1)
    );
  });

  it('uses UTC calendar boundaries, splitting only long dates by hour', () => {
    const entries = Array.from({ length: 7 }, (_, i) =>
      play(String(i), 2, i < 2 ? 1 : 0)
    );
    const previous = play('Previous', 1, 23);
    const groups = groupMusicHistory([...entries, previous]);
    expect([...groups.values()].map((group) => group.length)).toEqual([
      2, 5, 1,
    ]);
    expect([...groups.keys()].at(-1)).toBe('December 1, 2026');
    expect([...groupMusicHistory(entries.slice(1)).keys()]).toEqual([
      'December 2, 2026',
    ]);
  });
});
