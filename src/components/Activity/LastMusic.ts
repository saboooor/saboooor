import { sql } from 'drizzle-orm';
import { musicDays, musicSessions, type AppDatabase } from '~/util/db';

export interface MusicActivity {
  id?: string;
  type: number;
  name: string;
  details?: string;
  state?: string;
  assets?: Record<string, string>;
  timestamps?: { start?: number; end?: number };
  lastPlayed?: boolean;
}

export interface MusicPlay {
  id: string;
  activity: MusicActivity;
  caughtAt: number;
  plays: number;
}

export function musicIdentity(activity?: MusicActivity | null) {
  return activity?.details
    ? JSON.stringify([
        activity.details,
        activity.state || '',
        activity.assets?.large_text || '',
      ])
    : '';
}

export function musicSessionIdentity(activity?: MusicActivity | null) {
  const song = musicIdentity(activity);
  return song ? `${song}:${activity?.timestamps?.start || ''}` : '';
}

// UTC day keys keep storage, migration, and pagination boundaries identical.
export function musicDate(caughtAt: number) {
  return new Date(caughtAt).toISOString().slice(0, 10);
}

export async function catchMusic(db: AppDatabase, current?: MusicActivity) {
  if (!current?.details) return;
  const id = musicIdentity(current);
  const caughtAt = Date.now();
  const date = musicDate(caughtAt);
  const activity: MusicActivity = {
    type: 2,
    name: current.name,
    details: current.details,
    state: current.state,
    assets: current.assets,
    lastPlayed: true,
  };
  const session = musicSessionIdentity(current);
  const entry = { id, activity, caughtAt, session };
  // A session can be seen by several visitors. With no start time, count
  // at most one play per UTC day. Either both records persist or neither does.
  await db.batch([
    db
      .insert(musicSessions)
      .values({
        sessionKey: current.timestamps?.start ? session : `${id}:${date}`,
        songKey: id,
        activity,
        caughtAt,
      })
      .onConflictDoNothing(),
    db
      .insert(musicDays)
      .values({ date, songs: [entry] })
      .onConflictDoUpdate({
        target: musicDays.date,
        set: {
          songs: sql`json_insert(${musicDays.songs}, '$[#]', json(${JSON.stringify(entry)}))`,
        },
        setWhere: sql`NOT EXISTS (
          SELECT 1 FROM json_each(${musicDays.songs})
          WHERE json_extract(value, '$.id') = ${id}
        )`,
      }),
  ]);
}

type StoredPlay = Pick<MusicPlay, 'id' | 'activity' | 'caughtAt'>;

export async function musicHistory(
  db: AppDatabase,
  before?: string,
  mostPlayed = false
): Promise<MusicPlay[]> {
  if (mostPlayed) {
    const rows = await db.all<{
      id: string;
      activity: string;
      caughtAt: number;
      plays: number;
    }>(sql`
      SELECT song_key AS id, activity_json AS activity, max(caught_at) AS caughtAt,
        count(*) AS plays
      FROM music_sessions GROUP BY song_key
      ORDER BY plays DESC, caughtAt DESC, song_key LIMIT 10
    `);
    return rows.map((row) => ({
      ...row,
      activity: { ...(JSON.parse(row.activity) as MusicActivity), id: row.id },
    }));
  }
  return (await musicDay(db, before)).history;
}

// A repeated track keeps its first daily timestamp. Use the newest session
// on that date to choose the featured track without changing the day's order.
export async function musicDay(db: AppDatabase, before?: string) {
  const rows = await db.all<{
    play: string;
    plays: number;
    latest: number | null;
  }>(sql`
    WITH day AS (
      SELECT date, songs_json FROM music_days
      WHERE date < ${before || '9999-12-31'} ORDER BY date DESC LIMIT 1
    )
    SELECT item.value AS play, count(session.song_key) AS plays,
      max(session.caught_at) FILTER (
        WHERE session.caught_at < unixepoch(day.date, '+1 day') * 1000
      ) AS latest
    FROM day, json_each(day.songs_json) AS item
    LEFT JOIN music_sessions AS session ON session.song_key = json_extract(item.value, '$.id')
    GROUP BY item.key
    ORDER BY json_extract(item.value, '$.caughtAt') DESC, item.key DESC
  `);
  const history: MusicPlay[] = [];
  let lastMusic: MusicActivity | null = null;
  let lastTime = -Infinity;
  for (const row of rows) {
    const { id, activity, caughtAt } = JSON.parse(row.play) as StoredPlay;
    const saved = { ...activity, id };
    history.push({ id, activity: saved, caughtAt, plays: row.plays });
    const latest = Math.max(caughtAt, row.latest ?? caughtAt);
    if (latest > lastTime) {
      lastTime = latest;
      lastMusic = saved;
    }
  }
  return { history, lastMusic };
}
