import { readingFor, playScore, type Reading } from '../waypoint/radio';
import { shapeEnvelope } from './clock';
import { loadSide, parseLines, readProgramme, type Edition } from './programme';
import { lookupByFilename } from './directory';
import { Sleeve } from './sequence';
import { Drawer, type SavedPart } from './drawer';
export { Drawer };
type Pairing = {
  keep?: boolean;
  probe?: (file: File) => Promise<number>;
  progress?: (index: number, total: number) => void;
};
import type { AlbumTrack, CaptionFile } from './types';

export type Cut = {
  buffer: AudioBuffer | null;
  length: number;
  energy?: number[];
  trim?: number;
  cap?: CaptionFile;
  warning?: string;
};
export const acceptAudio = '.m4a,.mp3,.wav,.ogg,.flac,.aac,.opus,.mp4,.webm,.aif,.aiff';
export const acceptLocal = acceptAudio + ',.srt,.vtt';
const isRecord = new Set(acceptAudio.split(','));
const title = (name: string) => name.slice(name.lastIndexOf('.')).toLowerCase();
export function measure(buffer: AudioBuffer) {
  const stride = buffer.sampleRate * 0.1;
  const samples = Array.from({ length: Math.min(buffer.numberOfChannels, 2) }, (_, i) => buffer.getChannelData(i));
  const db: number[] = [];
  for (let i = 0; i < buffer.length; i += stride) {
    const end = Math.min(buffer.length, i + stride);
    let sum = 0,
      count = 0;
    for (const channel of samples)
      for (let j = Math.round(i); j < end; j += 16) {
        sum += channel[j] ** 2;
        count++;
      }
    db.push(10 * Math.log10(1e-11 + sum / Math.max(count, 1)));
  }
  return shapeEnvelope(db);
}

export class Library {
  readonly log = new Sleeve();
  readonly list: AlbumTrack[];
  private readings = new Map<number, Reading>();
  private byNumber = new Map<number, AlbumTrack>();
  private database = new Map<string, Edition>();
  private local = new Map<number, Blob>();
  readonly kept = new Set<number>();
  readonly restored: Promise<void>;
  restoreFailed = false;
  private revisions = new Map<number, number>();
  private lengths = new Map<number, number>();
  private lines = new Map<number, CaptionFile>();
  constructor(
    list: AlbumTrack[],
    data?: string | null,
    readonly drawer?: Drawer,
    readonly broadcast = false,
  ) {
    this.list = list;
    this.database = readProgramme(list, data);
    for (const item of list) {
      this.byNumber.set(item.number, item);
      if (broadcast && !data) {
        const reading = readingFor(item);
        if (reading) this.readings.set(item.number, reading);
      }
    }
    this.restored = this.restore();
  }
  private async restore() {
    if (!this.drawer) return;
    try {
      for (const part of await this.drawer.load()) {
        const { n, id } = part;
        if (this.track(n)?.id !== id) continue;
        this.kept.add(n);
        if (part.kind === 'sound') {
          this.local.set(n, part.content);
          this.revisions.set(n, this.revision(n) + 1);
          this.lengths.set(n, part.length);
        } else this.lines.set(n, { id, number: n, timing: 'timed', source: 'Local subtitles', cues: part.cues });
      }
    } catch {
      this.restoreFailed = true;
    }
  }
  /** Only discard the active copy after the database transaction commits. */
  async forget(n?: number) {
    await this.restored;
    const selected = n === undefined ? [...this.kept] : [n];
    if (this.kept.size && (n === undefined || this.kept.has(n))) await this.drawer?.forget(n);
    for (const id of selected) {
      this.kept.delete(id);
      this.unlink(id);
    }
  }
  reading(n: number) {
    return this.local.has(n) ? undefined : this.readings.get(n);
  }
  source(n: number) {
    return this.byNumber.get(n)!;
  }
  track(n: number) {
    return this.reading(n)?.track ?? this.source(n);
  }
  private entry(n: number) {
    return this.database.get(this.track(n)?.id);
  }
  has(n: number) {
    return this.local.has(n) || this.readings.has(n) || !!this.entry(n)?.recorded;
  }
  linked(n: number) {
    return this.local.has(n) || this.lines.has(n);
  }
  cap(n: number) {
    return this.reading(n)?.file ?? this.lines.get(n) ?? this.entry(n)?.captions;
  }
  length(n: number) {
    return this.lengths.get(n) ?? this.reading(n)?.route.seconds ?? this.entry(n)?.length ?? (this.cap(n)?.cues.at(-1)?.end ?? 113) + 7;
  }
  get available() {
    return this.list.filter((t) => this.has(t.number)).map((t) => t.number);
  }
  revision(n: number) {
    return this.revisions.get(n) ?? 0;
  }
  unlink(n: number) {
    if (this.local.delete(n)) this.revisions.set(n, this.revision(n) + 1);
    this.lengths.delete(n);
    this.lines.delete(n);
  }
  get count() {
    return this.available.length;
  }

  /** Pair for this session unless retention was requested for this import.
   * Ambiguous pairs stay unassigned.
   * No guessed filenames, stored handles or remote file lookups. */
  async attach(files: File[], target?: number, options: Pairing = {}) {
    await this.restored;
    const retained: SavedPart[] = [];
    let saveFailed = false;
    const candidates = new Map<string, { file: File; n: number; sub: boolean }[]>();
    let records = 0,
      lines = 0;
    for (const file of files) {
      const extension = title(file.name),
        sub = extension === '.srt' || extension === '.vtt';
      if (!file.size || (!sub && !isRecord.has(extension)) || file.size > (sub ? 2e6 : 180 * 1024 * 1024)) continue;
      const n = target ?? lookupByFilename(this.list, file.name)?.number;
      if (!n || !this.byNumber.has(n)) continue;
      const key = n + (sub ? 's' : 'r');
      if (!candidates.has(key)) candidates.set(key, []);
      candidates.get(key)!.push({ file, n, sub });
    }
    let index = 0;
    for (const pairs of candidates.values()) {
      options.progress?.(++index, candidates.size);
      if (pairs.length !== 1) continue;
      const { file, n, sub } = pairs[0];
      if (sub) {
        try {
          const cues = parseLines(await file.text());
          this.lines.set(n, { id: this.track(n).id, number: n, timing: 'timed', source: 'Local subtitles', cues });
          if (options.keep) retained.push({ id: this.track(n).id, n, kind: 'words', cues });
          lines++;
        } catch {
          /* Keep the existing edition intact on invalid input. */
        }
      } else {
        try {
          const length = await options.probe?.(file);
          if (length !== undefined && (!Number.isFinite(length) || length < 1 || length > 3600)) continue;
          if (options.keep) {
            // Slicing drops File.name, lastModified, and relative path metadata.
            if (length !== undefined)
              retained.push({ id: this.track(n).id, n, kind: 'sound', length, content: file.slice() });
            else saveFailed = true;
          }
          this.revisions.set(n, this.revision(n) + 1);
          this.local.set(n, file);
          if (length !== undefined) this.lengths.set(n, length);
          else this.lengths.delete(n);
          records++;
        } catch {
          // Preserve a working performance if the new file is unreadable.
        }
      }
    }
    if (retained.length && this.drawer) {
      try {
        await this.drawer.save(retained);
        for (const item of retained) this.kept.add(item.n);
      } catch {
        saveFailed = true;
      }
    } else if (retained.length) saveFailed = true;
    return { records, lines, missed: files.length - records - lines, ...(saveFailed ? { saveFailed } : {}) };
  }
  async cut(n: number, c: BaseAudioContext | null, signal?: AbortSignal): Promise<Cut> {
    const cap = this.cap(n);
    const preview = { cap, length: this.length(n), buffer: null };
    const entry = this.entry(n),
      local = this.local.get(n);
    const letter = this.reading(n);
    if (letter && c) {
      const buffer = await playScore(letter.route, c, signal);
      return { cap, length: buffer.duration, buffer, energy: measure(buffer), trim: .85 };
    }
    if (!local && !entry?.recorded && !letter) return preview;
    if (!c) return { ...preview, warning: 'Sound is unavailable in this browser. Showing the scenery only.' };
    let bytes: ArrayBuffer;
    if (local) bytes = await local.arrayBuffer();
    else bytes = await loadSide(entry!, signal);
    signal?.throwIfAborted();
    const buffer = await c.decodeAudioData(bytes);
    signal?.throwIfAborted();
    if (!Number.isFinite(buffer.duration) || buffer.duration < 1 || buffer.duration > 3600)
      throw new Error('Choose a recording between a second and an hour.');
    if (!local && entry && Math.abs(buffer.duration - entry.length) > 0.5)
      throw new Error('Audio duration differs from the programme.');
    if (this.local.get(n) === local) this.lengths.set(n, buffer.duration);
    const mismatch = local && cap && !this.lines.has(n) && entry && Math.abs(entry.length - buffer.duration) > 3;
    return {
      cap,
      length: buffer.duration,
      buffer,
      energy: (!local && entry?.energy) || measure(buffer),
      // A replacement cut must never inherit another master’s calibration.
      trim: local ? 0.5 : (entry?.trim ?? 0.5),
      warning: mismatch ? 'A different cut. Adjust the timing or pair English subtitles.' : undefined,
    };
  }
}
