import { isTownSlot } from '../core/archive.ts';
import { Sleeve, valid } from '../album/sequence';
import { sessionOnly } from '../core/shelf';
import type { RecordCard } from '../manhattan/duty';
import { decodeShot, type Negative } from '../manhattan/filmRoll';
import { validNext } from '../manhattan/interline';
import { fromRecord, indexOfService } from '../manhattan/patterns';
import { Passage } from '../story/route';
import { storySlot } from '../story/storage';
import { journeys } from '../voyage/events';

type Shelf = Pick<Storage, 'getItem'> & Partial<Pick<Storage, 'key' | 'length'>>;

/**
 * Optional live sources take precedence over the corresponding disk slots.
 * Pass the current city.log, journey.pass, city.night.library.log and
 * city.album.frames for play in a private window or a temporary story.
 * The camera owns IndexedDB. The passport never opens or creates a database.
 */
export interface PassportSources {
  readonly duties?: readonly RecordCard[];
  readonly story?: Pick<Passage, 'boarded' | 'stage' | 'served' | 'ends' | 'last' | 'safe'>;
  readonly album?: Pick<Sleeve, 'visits' | 'saved'>;
  readonly photos?: readonly Negative[];
  readonly storage?: Shelf | null;
}

// Same slot as manhattan/duty.recordKey. Importing Duty here would also
// initialise the live district just to read a page of its service ledger.
const dutySlot = 'waypoint-avenues-v1';
const counter = (value: unknown, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max;

function localShelf() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

// The game's readStorySlot migrates older saves on read. Looking at the
// passport must not create a save or overwrite a second tab's journey.
function legacyStory(shelf: Shelf) {
  if (!shelf.key || !counter(shelf.length)) return null;
  for (let i = 0; i < shelf.length; i++) {
    const key = shelf.key(i);
    if (!key || !isTownSlot(key)) continue;
    try {
      const p = JSON.parse(shelf.getItem(key) ?? 'null');
      if (p?.version === 1 && typeof p.boarded === 'boolean' && Number.isInteger(p.stage) &&
          Array.isArray(p.met) && Array.isArray(p.served) && Array.isArray(p.arches)) return p;
    } catch {
      // A different town's broken save does not invalidate this journey.
    }
  }
  return null;
}

/** Only a completed duty can count. A selected ticket, a relief checkpoint
 * and a live score are not evidence of a finished run. Reconcile the total
 * with its stop detail, including empty By request stops marked PASS. */
function callsServed(q: RecordCard): number | undefined {
  if (!q || typeof q !== 'object') return;
  const line = fromRecord(q);
  if (!line || !counter(q.year) || !counter(q.sky, 3) || !counter(q.time) || !q.time ||
      !counter(q.aboard, 200) || !counter(q.points, 100) || q.calls !== line.calls.length + 1 ||
      !counter(q.missed, q.calls - 2)) return;
  if (q.seed !== undefined && !Number.isSafeInteger(q.seed)) return;
  if (q.turn !== undefined && (q.slot !== undefined || !validNext(q.turn, indexOfService(line), q.sky) ||
      q.manual !== q.turn.plant.measured)) return;
  // Earlier local shifts predate per-stop recordings.
  if (q.detail === undefined) return q.pattern === 'request' ? undefined : q.calls - q.missed;
  if (!Array.isArray(q.detail) || q.detail.length !== q.calls) return;
  let missed = 0, passed = 0;
  for (const [i, stop] of q.detail.entries()) {
    if (typeof stop?.miss !== 'boolean' || (stop.clear !== undefined && typeof stop.clear !== 'boolean')) return;
    if ((stop.miss || stop.clear) && (i === 0 || i === q.calls - 1)) return;
    if (stop.clear && (stop.miss || q.pattern !== 'request')) return;
    if (stop.miss) missed++;
    if (stop.clear) passed++;
  }
  if (missed === q.missed) return q.calls - missed - passed;
}

function streetHistory(records: readonly RecordCard[], invalid: () => void) {
  const ports = new Set<(typeof journeys)[number]>();
  const seen = new Set<string>();
  let stops = 0, fare = false, clean = false, note = false;
  // Duty records is a rolling file. Respect its own thirty-entry limit.
  for (const q of records.slice(0, 30)) {
    const served = callsServed(q);
    if (served === undefined) {
      invalid();
      continue;
    }
    const key = [q.code, q.year, q.seed].join('/');
    if (seen.has(key)) continue;
    seen.add(key);
    stops += served;
    fare ||= q.aboard > 0;
    clean ||= q.aboard > 0 && q.missed === 0;
    note ||= (q.note === 'invite' && q.collected === 1) ||
      (q.note === 'case' && counter(q.collected, 3) && q.collected > 0);
    if (q.ticket === 'tour') {
      const bits = q.stamps;
      if (counter(bits, (1 << journeys.length) - 1))
        journeys.forEach((port, i) => { if (bits & (1 << i)) ports.add(port); });
    } else if (q.ticket === undefined || q.ticket === 'chance' || q.ticket === q.passage) {
      // On a single diversion, passage is only recorded once the event
      // starts. The choice alone can also occur on a purely city journey.
      for (const port of journeys) if (q.passage === port) ports.add(port);
    }
  }
  return { stops, fare, clean, note, ports };
}

/** Normalise the three separate ledgers without a save, migration or flush.
 * A bad slot never suppresses progress in another part of the game. */
export function progress(sources: PassportSources) {
  const shelf = sources.storage === undefined ? localShelf() : sources.storage;
  let saved = !!shelf && !sessionOnly() && sources.story?.safe !== false && sources.album?.saved !== false;
  const invalid = () => { saved = false; };
  const read = (slot: string) => {
    if (!shelf) return null;
    try {
      const raw = shelf.getItem(slot);
      if (raw === null && slot === storySlot) return legacyStory(shelf);
      return raw === null ? null : JSON.parse(raw);
    } catch {
      invalid();
      return null;
    }
  };

  const records = sources.duties ?? read(dutySlot) ?? [];
  if (!Array.isArray(records)) invalid();
  const city = streetHistory(Array.isArray(records) ? records : [], invalid);
  const camera = sources.photos?.some((frame) => !!decodeShot(frame)) ?? false;

  const story = sources.story;
  const record = story ? {
    version: 1, stage: story.stage, boarded: story.boarded,
    served: [...story.served], ends: [...story.ends], last: story.last,
  } : read(storySlot);
  // Passage validates the two-neighbour rule for each successive district
  // and the Old Hermit's requirements for a legitimate ending.
  const readable = record?.version === 1 && typeof record.boarded === 'boolean' &&
    counter(record.stage, 3) && Array.isArray(record.served);
  if (record !== null && !readable) invalid();
  const pass = new Passage(readable && record.boarded ? record : null);
  if (!pass.safe) invalid();

  // A scenic ride is logged when its world fills the view. A saved queue,
  // a favourite and a full playback ticket are all distinct from a visit.
  const album = sources.album ? { v: 1, visits: sources.album.visits } : read(Sleeve.key);
  const visited = new Set<number>();
  if (album?.v === 1 && (album.visits === undefined || Array.isArray(album.visits))) {
    for (const n of album.visits ?? []) if (valid(n)) visited.add(n);
  } else if (album !== null) invalid();
  return { city, camera, visited, pass, saved };
}
