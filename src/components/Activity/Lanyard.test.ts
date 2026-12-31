import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vite-plus/test';
import {
  connectLanyardSocket,
  convertTime,
  getLanyardData,
  isSafariBrowser,
  parseDiscordImageUrl,
  parseLanyardData,
} from './Lanyard';

const presence = {
  discord_user: { avatar: 'avatar' },
  activities: [{ name: 'Example', type: 2, details: 'Test' }],
};
const sockets: Socket[] = [];
class Socket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSED = 3;
  readyState = Socket.CONNECTING;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  send = vi.fn();
  constructor() {
    sockets.push(this);
  }
  open() {
    this.readyState = Socket.OPEN;
    this.onopen?.();
  }
  message(value: unknown) {
    this.onmessage?.({ data: JSON.stringify(value) });
  }
  close() {
    this.readyState = Socket.CLOSED;
    this.onclose?.();
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('WebSocket', Socket);
});
afterEach(() => {
  sockets.length = 0;
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('presence connection', () => {
  it('recovers when the constructor fails before an event handler can attach', () => {
    let first = true;
    vi.stubGlobal(
      'WebSocket',
      class extends Socket {
        constructor() {
          if (first) {
            first = false;
            throw new Error('Unavailable');
          }
          super();
        }
      }
    );
    const received = vi.fn();
    const disconnect = connectLanyardSocket('test', received);
    vi.advanceTimersByTime(5000);
    expect(sockets).toHaveLength(1);
    sockets[0].open();
    sockets[0].onmessage?.({ data: 'unfinished' });
    sockets[0].message({ op: 0, t: 'INIT_STATE', d: {} });
    expect(received).not.toHaveBeenCalled();
    sockets[0].message({ op: 0, t: 'PRESENCE_UPDATE', d: presence });
    expect(received).toHaveBeenCalledTimes(1);
    disconnect();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not let a previous connection timeout close the next socket', () => {
    const disconnect = connectLanyardSocket('test', vi.fn());
    sockets[0].close();
    vi.advanceTimersByTime(5000);
    expect(sockets).toHaveLength(2);
    vi.advanceTimersByTime(5000);
    expect(sockets[1].readyState).toBe(Socket.CONNECTING);
    disconnect();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('bounds retries even when a socket opens but never delivers presence', () => {
    const error = vi.fn();
    const disconnect = connectLanyardSocket('test', vi.fn(), error);
    for (let attempt = 0; attempt < 3; attempt++) {
      sockets[attempt].open();
      sockets[attempt].close();
      vi.advanceTimersByTime(5000);
    }
    expect(sockets).toHaveLength(3);
    expect(error).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    disconnect();
  });

  it('recovers from silent connections and stops all pending retries on cleanup', () => {
    const disconnect = connectLanyardSocket('test', vi.fn());
    sockets[0].open();
    vi.advanceTimersByTime(15000);
    expect(sockets[0].readyState).toBe(Socket.CLOSED);
    expect(sockets).toHaveLength(2);
    sockets[1].close();
    disconnect();
    vi.advanceTimersByTime(30000);
    expect(sockets).toHaveLength(2);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('subscribes, accepts presence, and uses one heartbeat until cleanup', () => {
    const received = vi.fn();
    const disconnect = connectLanyardSocket('test', received);
    const socket = sockets[0];
    socket.open();
    expect(socket.send).toHaveBeenCalledWith(
      JSON.stringify({ op: 2, d: { subscribe_to_id: 'test' } })
    );
    socket.message({ op: 0, t: 'INIT_STATE', d: presence });
    socket.message({ op: 1, d: { heartbeat_interval: 2000 } });
    socket.message({ op: 1, d: { heartbeat_interval: 4000 } });
    vi.advanceTimersByTime(12000);
    expect(socket.send).toHaveBeenCalledTimes(4);
    expect(received).toHaveBeenCalledTimes(1);
    disconnect();
    socket.message({ op: 0, t: 'PRESENCE_UPDATE', d: presence });
    expect(received).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('ignores malformed heartbeat intervals without starting a busy timer', () => {
    const disconnect = connectLanyardSocket('test', vi.fn());
    const socket = sockets[0];
    socket.open();
    socket.message({ op: 0, t: 'INIT_STATE', d: presence });
    socket.message({ op: 1, d: {} });
    expect(vi.getTimerCount()).toBe(0);
    disconnect();
  });
});

describe('activity fields', () => {
  it('distinguishes Safari from browsers that also send a Safari token', () => {
    expect(isSafariBrowser('Version/18.0 Safari/605.1.15')).toBe(true);
    expect(isSafariBrowser('Chrome/140.0.0 Safari/537.36')).toBe(false);
    expect(isSafariBrowser('CriOS/123.0 Mobile/15E148 Safari/604.1')).toBe(
      false
    );
    expect(isSafariBrowser('')).toBe(false);
  });

  it('drops invalid timestamps and keeps a plain Unicode status without an emoji ID', () => {
    const data = parseLanyardData({
      ...presence,
      activities: [
        { type: 4, name: 'Status', state: 'Ready', emoji: { name: '🌙' } },
        { type: 2, name: 'Player', timestamps: { start: 1234, end: 1200 } },
        { type: 0, name: 'Other', timestamps: { end: Number.NaN } },
      ],
    });
    expect(data?.activities[0].emoji?.name).toBe('🌙');
    expect(data?.activities[1].timestamps).toEqual({ start: 1234 });
    expect(data?.activities[2].timestamps).toBeUndefined();
    expect(parseLanyardData({ activities: [] })).toBeNull();
    expect(
      parseLanyardData({ ...presence, activities: 'malformed' })
    ).toBeNull();
  });

  it('formats long durations without wrapping or showing negative time', () => {
    expect(convertTime(26 * 3600000 + 61000)).toBe('26:01:01');
    expect(convertTime(92600)).toBe('1:32');
    expect(convertTime(-1234)).toBe('0:00');
    expect(convertTime(Number.NaN)).toBe('0:00');
  });

  it('accepts absolute and proxied images without making broken URLs', () => {
    const link = 'https://example.com/a.png';
    expect(parseDiscordImageUrl(link, '123')).toBe(link);
    expect(
      parseDiscordImageUrl('mp:external/key/https/example.com/a.png')
    ).toBe(link);
    expect(parseDiscordImageUrl('mp:external/missing')).toBeUndefined();
    expect(parseDiscordImageUrl('123', '456')).toBe(
      'https://cdn.discordapp.com/app-assets/456/123'
    );
  });

  it('preserves usable activities and falls back to the small image on Safari', () => {
    const assets = {
      large_image: 'mp:external/key/https/rise.cider.sh/a.avif',
      small_image: 'spotify:other',
    };
    const source = {
      ...presence,
      activities: [null, { name: 'App', type: 2, assets }],
    };
    const data = parseLanyardData(source, true);
    expect(data?.activities).toHaveLength(1);
    expect(data?.activities[0].assets?.large_image).toBe(
      'https://i.scdn.co/image/other'
    );
    expect(data?.activities[0].assets?.small_image).toBeUndefined();
    expect(assets.small_image).toBe('spotify:other');
  });

  it('bounds the server lookup and allows a missing service', async () => {
    const request = vi.fn((_input: string, _options?: RequestInit) =>
      Promise.resolve(Response.json({ success: true, data: presence }))
    );
    vi.stubGlobal('fetch', request);
    expect((await getLanyardData())?.activities[0].name).toBe('Example');
    expect(request.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
    request.mockResolvedValueOnce(
      Response.json({ success: true, data: presence }, { status: 503 })
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await getLanyardData()).toBeNull();
  });
});
