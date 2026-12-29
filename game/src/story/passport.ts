import { previousFile } from '../core/archive.ts';
import { cityStrip, envelope } from '../excursion/negatives';
import { marks, mergeMarks } from '../core/service';
import { type Profile, profileSlot } from '../core/profile';
import { replaceActive } from '../core/shelf';
import { Album } from './album';
import { bookSlot, Roll, exposures, validShot } from './film';
import { cast, Passage } from './route';
import { albumSlot, storySlot } from './storage';

/** Checkpoints carry only the player's journey and game-camera prints.
 * Sound, rendering, input preferences and any browser data stay on the device. */
export interface JourneyData {
  pass: Passage;
  prints: Roll;
  album: Album;
  profile: Profile;
}

type Service = ReturnType<Profile['snapshot']>;
const edition = 1;
export const nameSize = 28;
// 10 camera proofs, 3 whale prints, 11 city thumbnails and the journey.
export const maxFile = 3_400_000;
export const tidy = (v: string) =>
  v
    .normalize('NFC')
    .replace(/[\p{C}<>]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim()
    .slice(0, nameSize)
    .replace(/[\uD800-\uDBFF]$/u, '')
    .trimEnd();

export interface TicketCase {
  format: 'waypoint-13';
  edition: typeof edition;
  saved: number;
  label: string;
  story: ReturnType<Passage['snapshot']>;
  duty: Service;
  pictures: ReturnType<Roll['snapshot']>;
  whales: string[] | null;
}

export function pack(data: JourneyData, name: string): TicketCase {
  const { pass, profile, prints, album } = data;
  const duty = profile.snapshot();
  duty.stamps = duty.stamps.filter((id) => cast.some((person) => person.id === id));
  return {
    format: 'waypoint-13',
    edition,
    label: tidy(name) || tidy(pass.boarded ? pass.status : 'First departure'),
    saved: Date.now(),
    story: pass.snapshot(),
    duty,
    pictures: prints.snapshot(),
    whales: album.prints.every(Boolean) ? album.prints.slice() : null,
  };
}

function matches(v: unknown, normal: unknown): boolean {
  if (v === normal) return true;
  if (
    !v ||
    !normal ||
    typeof v !== 'object' ||
    typeof normal !== 'object' ||
    Array.isArray(v) !== Array.isArray(normal)
  )
    return false;
  const keys = Object.keys(normal);
  return (
    keys.length === Object.keys(v).length &&
    keys.every(
      (k) => Object.hasOwn(v, k) && matches((v as Record<string, unknown>)[k], (normal as Record<string, unknown>)[k]),
    )
  );
}

const integer = (v: unknown, hi: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= hi;
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const invalid = () => new Error('This isn’t a complete Waypoint save.');
function shift(v: unknown): Service {
  if (
    !plain(v) ||
    !integer(v.unlocked, 99999) ||
    !v.unlocked ||
    !integer(v.best, 100000) ||
    !integer(v.stars, 5) ||
    !Array.isArray(v.stamps) ||
    v.stamps.length > cast.length ||
    new Set(v.stamps).size !== v.stamps.length ||
    v.stamps.some((x) => typeof x !== 'string' || !cast.some((person) => person.id === x))
  )
    throw invalid();
  const records = marks(v.records);
  if (
    v.records !== undefined &&
    (!records.length ||
      records.some((m) => m.night > Number(v.unlocked) || m.money > Number(v.best) || m.stars > Number(v.stars)))
  )
    throw invalid();
  return {
    unlocked: Number(v.unlocked),
    best: Number(v.best),
    stars: Number(v.stars),
    stamps: [...v.stamps],
    ...envelope(cityStrip(v.city)),
    ...(records.length ? { records } : {}),
  };
}

/** Rebuild from the same rules used for older browser saves. Compare to
 * the incoming shape so a truncated or inconsistent file fails visibly
 * instead of silently turning into an empty journey. */
export function unpack(raw: unknown): TicketCase {
  if (!plain(raw) || (raw.format !== 'waypoint-13' && raw.format !== previousFile('waypoint-13'))) throw invalid();
  if (raw.edition !== edition) throw new Error('This edition of the game can’t read that save.');
  if (
    typeof raw.label !== 'string' ||
    raw.label.length > nameSize ||
    !raw.label.trim() ||
    !integer(raw.saved, 8.64e15) ||
    !plain(raw.story) ||
    !Array.isArray(raw.pictures) ||
    raw.pictures.length !== exposures ||
    raw.pictures.some((photo) => photo !== null && !validShot(photo)) ||
    !(raw.whales === null || Array.isArray(raw.whales))
  )
    throw invalid();
  const pass = new Passage(raw.story);
  const prints = new Roll(raw.pictures);
  const album = new Album(raw.whales);
  const data: TicketCase = {
    format: 'waypoint-13',
    edition,
    label: tidy(raw.label),
    saved: Number(raw.saved),
    story: pass.snapshot(),
    duty: shift(raw.duty),
    pictures: prints.snapshot(),
    whales: album.prints.every(Boolean) ? album.prints.slice() : null,
  };
  if (!pass.safe || !prints.safe || !album.safe || !matches(raw, data)) throw invalid();
  // Validate stored copies too. A preview may show an image before it is loaded.
  for (const src of photographs(data)) dimensions(src);
  return data;
}

// Check the dimensions before allocating image buffers for imported files.
// Game cameras write 8:5 JPEG prints up to 960 × 600. No URLs are fetched.
function printSize(src: string) {
  const bad = () => new Error('A photograph in this save could not be read.');
  if (!src.startsWith('data:image/jpeg;base64,')) throw bad();
  const jpg = atob(src.slice(23));
  const byte = (i: number) => jpg.charCodeAt(i);
  const word = (i: number) => byte(i) * 256 + byte(i + 1);
  if (word(0) !== 0xffd8 || word(jpg.length - 2) !== 0xffd9) throw bad();
  let i = 2;
  while (i < jpg.length - 3) {
    if (byte(i) !== 0xff) throw bad();
    while (byte(i) === 0xff) i++;
    const marker = byte(i++);
    const n = word(i);
    if (n < 2 || i + n > jpg.length) throw bad();
    if (marker >= 0xc0 && marker <= 0xc2) {
      const h = word(i + 3),
        w = word(i + 5);
      if (!w || w > 960 || !h || h > 600 || Math.round(w * 0.625) !== h) throw bad();
      return { w, h };
    }
    if (marker === 0xda) break;
    i += n;
  }
  throw bad();
}

function photographs(data: TicketCase) {
  return [
    ...(data.whales || []),
    ...(data.duty.city ?? []).flatMap((p) => (p ? [p] : [])),
    ...data.pictures.flatMap((p) => (p ? [p.data] : [])),
  ];
}
function dimensions(src: string) {
  try {
    return printSize(src);
  } catch {
    throw new Error('A photograph in this save could not be read.');
  }
}
export async function checkPhotos(data: TicketCase) {
  for (const src of photographs(data)) {
    try {
      const { w, h } = dimensions(src);
      const image = new Image();
      image.src = src;
      await image.decode();
      if (image.naturalWidth !== w || image.naturalHeight !== h) throw invalid();
    } catch {
      throw new Error('A photograph in this save could not be read.');
    }
  }
  return data;
}

export async function readCase(file: File) {
  if (!file.size || file.size > maxFile) throw invalid();
  let raw: unknown;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    throw invalid();
  }
  return checkPhotos(unpack(raw));
}

/** No reads of disk state for a new story. Keep all four writes under
 * the same rollback policy as importing a save. */
export function boardAgain(state: JourneyData) {
  const data = pack(
    { pass: new Passage(null), prints: new Roll(null), album: new Album(null), profile: state.profile },
    'Central Station',
  );
  return data;
}

/** Replace references inside the live objects. The scene, driver, camera
 * and keepsake inspector can all retain their original object references. */
export function restore(state: JourneyData, parcel: TicketCase, temporary = false) {
  const data = unpack(parcel);
  const { profile } = state;
  const merged = {
    unlocked: Math.max(profile.unlocked, data.duty.unlocked),
    best: Math.max(profile.best, data.duty.best),
    stars: Math.max(profile.stars, data.duty.stars),
    stamps: new Set([...profile.stamps, ...data.duty.stamps]),
    records: mergeMarks(profile.records, data.duty.records ?? []),
    city: profile.city.map((photo, i) => photo ?? data.duty.city?.[i] ?? null),
  };
  const book = new Passage(data.story),
    photos = new Roll(data.pictures),
    album = new Album(data.whales);
  replaceActive(
    {
      [profileSlot]: JSON.stringify({
        settings: profile.settings,
        ...(profile.harbour ? { harbour: true } : {}),
        ...merged,
        stamps: [...merged.stamps],
      }),
      [storySlot]: JSON.stringify(data.story),
      [bookSlot]: JSON.stringify(data.pictures),
      [albumSlot]: JSON.stringify(data.whales),
    },
    temporary,
  );
  Object.assign(state.pass, book);
  Object.assign(state.prints, photos);
  Object.assign(state.album, album);
  Object.assign(profile, merged);
  state.album.safe = state.prints.safe = state.pass.safe = profile.saved = !temporary;
}
