import {
  musicDate,
  musicIdentity,
  type MusicActivity,
  type MusicPlay,
} from './LastMusic';

// A refresh sends only the newest date. Keep previously requested dates, and
// allow a song to occur on each of them with its own original timestamp.
export function mergeMusicHistory(history: MusicPlay[], incoming: MusicPlay[]) {
  if (!incoming.length) return history;
  const entries = new Map<string, MusicPlay>();
  const counts = new Map<string, number>();
  for (const page of [history, incoming]) {
    for (const play of page) {
      entries.set(musicDate(play.caughtAt) + play.id, play);
      counts.set(play.id, Math.max(counts.get(play.id) ?? 0, play.plays));
    }
  }

  return Array.from(entries.values(), (play) => {
    const plays = counts.get(play.id) ?? play.plays;
    return plays === play.plays ? play : { ...play, plays };
  }).sort((a, b) => b.caughtAt - a.caughtAt);
}

export function findMusicPlay(
  activity: MusicActivity | null,
  history: MusicPlay[],
  mostPlayed: MusicPlay[]
) {
  const id = musicIdentity(activity);
  if (!id) return;
  return (
    history.find((play) => play.id === id) ||
    mostPlayed.find((play) => play.id === id)
  );
}

function addPlay(
  groups: Map<string, MusicPlay[]>,
  label: string,
  play: MusicPlay
) {
  const existing = groups.get(label);
  if (existing) existing.push(play);
  else groups.set(label, [play]);
}

export function groupMusicHistory(history: MusicPlay[], featured?: MusicPlay) {
  const dates = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const hours = new Intl.DateTimeFormat('en-CA', {
    hour: 'numeric',
    timeZone: 'UTC',
  });
  const days = new Map<string, MusicPlay[]>();
  for (const play of history) {
    if (play === featured) continue;
    addPlay(days, dates.format(play.caughtAt), play);
  }

  const groups = new Map<string, MusicPlay[]>();
  for (const [date, plays] of days) {
    if (plays.length <= 6) {
      groups.set(date, plays);
    } else {
      for (const play of plays) {
        addPlay(groups, `${date} · ${hours.format(play.caughtAt)}`, play);
      }
    }
  }
  return groups;
}
