import type { AlbumTrack } from './types';

export function clockText(value: number) {
  const t = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  const padded = (n: number) => String(n).padStart(2, '0');
  const min = Math.floor(t / 60);
  return (min < 60 ? String(min) : Math.floor(min / 60) + ':' + padded(min % 60)) + ':' + padded(t % 60);
}
export const albumNumber = (num: number) => String(num).padStart(3, '0');
export function searchable(s: string) {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[’'`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
const keys = new WeakMap<AlbumTrack, string>();
const artistAliases = [
  ['лампабикт', 'lampabikt'],
  ['лунный бард', 'lunnyy bard lunny bard'],
  ['элли на маковом поле', 'elli na makovom pole'],
  ['канцлер ги', 'kantsler gi kancler gi'],
  ['забей лерочка', 'zabey lerochka'],
  ['танцы минус', 'tantsy minus'],
  ['гречка', 'grechka'],
].map(([artist, alias]) => [searchable(artist), alias]);

export function indexText(t: AlbumTrack) {
  let k = keys.get(t);
  if (!k) {
    const a = searchable(t.artist);
    k = [
      a,
      searchable(t.title),
      searchable(t.titleEn),
      searchable(t.id),
      albumNumber(t.number),
      ...artistAliases.filter(([name]) => a.includes(name)).map(([, s]) => s),
    ].join(' ');
    keys.set(t, k);
  }
  return k;
}

export function discover<T extends AlbumTrack>(catalog: readonly T[], query: string, place?: (s: T) => string) {
  const text = query.trim();
  if (!text) return catalog.slice();
  if (/^#\d{1,3}$/.test(text)) return catalog.filter((t) => t.number === Number(text.slice(1)));
  const parts = searchable(text).split(' ').filter(Boolean);
  return catalog.filter((t) => {
    const key = indexText(t) + (place ? ' ' + searchable(place(t)) : '');
    return parts.every((part) => key.includes(part));
  });
}

/** No fuzzy automatic imports. Position or a unique exact title/artist must agree. */
export function lookupByFilename<T extends AlbumTrack>(catalog: readonly T[], file: string): T | null {
  if (/[\\/\0]/.test(file)) return null;
  const name = file.replace(/\.[^.]+$/, '').trim();
  const numbered = /^(\d{3})(?:\s*[-._— ]+\s*(.+))?$/.exec(name);
  const byNumber = numbered && catalog.find((t) => t.number === Number(numbered[1]));
  if (byNumber && !numbered?.[2]) return byNumber;
  const wanted = searchable(byNumber ? (numbered?.[2] ?? '') : name);
  if (!wanted) return null;
  const exact = catalog.filter((t) => {
    const artist = searchable(t.artist);
    return [t.id, t.title, t.titleEn].some((s) => {
      const title = searchable(s);
      return title === wanted || artist + ' ' + title === wanted || title + ' ' + artist === wanted;
    });
  });
  if (exact.length === 1 && (!byNumber || byNumber === exact[0])) return exact[0];
  if (byNumber && exact.includes(byNumber)) return byNumber;
  return null;
}
