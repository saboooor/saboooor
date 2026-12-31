import { expect, test, vi } from 'vite-plus/test';
import { recordWave } from './waves';

function fixture(value: string | null, waved = false) {
  const store = {
    get: vi.fn().mockResolvedValue(value),
    put: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  };
  const cookie = { has: vi.fn(() => waved), set: vi.fn() };
  return { store, cookie };
}

test.each([
  [null, 1],
  ['0', 1],
  ['42', 43],
] as const)('records a wave starting at %s', async (value, expected) => {
  const { store, cookie } = fixture(value);
  expect(await recordWave(store, cookie)).toBe(expected);
  expect(store.put).toHaveBeenCalledWith('waves', String(expected));
  expect(cookie.set).toHaveBeenCalledWith('waved', 'true', {
    path: '/',
    maxAge: 604800,
  });
});

test('the same cookie prevents counting a second wave on another page', async () => {
  const { store, cookie } = fixture('12', true);
  expect(await recordWave(store, cookie)).toBe(12);
  expect(store.put).not.toHaveBeenCalled();
  expect(cookie.set).not.toHaveBeenCalled();
});

test.each(['', 'NaN', '-3', '1.5', '1e3', '9007199254740991'])(
  'preserves invalid or exhausted counters (%s) and allows retry',
  async (value) => {
    const { store, cookie } = fixture(value);
    expect(await recordWave(store, cookie)).toBeNull();
    expect(store.put).not.toHaveBeenCalled();
    expect(cookie.set).not.toHaveBeenCalled();
  }
);

test('a failed write leaves the visitor free to retry', async () => {
  const { store, cookie } = fixture('7');
  store.put.mockRejectedValueOnce(new Error('KV unavailable'));
  await expect(recordWave(store, cookie)).rejects.toThrow('KV unavailable');
  expect(cookie.set).not.toHaveBeenCalled();
  expect(await recordWave(store, cookie)).toBe(8);
  expect(cookie.set).toHaveBeenCalledTimes(1);
});

test('missing storage never issues a success cookie', async () => {
  const { cookie } = fixture(null);
  expect(await recordWave(undefined, cookie)).toBeNull();
  expect(cookie.set).not.toHaveBeenCalled();
});
