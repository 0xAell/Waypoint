import { canvasTexture } from '../../core/builder';
import { clamp01 } from '../../core/math';
import { paintWaypoint, waypoint } from '../../bus/waypoint';
import type { Duty } from '../../manhattan/duty';
import { clock } from '../../manhattan/sheet';
import type { AlbumFrame, IntervalBoard, Farewell } from '../types';
import { readLight, still } from '../reading';
import { shade } from './light';
import { ground, print } from './livery';
import { skyline } from './interval';
import { runningOrder, sides } from '../sequence';
import { dies } from '../tickets/dies';
import { captionFont, typeset, wrap, type Layout } from './lines';

type Ink = CanvasRenderingContext2D;

const { paper: linen, brass: amber, mint: quiet } = print;
const stamp = (seconds: number) =>
  Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
const type = (size: number) => `600 ${size}px "Barlow Condensed", sans-serif`;

function label(
  g: Ink,
  text: string,
  x: number,
  y: number,
  size: number,
  colour: string,
  limit: number,
  align: CanvasTextAlign = 'center',
  mono = false,
) {
  g.textAlign = align;
  g.fillStyle = colour;
  g.font = mono ? `600 ${size}px "Overpass Mono", monospace` : type(size);
  g.fillText(text, x, y, limit);
}

// Only signboard metadata may be abbreviated. Captions always run in full.
function credit(g: Ink, text: string, limit: number) {
  if (g.measureText(text).width <= limit) return text;
  const glyphs = [...text];
  let lo = 0,
    hi = glyphs.length;
  while (hi > lo) {
    const mid = Math.ceil((lo + hi) / 2);
    if (g.measureText(glyphs.slice(0, mid).join('') + '…').width > limit) hi = mid - 1;
    else lo = mid;
  }
  return glyphs.slice(0, lo).join('').trimEnd() + '…';
}

function headline(g: Ink, title: string, artist: string) {
  g.font = type(56);
  const size = Math.min(56, Math.floor((56 * 810) / g.measureText(title).width));
  if (size < 42) {
    for (const line of [44, 41, 38, 35]) {
      g.font = type(line);
      const rows = wrap(g, title, 810);
      if (rows.length > 2 && line > 35) continue;
      label(g, rows[0], 199, 35, line, print.ink, 810, 'left');
      label(g, credit(g, rows.slice(1).join(' '), 810), 199, 78, line, print.ink, 810, 'left');
      return;
    }
  }
  label(g, title, 199, 57, size, print.ink, 810, 'left');
  const start = g.measureText(title).width + 237;
  if (artist && start < 827) {
    g.fillStyle = '#916b49';
    g.fillRect(start - 17, 37, 2, 38);
    g.font = type(45);
    label(g, credit(g, artist, 1008 - start), start + 4, 59, 45, print.sepia, 1008 - start, 'left');
  }
}

// A single pair of terminals and a moving interchange echo the enamel
// W. The rule has its own strip above even the longest four-line cue.
function rule(g: Ink, progress?: number) {
  g.fillStyle = '#647973';
  g.fillRect(56, 118, 1328, 4);
  if (progress !== undefined) {
    g.fillStyle = waypoint.gold;
    g.fillRect(56, 118, Math.round(1328 * clamp01(progress)), 4);
  }
  for (const x of [56, 1384]) {
    g.fillStyle = linen;
    g.beginPath();
    g.arc(x, 120, 5, 0, Math.PI * 2);
    g.fill();
  }
  if (progress !== undefined) {
    const x = 56 + Math.round(1328 * clamp01(progress));
    g.beginPath();
    g.moveTo(x, 109);
    g.lineTo(x + 9, 120);
    g.lineTo(x, 131);
    g.lineTo(x - 9, 120);
    g.closePath();
    g.fillStyle = waypoint.ember;
    g.fill();
    g.strokeStyle = linen;
    g.lineWidth = 2;
    g.stroke();
  }
}

function header(g: Ink, number: string, title: string, artist: string, time: string, progress?: number) {
  label(g, number, 113, 60, 48, linen, 98, 'center', true);
  headline(g, title, artist);
  label(g, time, 1384, 61, 43, print.ink, 336, 'right', true);
  rule(g, progress);
}

// A steady maker's line below the reading area. The much smaller driver's
// display has the physical mark on its case and keeps the entire glass.
function footer(g: Ink, status = '', detail = '') {
  paintWaypoint(g, 53, 526, 77);
  g.font = '600 38px Fraunces, Georgia, serif';
  g.textAlign = 'left';
  g.fillStyle = linen;
  g.fillText('Waypoint', 149, 551, 179);
  if (status && detail) {
    g.fillStyle = '#907349';
    g.fillRect(349, 535, 2, 34);
    label(g, status, 377, 551, 42, amber, 318, 'left');
  }
  if (detail) {
    g.font = type(44);
    const limit = status ? 654 : 940;
    label(g, credit(g, detail, limit), 1382, 550, 44, quiet, limit, 'right');
  } else if (status) label(g, status, 1382, 550, 42, amber, 940, 'right');
}

function state({ timing, preview, paused, duration, time, next }: AlbumFrame, sentence: string) {
  if (timing === 'letters') {
    if (duration > 0 && time >= duration) return 'END OF READING';
    return paused ? 'READING · PAUSED' : 'READING';
  }
  if (duration > 0 && time >= duration) return preview ? 'END OF SILENT VIEW' : 'END OF RECORDING';
  if (preview) return paused ? 'SILENT · PAUSED' : 'SILENT VIEW';
  if (paused) return 'PAUSED';
  if (sentence) return timing === 'approximate' ? 'EN · APPROX.' : 'ENGLISH';
  if (timing === 'missing') return 'CAPTIONS UNAVAILABLE';
  if (timing === 'untimed') return 'NO TIMED CAPTIONS';
  if (timing === 'instrumental') return 'INSTRUMENTAL';
  if (time < 7) return 'OPENING';
  if (!next && duration - time < 8) return 'CLOSING';
  return 'INTERLUDE';
}

/** Give passengers a brief look at the new punches on the interval card.
 * The next stop moves into the headboard and the cab keeps its normal sign. */
function stamps(g: Ink, card: Farewell) {
  const full = card.kind === 'album',
    first = card.kind === 'first';
  const heading = full
    ? 'All ' + runningOrder.length + ' stops'
    : 'Set ' + String(card.set + 1).padStart(2, '0') + (first ? '   •   First ticket' : '   •   Complete');
  label(g, heading.toUpperCase(), 720, 187, 48, amber, 900);
  label(g, full ? 'Thank you for staying.' : sides[card.set].name, 720, 290, 113, linen, 1240);
  const points = card.stamps;
  const start = 720 - ((points.length - 1) * 134) / 2;
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.fillStyle = '#94b8a899';
  g.fillRect(start, 411, 1440 - start * 2, 2.5);
  points.forEach((n, i) => {
    g.save();
    g.translate(start + 134 * i, 411);
    g.beginPath();
    g.arc(0, 0, n ? 45 : 14, 0, Math.PI * 2);
    g.fillStyle = n ? amber : '#152f29';
    g.fill();
    g.lineWidth = n ? 3 : 4;
    g.strokeStyle = n ? '#ffe5b4' : quiet;
    g.stroke();
    if (n) {
      g.translate(-32, -32);
      g.strokeStyle = print.ink;
      g.lineWidth = 4;
      g.stroke(new Path2D(dies[n]));
    }
    g.restore();
  });
  g.restore();
}

export class Programme {
  readonly texture = canvasTexture(1440, 600, () => {});
  private readonly ink = (this.texture.image as HTMLCanvasElement).getContext('2d')!;
  private prior = '';
  private text = '';
  private layout?: Layout;

  constructor(private readonly compact = false) {}

  city(duty: Duty, upcoming?: IntervalBoard, card?: Farewell) {
    const { line, runningTo, status, index, stages } = duty;
    const stop = runningTo.stop;
    const service = status === 'approach' ? 'Next stop' : index === stages ? 'Last stop' : 'At stop';
    const next = !this.compact ? upcoming : undefined;
    const page = next ? [next.number, next.title, next.wait, next.paused].join('/') : '';
    const id =
      'city\t' +
      service +
      stop.sign +
      Math.floor(duty.clock / 60) +
      '\t' +
      page +
      (card ? '~' + card.kind + card.set : '');
    if (this.prior === id) return;
    this.prior = id;
    const g = this.ink;
    ground(g, this.compact);
    if (!this.compact) {
      header(g, line.code, card ? stop.name : line.name, card ? service : 'Manhattan', clock(duty.clock, false));
      skyline(g, '#b3d3bd', line.north);
      if (next) {
        const waiting = next.paused ? 'PAUSED' : next.wait > 0 ? 'NEXT IN ' + stamp(next.wait) : 'NEXT';
        footer(g, waiting, String(next.number).padStart(3, '0') + '   ' + next.title);
      } else {
        footer(g, card ? 'STAR CHART' : '', card?.kind === 'album' ? '— Mr. March' : stop.sign);
      }
    }
    if (card && !this.compact) {
      stamps(g, card);
      this.texture.needsUpdate = true;
      return;
    }
    label(g, service.toUpperCase(), 720, this.compact ? 145 : 211, this.compact ? 96 : 49, amber, 826);
    label(g, stop.name, 720, this.compact ? 340 : 315, this.compact ? 176 : 122, linen, 1240);
    this.texture.needsUpdate = true;
  }

  show(frame: AlbumFrame, follow = true) {
    const { time, duration, cue, titleEn, artist, preview, paused, accent, number, destination } = frame;
    const sentence =
      cue && time >= cue.start && time < Math.min(cue.end, duration || Infinity) ? cue.text.trim() : '';
    const reading = frame.timing === 'letters';
    const banner = paused || (preview && !reading);
    const title = reading ? destination || 'Line 13' : titleEn || frame.title;
    const byline = reading ? '' : artist;
    const status = state(frame, sentence);
    const g = this.ink;
    let page;
    if (sentence && cue) {
      if (this.text !== sentence || !this.layout) {
        this.layout = typeset(g, sentence, this.compact);
        this.text = sentence;
      }
      // Exceptionally long imported cues turn a page on the recording
      // clock. A seek to the same instant always restores the same page.
      const count = Math.ceil(this.layout.rows.length / 4);
      page = Math.min(count - 1, Math.floor((count * (time - cue.start)) / (cue.end - cue.start)));
    }
    const light = follow && sentence ? readLight(cue, time) : still;
    const id = [
      light.key,
      frame.id,
      this.compact ? '' : Math.floor(time),
      duration,
      sentence,
      status,
      frame.timing,
      banner,
      page,
      accent,
      title,
      byline,
      number,
      destination,
    ].join('\t');
    if (id === this.prior) return;
    this.prior = id;
    ground(g, this.compact);
    if (!this.compact) {
      // A public reading has no recording or artist credit. On the
      // opening and closing cards the destination already fills the glass.
      const card = reading && !sentence;
      header(
        g, String(number).padStart(3, '0'), card ? status : title, byline,
        stamp(time) + ' / ' + stamp(duration), frame.progress,
      );
      // Both the glass and the cassette deck below it select music.
      // Leave the writing area clear when a caption appears.
      const invitation = !reading && !preview && !paused && !sentence && time < 12 && !cue;
      footer(g, card ? '' : invitation ? 'OPENING' : status,
        invitation ? 'Tap to choose a song' : !reading && sentence ? destination : '');
    } else if (!sentence || banner) {
      label(g, status, 720, 58, 75, amber, 1300);
    }
    if (this.layout && page !== undefined) {
      const { size, leading } = this.layout;
      const lines = this.layout.rows.slice(page * 4, page * 4 + 4);
      const y = this.compact ? (banner ? 341 : 300) : 311;
      g.textAlign = 'center';
      g.font = captionFont(size);
      for (const [i, line] of lines.entries()) {
        // Keep the same two inks when motion is reduced or the reading
        // light is switched off. Only an active phrase turns gold.
        const voice = line.voice % 2 ? print.voice : linen;
        g.fillStyle = shade(g, this.layout, sentence, page * 4 + i, light, voice);
        g.fillText(line.text, 720, y + leading * (i - (lines.length - 1) / 2));
      }
    } else {
      if (!this.compact) skyline(g, accent, number);
      label(g, destination || title, 720, 302, this.compact ? 153 : 112, linen, 1250);
    }
    this.texture.needsUpdate = true;
  }

  dispose() {
    this.texture.dispose();
  }
}
