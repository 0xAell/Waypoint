import { printJpeg } from '../core/print';
import { writeProgress } from '../core/shelf';
import type { Sight } from '../inside/finder';
import { develop, type Darkroom } from '../core/negative';

export const whaleNames = ['Marigold', 'Velvet', 'Minnow'];
import { albumSlot as key, readStorySlot } from './storage';
const film = /^data:image\/jpeg;base64,[a-zA-Z0-9+\/=]+$/;
const usable = (value: unknown): value is string =>
  typeof value === 'string' && value.length < 288_000 && film.test(value);
const blank = () => ['', '', ''];
/** Only pixels from this game, on this device. No browser camera API.
 * Leave the last complete set intact if the player abandons a retake. */
export class Album {
  private negatives = blank();
  prints = blank();
  private queue = new Set<number>();
  safe = true;
  constructor(record?: unknown) {
    try {
      const data = record === undefined ? JSON.parse(readStorySlot(key) ?? 'null') : record;
      if (Array.isArray(data) && data.length === 3 && data.every(usable)) this.prints = data;
    } catch {
      this.safe = false;
    }
  }
  start() {
    this.negatives = blank();
    this.queue.clear();
  }
  contact(index: number) {
    return this.negatives[index];
  }
  ask(index: number) {
    this.queue.add(index);
  }
  expose(canvas: HTMLCanvasElement, project: (id: number) => Sight, studio?: Darkroom) {
    if (!this.queue.size) return;
    for (const id of this.queue) {
      const frame = project(id);
      const print = document.createElement('canvas');
      print.width = studio ? 960 : 640;
      print.height = print.width * 0.625;
      try {
        const ctx = print.getContext('2d');
        if (!ctx) continue;
        let shot = false;
        if (studio) {
          try {
            shot = develop(studio, frame, ctx);
          } catch {
            /* Use the native crop on low-memory GPUs. */
          }
        }
        if (!shot) {
          const sx = canvas.width / innerWidth,
            sy = canvas.height / innerHeight;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(
            canvas,
            sx * (frame.x - 0.5 * frame.width),
            sy * (frame.y - 0.5 * frame.height),
            sx * frame.width,
            sy * frame.height,
            0,
            0,
            print.width,
            print.height,
          );
        }
        // Keep a whole set well inside the existing local save budget.
        for (const q of [0.92, 0.82, 0.69, 0.54]) {
          const jpeg = printJpeg(print, q);
          if (usable(jpeg)) {
            this.negatives[id] = jpeg;
            break;
          }
        }
      } catch {
        /* Picture-taking never blocks quest progress. */
      }
    }
    this.queue.clear();
  }
  develop() {
    if (!this.negatives.every(usable)) return;
    this.prints = this.negatives.slice();
    try {
      writeProgress(key, JSON.stringify(this.prints));
      this.safe = true;
    } catch {
      this.safe = false;
    }
  }
  clear() {
    this.start();
    this.prints = blank();
    try {
      writeProgress(key, 'null');
      this.safe = true;
    } catch {
      this.safe = false;
    }
  }
}
