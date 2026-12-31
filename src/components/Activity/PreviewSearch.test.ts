import { afterEach, expect, it, vi } from 'vite-plus/test';
import { findPreview } from './PreviewSearch';

const track = {
  trackName: 'Café!',
  artistName: 'Band',
  previewUrl: 'https://example.test/preview',
};
const search = (signal = new AbortController().signal) =>
  findPreview('Café', 'Band feat. Guest', signal);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('skips malformed records, unrelated songs and missing or invalid sources', async () => {
  const results = [
    null,
    {},
    { ...track, artistName: '', previewUrl: 'https://example.test/no-artist' },
    { ...track, artistName: 'Other', previewUrl: 'https://example.test/other' },
    { ...track, trackName: 'Cafe', previewUrl: 'https://example.test/other' },
    { ...track, previewUrl: 'bad-path' },
    { ...track, previewUrl: undefined },
    track,
  ];
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ results })));
  await expect(search()).resolves.toBe(track.previewUrl);
});

it('distinguishes missing previews from service failures and malformed responses', async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ results: [] }))
    .mockResolvedValueOnce(Response.json({ results: [track] }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json({ results: [track] }));
  vi.stubGlobal('fetch', request);
  await expect(search()).resolves.toBeUndefined();
  await expect(
    findPreview('Other song', '', new AbortController().signal)
  ).resolves.toBeUndefined();
  await expect(search()).rejects.toThrow();
  await expect(search()).rejects.toThrow();
  await expect(search()).resolves.toBe(track.previewUrl);
});

it('cancels pending requests on timeout or when the card closes', async () => {
  const deadline = new AbortController();
  const timeout = vi
    .spyOn(AbortSignal, 'timeout')
    .mockReturnValueOnce(deadline.signal);
  vi.stubGlobal(
    'fetch',
    (_: unknown, { signal }: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) =>
        signal.addEventListener(
          'abort',
          () => reject(signal.reason as DOMException),
          {
            once: true,
          }
        )
      )
  );
  const stalled = search();
  expect(timeout).toHaveBeenCalledWith(8000);
  deadline.abort(new DOMException('Timed out', 'TimeoutError'));
  await expect(stalled).rejects.toMatchObject({ name: 'TimeoutError' });
  const card = new AbortController();
  const obsolete = search(card.signal);
  card.abort();
  await expect(obsolete).rejects.toMatchObject({ name: 'AbortError' });
});
