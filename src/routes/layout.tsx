import { getDB, type AppDatabase } from '~/util/db';
import { mergeMusicHistory } from '~/components/Activity/MusicHistory';
import {
  component$,
  createContextId,
  Signal,
  Slot,
  useContextProvider,
  useSignal,
  useVisibleTask$,
} from '@qwik.dev/core';
import { routeLoader$, server$ } from '@qwik.dev/router';
import {
  musicSessionIdentity,
  catchMusic,
  musicHistory,
  musicDay,
  type MusicPlay,
  type MusicActivity,
} from '~/components/Activity/LastMusic';
import {
  connectLanyardSocket,
  getLanyardData,
  isSafariBrowser,
  type Presence,
} from '~/components/Activity/Lanyard';
import Footer from '~/components/Footer';
import Banner from '~/components/Banner';
import { Nav } from '~/components/Nav';

async function loadMusic(db: AppDatabase, current?: MusicActivity) {
  try {
    await catchMusic(db, current);
  } catch (error) {
    // Previously recorded dates remain useful even if the new play failed.
    console.error('Unable to record current activity:', error);
  }
  const [day, mostPlayed] = await Promise.all([
    musicDay(db),
    musicHistory(db, undefined, true),
  ]);
  return { ...day, mostPlayed };
}

export const useData = routeLoader$(async ({ request, platform }) => {
  const isSafari = isSafariBrowser(request.headers.get('user-agent') ?? '');
  const lanyard = await getLanyardData(isSafari);
  const db = getDB(platform.env as Env | undefined);
  if (db) {
    try {
      const snapshot = await loadMusic(
        db,
        lanyard?.activities.find((activity) => activity.type === 2)
      );
      return { lanyard, ...snapshot };
    } catch (error) {
      console.error('Unable to load music history:', error);
    }
  }
  return { lanyard, lastMusic: null, history: [], mostPlayed: [] };
});

export const refreshLastMusic = server$(async function () {
  const db = getDB(this.platform.env as Env | undefined);
  if (!db) return null;
  const lanyard = await getLanyardData();
  return loadMusic(
    db,
    lanyard?.activities.find((activity) => activity.type === 2)
  );
});

export const loadOlderMusic = server$(async function (before: string) {
  if (typeof before !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(before))
    throw new Error('Invalid history cursor');
  const db = getDB(this.platform.env as Env | undefined);
  return db ? musicHistory(db, before) : [];
});

export const DiscordContext =
  createContextId<Signal<Presence | null>>('discord-context');
export const LastMusicContext =
  createContextId<Signal<MusicActivity | null>>('last-music-context');
export const MusicHistoryContext = createContextId<Signal<MusicPlay[]>>(
  'music-history-context'
);
export const MostPlayedMusicContext = createContextId<Signal<MusicPlay[]>>(
  'most-played-music-context'
);
export const NowContext = createContextId<Signal<number>>('now-context');
export const Bg = '/banner';
export default component$(() => {
  const {
    value: {
      lanyard,
      lastMusic: savedMusic,
      history: savedHistory,
      mostPlayed: savedMostPlayed,
    },
  } = useData();
  const discord = useSignal<Presence | null>(lanyard);
  useContextProvider(DiscordContext, discord);
  const lastMusic = useSignal(savedMusic);
  useContextProvider(LastMusicContext, lastMusic);
  const history = useSignal(savedHistory);
  useContextProvider(MusicHistoryContext, history);
  const mostPlayed = useSignal(savedMostPlayed);
  useContextProvider(MostPlayedMusicContext, mostPlayed);
  const now = useSignal(Date.now());
  useContextProvider(NowContext, now);

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(
    () => {
      const intervalId = setInterval(() => {
        now.value = Date.now();
      }, 1000);
      return () => clearInterval(intervalId);
    },
    { strategy: 'document-ready' }
  );

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(
    ({ cleanup }) => {
      let previousSong = musicSessionIdentity(
        discord.value?.activities.find(
          (activity: MusicActivity) => activity.type === 2
        )
      );
      let refreshId = 0;
      const disconnect = connectLanyardSocket(
        '249638347306303499',
        (data) => {
          discord.value = data;
          const current = data.activities.find(
            (activity: MusicActivity) => activity.type === 2
          );
          const identity = musicSessionIdentity(current);
          if (current && identity && identity !== previousSong) {
            lastMusic.value = {
              ...current,
              timestamps: undefined,
              lastPlayed: true,
            };
            const request = ++refreshId;
            void refreshLastMusic()
              .then((snapshot) => {
                if (request !== refreshId || !snapshot) return;
                history.value = mergeMusicHistory(
                  history.value,
                  snapshot.history
                );
                mostPlayed.value = snapshot.mostPlayed;
              })
              .catch((error: unknown) => {
                console.error('Unable to save last played song:', error);
              });
          }
          previousSong = identity;
        },
        (error: string) => {
          console.error('Error connecting to Lanyard WebSocket:', error);
        },
        discord.value?.isSafari ?? isSafariBrowser(navigator.userAgent)
      );
      cleanup(() => {
        refreshId++;
        disconnect();
      });
    },
    { strategy: 'document-ready' }
  );

  return (
    <>
      <Banner
        width={1280}
        height={720}
        alt="Saboor's banner"
        class="fixed top-0 -z-1 w-full scale-120 overflow-clip mask-b-from-0 opacity-20 blur-xl"
      />
      <Slot />
      <Nav />
      <Footer />
    </>
  );
});
