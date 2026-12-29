/** Stable local library contract. Times are seconds from the first audible file frame,
 * never the simulation clock or an estimated beat grid. */
export interface Caption {
  start: number;
  end: number;
  text: string;
  words?: { start: number; end: number; text: string }[];
  /** Translation anchors from the film edit, relative to this cue. Time and
   * whitespace token ranges are half-open. May overlap or run out of order
   * in the sentence. These are not sung English word times. */
  focus?: [fromMs: number, untilMs: number, first: number, after: number][];
}

export interface CaptionFile {
  id: string;
  number: number;
  source: string;
  timing: 'timed' | 'approximate' | 'untimed' | 'missing' | 'instrumental' | 'letters';
  cues: Caption[];
  lines?: string[];
  notes?: string[];
  duration?: number;
  partial?: boolean;
  translated?: boolean;
}

/** A short station card for newly earned constellations. */
export interface Farewell {
  kind: 'first' | 'set' | 'album';
  set: number;
  stamps: number[];
}
export interface IntervalBoard {
  number: number;
  title: string;
  wait: number;
  scenery: boolean;
  paused: boolean;
}

export interface AlbumTrack {
  id: string;
  number: number;
  title: string;
  artist: string;
  titleEn: string;
}

/** A live, seekable performance. No mutation by visual clients.
 * Null frame means the service is in town. Preview = no recording. */
export interface AlbumFrame extends AlbumTrack {
  /** Absolute elapsed and full length of this performance, both in seconds. */
  time: number;
  duration: number;
  /** time / duration clamped to [0,1]. */
  progress: number;
  /** Scenery entrance and exit envelope [0,1], including city transition. */
  blend: number;
  /** Measured smooth dynamics [0,1]; zero for silent journeys. */
  energy: number;
  paused: boolean;
  preview: boolean;
  /** Always the current line, including after seeking. */
  cue: Caption | null;
  next: Caption | null;
  timing: CaptionFile['timing'];
  /** CSS color shared by the place, departure board and lamps. */
  accent: string;
  /** English place name as shown on the ticket. */
  destination: string;
}
