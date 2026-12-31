import { isObject, webUrl } from './Lanyard';

const normalize = (value: string) =>
  value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export async function findPreview(
  title: string,
  artist: string,
  signal: AbortSignal
) {
  const query = new URLSearchParams({
    term: `${title} ${artist}`,
    entity: 'song',
    limit: '10',
  });
  const response = await fetch(
    `https://itunes.apple.com/search?${query.toString()}`,
    { signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]) }
  );
  if (!response.ok) throw new Error('Preview search failed');
  const data: unknown = await response.json();
  if (!isObject(data) || !Array.isArray(data.results))
    throw new Error('Invalid preview response');

  const name = normalize(title);
  const by = normalize(artist);
  for (const song of data.results) {
    if (
      !isObject(song) ||
      typeof song.trackName !== 'string' ||
      normalize(song.trackName) !== name
    )
      continue;
    if (by) {
      const candidate =
        typeof song.artistName === 'string' ? normalize(song.artistName) : '';
      if (!candidate || (!by.includes(candidate) && !candidate.includes(by)))
        continue;
    }
    const url = webUrl(song.previewUrl);
    if (url) return url;
  }
}
