import type { AlbumTrack, Caption, CaptionFile } from './types';

export interface Edition {
  id: string;
  number: number;
  length: number;
  recorded: boolean;
  checksum?: string;
  trim?: number;
  energy?: number[];
  captions?: CaptionFile;
}

const validTimings = new Set(['untimed', 'timed', 'approximate', 'missing', 'instrumental']);
function validReading(cue: Caption) {
  const { words, focus, text, start, end } = cue;
  if (words !== undefined) {
    return (
      focus === undefined &&
      Array.isArray(words) &&
      words.length > 0 &&
      words.length <= text.length &&
      words.every(
        (w, i) =>
          w &&
          typeof w.text === 'string' &&
          w.text.length <= text.length &&
          w.text.trim() &&
          Number.isFinite(w.start) &&
          Number.isFinite(w.end) &&
          w.start >= start &&
          w.end <= end &&
          w.start < w.end &&
          (!i || w.start >= words[i - 1].start),
      ) &&
      words
        .map((w) => w.text)
        .join(' ')
        .replace(/\s+/g, ' ') === text.trim().replace(/\s+/g, ' ')
    );
  }
  if (focus === undefined) return true;
  const limit = Math.ceil((end - start) * 1000);
  const tokens = text.trim().split(/\s+/).length;
  return (
    Array.isArray(focus) &&
    focus.length > 0 &&
    focus.length <= 1024 &&
    focus.every(
      (a, i) =>
        Array.isArray(a) &&
        a.length === 4 &&
        a.every(Number.isSafeInteger) &&
        a[0] >= 0 &&
        a[0] < a[1] &&
        a[1] <= limit &&
        (!i || a[0] >= focus[i - 1][0]) &&
        a[2] >= 0 &&
        a[2] < a[3] &&
        a[3] <= tokens,
    )
  );
}

export function validCues(cues: Caption[]) {
  return (
    Array.isArray(cues) &&
    cues.length <= 15000 &&
    cues.every(
      (c, i) =>
        c &&
        Number.isFinite(c.start) &&
        Number.isFinite(c.end) &&
        c.start >= 0 &&
        c.end > c.start &&
        c.end <= 24 * 3600 &&
        (!i || c.start >= cues[i - 1].end - 0.0001) &&
        typeof c.text === 'string' &&
        c.text.length <= 1000 &&
        c.text.trim().length > 0 &&
        validReading(c),
    )
  );
}

/** Private editions are opt-in. A side of the programme can be absent or corrupt
 * without losing the city or the other sides. Only compiled ids can select a path. */
export function readProgramme(list: readonly AlbumTrack[], payload?: string | null) {
  const found = new Map<string, Edition>();
  if (!payload) return found;
  try {
    const source = JSON.parse(payload);
    if (source?.version !== 1 || !Array.isArray(source.tracks)) return found;
    for (const entry of source.tracks) {
      const track = list.find((t) => t.id === entry?.id && t.number === entry?.number);
      if (!track || found.has(track.id)) continue;
      const { id, number } = track;
      const { length, energy, captions } = entry;
      if (!Number.isFinite(length) || length < 1 || length > 3600) continue;
      const e: Edition = {
        id,
        number,
        length,
        recorded: entry.recorded === true && /^[0-9a-f]{64}$/.test(entry.checksum),
      };
      if (e.recorded) {
        e.checksum = entry.checksum;
        if (Number.isFinite(entry.trim) && entry.trim > 0 && entry.trim <= 1) e.trim = entry.trim;
      }
      if (
        e.recorded &&
        Array.isArray(energy) &&
        energy.length <= length * 10 + 4 &&
        energy.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)
      )
        e.energy = energy;
      if (
        captions?.id === id &&
        captions.number === number &&
        validTimings.has(captions.timing) &&
        validCues(captions.cues)
      )
        e.captions = captions;
      found.set(id, e);
    }
  } catch {
    /* An unpaired city build is still playable. */
  }
  return found;
}

function seconds(raw: string) {
  const m = /^(?:(\d{1,2}):)?([0-5]\d):([0-5]\d)[,.](\d{1,3})$/.exec(raw);
  if (!m) throw new Error('Use minutes, seconds and milliseconds for each cue.');
  return Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number('0.' + m[4]);
}
/** Import plain SRT and WebVTT as inert lines. Never insert markup into the HUD. */
export function parseLines(s: string): Caption[] {
  const result: Caption[] = [];
  if (s.length > 2_000_000) throw new Error('Please choose a smaller subtitle file.');
  for (const block of s
    .replace(/^\uFEFF/, '')
    .trim()
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n+/)) {
    const lines = block.trim().split('\n');
    if (/^(?:WEBVTT|NOTE|STYLE|REGION)(?:\s|$)/.test(lines[0])) continue;
    if (!lines[0].includes('-->')) lines.shift();
    const timing = /^\s*(\S+)\s+-->\s+(\S+)(?:\s+.*)?$/.exec(lines.shift() ?? '');
    if (!timing) throw new Error('Choose a timed .srt or .vtt file.');
    const text = lines
      .join('\n')
      .replace(/<[^>]{0,128}>/g, '')
      .replace(/\{\\[^}]{1,64}\}/g, '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .trim();
    const start = seconds(timing[1]),
      end = seconds(timing[2]);
    if (text) result.push({ start, end, text });
  }
  if (!result.length || !validCues(result))
    throw new Error('Use timed English lines in order, without overlapping cues.');
  return result;
}

export function readBytes(base64: string): ArrayBuffer {
  const native = (Uint8Array as typeof Uint8Array & { fromBase64?: (b: string) => Uint8Array<ArrayBuffer> })
    .fromBase64;
  if (native) return native(base64).buffer;
  const size = (base64.length / 4) * 3 - (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0);
  const bytes = new Uint8Array(size);
  // At most a quarter megabyte of transient storage on older WebKit.
  for (let i = 0, j = 0; i < base64.length; i += 262144) {
    const piece = atob(base64.slice(i, i + 262144));
    for (let k = 0; k < piece.length; k++) bytes[j++] = piece.charCodeAt(k);
  }
  return bytes.buffer;
}

/** Classic sidecar ships only base64 bytes from the packer. It works with
 * file:// and avoids decoding the whole library (or needing a local server). */
export async function loadSide(entry: Edition, signal?: AbortSignal): Promise<ArrayBuffer> {
  if (
    !entry.recorded ||
    !entry.checksum ||
    !Number.isInteger(entry.number) ||
    entry.number < 1 ||
    entry.number > 999
  )
    throw new Error('This record is not paired.');
  if (signal?.aborted) throw new DOMException('Song changed', 'AbortError');
  const bytes = await new Promise<ArrayBuffer>((resolve, reject) => {
    const tag = document.createElement('script') as HTMLScriptElement & { bytes?: string };
    const dispose = () => {
      signal?.removeEventListener('abort', leave);
      window.clearTimeout(watch);
      tag.remove();
      tag.onload = tag.onerror = null;
      delete tag.bytes;
    };
    const leave = () => {
      dispose();
      reject(new DOMException('Song changed', 'AbortError'));
    };
    const missing = () => {
      dispose();
      reject(new Error('Keep the Records folder beside Play.html or pair a recording here.'));
    };
    signal?.addEventListener('abort', leave, { once: true });
    const watch = window.setTimeout(missing, 35000);
    tag.onload = () => {
      try {
        if (!tag.bytes) return missing();
        resolve(readBytes(tag.bytes));
      } catch (e) {
        reject(e);
      } finally {
        dispose();
      }
    };
    tag.onerror = missing;
    tag.src = './Records/' + String(entry.number).padStart(3, '0') + '.js';
    document.head.append(tag);
  });
  if (globalThis.crypto?.subtle) {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const hex = Array.from(digest, (n) => n.toString(16).padStart(2, '0')).join('');
    if (hex !== entry.checksum) throw new Error('This record has changed. Replace it or link the original file.');
  }
  return bytes;
}
