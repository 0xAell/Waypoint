import { printJpeg } from '../core/print';
import { wholeRound } from '../news/round';
import { crest, icon } from '../ui/glyphs';
import { designs, portraits, fits, pull, fold, type Postcard } from './cardstock';
import { exposures, firstLoose, type Roll } from './film';
import { saveCard, saveMark } from './proofs';
import { primary, request, secondary, two } from './buttons';
import type { Chapter } from '../inside/waterfront';
import type { Passage } from './route';
import type { Effect } from '../core/audio';
import './postshop.css';

const keys = ['picture', 'stamp', 'message'] as const;
const kinds = ['Picture', 'Postage', 'Message'];
type Pick = { label: string; plate: Chapter; stock?: number };
type Choice = (typeof keys)[number];

function selector(id: Choice, i: number) {
  const press = (forward: boolean) =>
    `<button type="button" class="die-key" data-do="layout:${id}-${forward ? 'next' : 'prev'}" aria-label="${forward ? 'Next' : 'Previous'} ${id}">${icon(forward ? 'right' : 'left')}</button>`;
  const label = `<small>${kinds[i]}</small><strong aria-live="polite"></strong>`;
  const line =
    id === 'message'
      ? `<button type="button" class="your-pen" data-do="layout:write" title="Write your own message" aria-label="Write your own message">${label}<svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 16l4-1 10-10-3-3L3 12 2 16zm9-12 3 3M3 12l3 3"/></svg></button>`
      : `<div>${label}</div>`;
  return `<div class="type-pair" data-for="${id}">
    ${press(false)}${line}${press(true)}
  </div>`;
}
export function stationery(exit: string) {
  return `<div class="printer-work">
    <section class="stationer" aria-labelledby="card-title">
      <header>
        ${request('layout:exit', icon('left') + exit, 'text-link')}
        <span class="mini">${crest} SMALL BOAT POST</span>
      </header>
      <div class="paper-light">
        <button type="button" data-do="layout:flip" class="paper-proof" aria-label="Turn the card over">
          <span class="blank-frame"></span>
        </button>
        <div class="paper-fold"><span class="kept-face">Picture side</span>${secondary('layout:flip', icon('restart') + ' Turn over')}</div>
      </div>
      <div class="postcase">
        <h2 id="card-title">Make a postcard</h2>
        ${keys.map(selector).join('')}
        <p class="post-tip" aria-live="polite"></p>
        <div class="stock-exports">
          ${secondary('layout:save', 'Save side')}
          ${primary('layout:fold', saveMark + 'Folded print')}
        </div>
        <p class="sheet-size">JPEG · Print at 6 × 8 inches. Fold at the marks with the picture facing out.</p>
      </div>
      <dialog class="in-ink" aria-labelledby="pen-title">
        <label id="pen-title" for="pen-text">A note from the night bus</label>
        <textarea id="pen-text" rows="5" maxlength="140" autocomplete="off" autocapitalize="sentences" placeholder="Dear friend, …" aria-describedby="ink-room" autofocus></textarea>
        <span id="ink-room" role="status"></span>
        <footer><button type="button" class="btn secondary" data-leave data-do="layout:cancel">Cancel</button>
        <button type="button" class="btn primary" data-keep data-do="layout:apply">Use note</button></footer>
        <p>Your note stays on this device. Save the card before you leave the desk.</p>
      </dialog>
    </section>
  </div>`;
}

export class Stationer {
  private preview;
  private sheets: HTMLCanvasElement[] = [];
  private card?: Postcard;
  private side = 0;
  private index = { picture: 0, stamp: 0, message: 0 };
  private types: Pick[] = [
    { label: 'Moonrise', plate: 'night' },
    { label: 'High tide', plate: 'pier' },
    { label: 'Morning', plate: 'land' },
  ];
  private crew = [0];
  private token = 0;
  private stamps = document.querySelector<HTMLImageElement>('[data-stamps]');
  private photos = new Map<number, HTMLImageElement>();
  private ready = false;
  private print: string;
  private editor;
  private letter;
  private draft = '';

  constructor(
    private host: HTMLElement,
    private roll: Roll,
    pass: Passage,
    private fx: (e: Effect) => void,
    readonly close: () => void,
  ) {
    this.preview = host.querySelector<HTMLButtonElement>('.paper-proof')!;
    this.editor = host.querySelector<HTMLDialogElement>('.in-ink')!;
    this.letter = this.editor.querySelector('textarea')!;
    this.letter.oninput = () => this.sizeNote();
    this.print = 'Find five letters along the canal to collect the boat stamps.';
    for (let i = 0; i < 5; i++) if (pass.letters & (1 << i)) this.crew.push(i + 1);
    for (let i = 0; i < exposures; i++) {
      if (roll.at(i)) {
        const label =
          i >= firstLoose
            ? 'Loose print ' + two(i - firstLoose + 1)
            : ['School boat', 'Parcels', 'Clock tower', 'Pip'][i];
        this.types.push({ label, plate: 'night', stock: i });
      }
    }
    if (pass.ends.has('bridge')) this.types.push({ label: 'Home waters', plate: 'bridge' });
    if (this.crew.length > 1) {
      this.index.stamp = this.crew.length - 1;
      this.print = this.crew.length - 1 + ' of 5 boat stamps · Read both sides of a letter to meet its carrier.';
    }
    if (this.crew.length === 6) this.print = 'You’ve met all five skippers. Everyone has a stamp, even Pip.';
    if (pass.subscribers === wholeRound) {
      this.index.stamp = this.crew.push(6) - 1;
      this.print = 'Penny kept this stamp for the courier who delivered all six papers.';
    }
    if (this.crew.length === 1)
      this.host.querySelectorAll<HTMLButtonElement>('[data-for="stamp"] button').forEach((b) => (b.disabled = true));
    if (this.types.length === 3) this.print += ' Dave’s photos fit here too.';
    this.note(this.print);
    void this.rebuild();
  }
  private sizeNote() {
    const text = this.letter.value.trim(),
      ok = fits(text);
    const btn = this.editor.querySelector<HTMLButtonElement>('[data-keep]')!;
    btn.disabled = !ok;
    btn.textContent = text ? 'Use note' : 'Leave blank';
    this.editor.querySelector('#ink-room')!.textContent = ok
      ? 140 - this.letter.value.length + ' characters left'
      : 'Too many lines. Try fewer breaks.';
    return ok;
  }
  private note(text: string) {
    const el = this.host.querySelector('.post-tip');
    if (el) el.textContent = text;
  }
  dispose() {
    if (this.editor.open) this.editor.close();
    this.token++;
    this.sheets.length = 0;
    this.photos.clear();
  }
  private lock(ok: boolean) {
    this.ready = ok;
    for (const button of this.host.querySelectorAll<HTMLButtonElement>('.stock-exports button')) button.disabled = !ok;
  }
  private async rebuild() {
    const t = ++this.token;
    const { picture, stamp, message } = this.index;
    const pick = this.types[picture];
    const name = portraits[this.crew[stamp]];
    const nameplate = [pick.label, name, message === designs.length ? 'Your note' : designs[message][0]];
    keys.forEach((key, n) => (this.host.querySelector('[data-for="' + key + '"] strong')!.textContent = nameplate[n]));
    this.lock(false);
    this.sheets = [];
    this.preview.setAttribute('aria-busy', 'true');
    try {
      const stamps = this.stamps;
      if (!stamps) throw Error('No stamps');
      stamps.loading = 'eager';
      const order: Postcard = {
        stamp: this.crew[stamp],
        label: pick.label,
        plate: pick.plate,
        stamps,
        note: Math.min(message, designs.length - 1),
        draft: message === designs.length ? this.draft : undefined,
      };
      const waits: Promise<unknown>[] = [];
      if (pick.stock !== undefined) {
        let shot = this.photos.get(pick.stock);
        if (!shot) {
          const raw = this.roll.at(pick.stock);
          if (!raw) throw Error('Photo not found');
          shot = new Image();
          shot.src = raw.data;
          this.photos.set(pick.stock, shot);
        }
        order.face = shot;
        if (!shot.complete || !shot.naturalWidth) waits.push(shot.decode());
      }
      if (!stamps.complete || !stamps.naturalWidth) waits.push(stamps.decode());
      if (!this.card)
        waits.push(
          document.fonts.load('800 120px "Barlow Condensed"'),
          document.fonts.load('600 18px "Overpass Mono"'),
          document.fonts.load('800 48px Fraunces'),
        );
      if (waits.length) {
        this.preview.replaceChildren();
        await Promise.all(waits);
      }
      if (this.token !== t) return;
      const src = order.face;
      if (
        src &&
        (!src.naturalWidth ||
          src.naturalWidth > 960 ||
          src.naturalHeight > 600 ||
          src.naturalWidth * 5 !== src.naturalHeight * 8)
      )
        throw Error('Invalid picture');
      this.card = order;
      this.note(this.print);
      this.show();
      this.lock(true);
    } catch {
      if (this.token !== t) return;
      this.preview.replaceChildren();
      this.note('Couldn’t print this picture. Try a different one.');
      this.lock(false);
    } finally {
      if (this.token === t) this.preview.removeAttribute('aria-busy');
    }
  }
  private page(side: number) {
    return (this.sheets[side] ??= pull(this.card!, side === 1));
  }
  private show() {
    if (!this.card) return;
    const paper = this.page(this.side);
    this.preview.replaceChildren(paper);
    const address = this.side === 1;
    const title = address ? 'Message side' : 'Picture side';
    const desc = address
      ? this.card.draft || designs[this.card.note][1] || 'Blank for a handwritten note.'
      : this.card.label;
    paper.setAttribute('aria-label', desc);
    this.preview.setAttribute('aria-label', title + '. ' + desc + ' Turn over.');
    this.host.querySelector('.kept-face')!.textContent = title;
  }
  select(value: string) {
    if (value === 'exit') {
      this.close();
      return;
    }
    if (value === 'write') {
      this.letter.value = this.draft;
      this.sizeNote();
      this.editor.showModal();
      this.fx('paper');
      return;
    }
    if (value === 'cancel') {
      this.editor.close();
      return;
    }
    if (value === 'apply') {
      if (!this.editor.open || !this.sizeNote()) return;
      this.draft = this.letter.value.trim();
      this.index.message = this.draft ? designs.length : designs.length - 1;
      this.side = 1;
      this.editor.close();
      this.fx('paper');
      void this.rebuild();
      return;
    }
    if (value === 'save' || value === 'fold') {
      if (!this.ready || !this.card) return;
      try {
        const paper = value === 'fold' ? fold(this.page(0), this.page(1)) : this.page(this.side);
        const uri = printJpeg(paper);
        const kind = value === 'fold' ? 'Fold at centre' : this.side ? 'Message' : 'Picture';
        saveCard(uri, 'Alderwick - ' + this.card.label + ' - ' + kind);
        this.fx('press');
      } catch {
        this.note('The printer is out of room. Try saving one side.');
      }
      return;
    }
    if (value === 'flip') {
      this.fx('paper');
      this.side = 1 - this.side;
      if (this.ready) this.show();
      return;
    }
    const [id, dir] = value.split('-');
    const key = keys.find((choice) => choice === id);
    if (!key) return;
    const total =
      key === 'picture'
        ? this.types.length
        : key === 'stamp'
          ? this.crew.length
          : designs.length + (this.draft ? 1 : 0);
    this.index[key] = (this.index[key] + total + (dir === 'next' ? 1 : -1)) % total;
    if (key === 'message' || (key === 'stamp' && this.types[this.index.picture].stock !== undefined)) this.side = 1;
    else if (key === 'picture') this.side = 0;
    this.fx('paper');
    void this.rebuild();
  }
}
