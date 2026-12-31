import { printAt } from '../../waypoint/plates';
import cover from '../cover.webp?url';
import { labelFor } from './codes';
import { byNumber } from '../../waypoint/radio';

/** A separate strip of photographs, never a playback preview. Keep the last
 * complete print under the glass until a new title and image can move as one. */
export class PictureWindow {
  private readonly size: ResizeObserver;
  private active = false;
  private pending = 0;
  private inserted = 0;
  private first = 0;
  private looking = 0;
  private timer?: number;
  private loading?: HTMLImageElement;

  constructor(private panel: HTMLElement, list: HTMLElement) {
    this.size = new ResizeObserver(() => this.draw());
    const track = (target: EventTarget | null) =>
      target instanceof Element ? Number(target.closest<HTMLElement>('[data-track]')?.dataset.track) || 0 : 0;
    list.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch') return;
      this.looking = track(e.target);
      this.draw(93);
    });
    list.addEventListener('pointerleave', () => {
      this.looking = track(document.activeElement);
      this.draw(88);
    });
    list.addEventListener('focusin', (e) => {
      this.looking = track(e.target);
      this.draw();
    });
    list.addEventListener('focusout', (e) => {
      this.looking = track(e.relatedTarget);
      this.draw(60);
    });
  }
  show() {
    this.active = true;
    this.size.observe(this.panel);
    this.draw();
  }
  hide() {
    this.size.disconnect();
    this.active = false;
    this.looking = 0;
    this.stop();
  }
  /** A filter or another leaf replaces the strip under the pointer. */
  leaf(n: number) {
    this.first = n;
    this.looking = 0;
    this.draw();
  }
  private stop() {
    window.clearTimeout(this.timer);
    this.pending = 0;
    if (this.loading) {
      this.loading.onload = this.loading.onerror = null;
      this.loading = undefined;
    }
  }
  private draw(delay = 0) {
    if (!this.active) return;
    const n = this.looking || this.first;
    if (!this.panel.offsetWidth) { this.stop(); return; }
    if (n === this.pending) return;
    this.stop();
    if (!n || this.inserted === n) return;
    this.pending = n;
    this.timer = window.setTimeout(() => {
      const img = new Image();
      this.loading = img;
      img.alt = '';
      img.decoding = 'async';
      img.onload = () => {
        if (this.loading !== img || !this.active) return;
        this.stop();
        this.inserted = n;
        this.panel.querySelector('div')!.replaceChildren(img);
        this.panel.querySelector('span')!.textContent = labelFor(n);
        this.panel.querySelector('b')!.textContent = byNumber.get(n)?.place ?? '';
      };
      img.onerror = () => {
        img.onerror = null;
        img.src = cover;
      };
      img.src = printAt(n);
    }, delay);
  }
}
