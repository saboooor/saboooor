import type { MusicActivity } from './LastMusic';
import Gamepad from 'lucide-icons-qwik/icons/Gamepad';
import Music from 'lucide-icons-qwik/icons/Music';
import Radio from 'lucide-icons-qwik/icons/Radio';
import Trophy from 'lucide-icons-qwik/icons/Trophy';
import Tv from 'lucide-icons-qwik/icons/Tv';

export const activityTypes = {
  0: {
    text: 'Playing',
    icon: Gamepad,
  },
  1: {
    text: 'Streaming',
    icon: Radio,
  },
  2: {
    text: 'Listening to',
    icon: Music,
  },
  3: {
    text: 'Watching',
    icon: Tv,
  },
  4: undefined,
  5: {
    text: 'Competing In',
    icon: Trophy,
  },
};

export function convertTime(duration: number) {
  const total = Number.isFinite(duration)
    ? Math.max(0, Math.floor(duration / 1000))
    : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const seconds = String(total % 60).padStart(2, '0');
  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}

export interface Presence {
  discord_user: { avatar?: string };
  activities: (MusicActivity & { emoji?: { name: string; id?: string } })[];
  isSafari: boolean;
}

export const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const text = (value: unknown) =>
  typeof value === 'string' ? value : undefined;

export function isSafariBrowser(userAgent: string) {
  return (
    /Safari\//.test(userAgent) &&
    !/Chrome|Chromium|CriOS|Edg|FxiOS|OPR|Android/.test(userAgent)
  );
}

export function connectLanyardSocket(
  discordId: string,
  onData: (data: Presence) => void,
  onError?: (error: string) => void,
  isSafari = false
): () => void {
  let attempts = 0;
  let stopped = false;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let close: (() => void) | undefined;

  function reconnect() {
    if (stopped) return;
    if (attempts >= 3) {
      onError?.('Unable to establish a presence connection');
      return;
    }
    retry = setTimeout(connect, 5000);
  }

  function connect() {
    if (stopped) return;
    attempts++;
    let socket: WebSocket;
    try {
      socket = new WebSocket('wss://lanyard.twink.forsale/socket');
    } catch {
      reconnect();
      return;
    }

    // Timers always belong to this particular connection. A previous socket's
    // deadline must never close its replacement.
    let heartbeat: ReturnType<typeof setInterval> | undefined;
    let closed = false;
    const deadline = setTimeout(() => {
      retryConnection();
      onError?.('Timed out waiting for presence');
    }, 10000);

    function dispose() {
      if (closed) return;
      closed = true;
      clearTimeout(deadline);
      clearInterval(heartbeat);
      socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null;
      if (
        socket.readyState === WebSocket.CONNECTING ||
        socket.readyState === WebSocket.OPEN
      )
        socket.close();
    }
    function retryConnection() {
      if (closed) return;
      dispose();
      reconnect();
    }
    close = dispose;
    socket.onclose = socket.onerror = retryConnection;
    socket.onopen = () => {
      socket.send(JSON.stringify({ op: 2, d: { subscribe_to_id: discordId } }));
    };
    socket.onmessage = (event) => {
      if (typeof event.data !== 'string') return;
      let message: unknown;
      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!isObject(message) || !isObject(message.d)) return;
      if (message.op === 1) {
        const ms = message.d.heartbeat_interval;
        if (
          typeof ms !== 'number' ||
          !Number.isSafeInteger(ms) ||
          ms <= 0 ||
          ms > 2147483647
        )
          return;
        clearInterval(heartbeat);
        heartbeat = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN)
            socket.send(JSON.stringify({ op: 3 }));
        }, ms);
      } else if (
        message.op === 0 &&
        (message.t === 'INIT_STATE' || message.t === 'PRESENCE_UPDATE')
      ) {
        const data = parseLanyardData(message.d, isSafari);
        if (!data) return;
        // Opening the socket alone doesn't mean the subscription succeeded.
        clearTimeout(deadline);
        attempts = 0;
        onData(data);
      }
    };
  }

  connect();
  return () => {
    stopped = true;
    clearTimeout(retry);
    close?.();
  };
}

export async function getLanyardData(
  isSafari = false
): Promise<Presence | null> {
  try {
    const response = await fetch(
      'https://lanyard.twink.forsale/v1/users/249638347306303499',
      { signal: AbortSignal.timeout(3000) }
    );
    if (!response.ok) return null;
    const json: unknown = await response.json();
    return isObject(json) && json.success === true
      ? parseLanyardData(json.data, isSafari)
      : null;
  } catch {
    // Presence is optional on every route. Saved history remains available.
    return null;
  }
}

export function webUrl(value: unknown) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return;
  try {
    return new URL(value).href;
  } catch {
    return;
  }
}

export function parseDiscordImageUrl(
  image: string | undefined,
  appId?: string,
  isSafari = false
) {
  if (!image) return;
  if (isSafari && image.includes('rise.cider.sh') && /avif|gif/.test(image))
    return;
  if (image.startsWith('mp:external')) {
    const external = /^mp:external\/[^/]+\/(https?)\/(.+)$/.exec(image);
    return external ? webUrl(`${external[1]}://${external[2]}`) : undefined;
  }
  if (image.startsWith('mp:'))
    return webUrl(`https://media.discordapp.net/${image.slice(3)}`);
  if (image.startsWith('spotify:'))
    return webUrl(`https://i.scdn.co/image/${image.slice(8)}`);
  if (/^https?:/i.test(image)) return webUrl(image);
  if (appId && !image.includes(':'))
    return webUrl(`https://cdn.discordapp.com/app-assets/${appId}/${image}`);
  return;
}

function parseAssets(
  raw: unknown,
  appId: string | undefined,
  isSafari: boolean
) {
  if (!isObject(raw)) return;
  const large = parseDiscordImageUrl(text(raw.large_image), appId, isSafari);
  const small = parseDiscordImageUrl(text(raw.small_image), appId, isSafari);
  const assets: Record<string, string> = {};
  const primary = large || small;
  if (primary) assets.large_image = primary;
  if (large && small) assets.small_image = small;
  for (const key of ['large_text', 'small_text']) {
    const field = text(raw[key]);
    if (field) assets[key] = field;
  }
  const url = webUrl(raw.large_url);
  if (url) assets.large_url = url;
  return assets;
}

export function parseLanyardData(
  data: unknown,
  isSafari = false
): Presence | null {
  if (
    !isObject(data) ||
    !isObject(data.discord_user) ||
    !Array.isArray(data.activities)
  )
    return null;
  const activities: Presence['activities'] = [];
  for (const raw of data.activities) {
    if (
      !isObject(raw) ||
      typeof raw.name !== 'string' ||
      typeof raw.type !== 'number'
    )
      continue;
    const activity: Presence['activities'][number] = {
      id: text(raw.id),
      name: raw.name,
      type: raw.type,
      details: text(raw.details),
      state: text(raw.state),
      assets: parseAssets(raw.assets, text(raw.application_id), isSafari),
    };
    if (isObject(raw.emoji) && typeof raw.emoji.name === 'string') {
      activity.emoji = { name: raw.emoji.name, id: text(raw.emoji.id) };
    }
    if (isObject(raw.timestamps)) {
      const { start, end } = raw.timestamps;
      const stamps: NonNullable<MusicActivity['timestamps']> = {};
      if (typeof start === 'number' && Number.isFinite(start) && start > 0)
        stamps.start = start;
      if (
        typeof end === 'number' &&
        Number.isFinite(end) &&
        end > (stamps.start ?? 0)
      )
        stamps.end = end;
      if (stamps.start || stamps.end) activity.timestamps = stamps;
    }
    activities.push(activity);
  }
  return {
    discord_user: { avatar: text(data.discord_user.avatar) },
    activities,
    isSafari,
  };
}
