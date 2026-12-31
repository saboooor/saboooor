import type { Cookie } from '@qwik.dev/router';

interface WaveStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<unknown>;
}

export async function recordWave(
  store: WaveStore | undefined,
  cookie: Pick<Cookie, 'has' | 'set'>
) {
  if (!store) return null;
  const raw = await store.get('waves');
  // A missing key starts a new counter. Never overwrite damaged data.
  if (raw !== null && !/^\d+$/.test(raw)) return null;
  const current = Number(raw ?? '0');
  if (!Number.isSafeInteger(current)) return null;
  if (cookie.has('waved')) return current;

  const next = current + 1;
  if (!Number.isSafeInteger(next)) return null;
  await store.put('waves', String(next));
  cookie.set('waved', 'true', { path: '/', maxAge: 60 * 60 * 24 * 7 });
  return next;
}
