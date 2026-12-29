import { takeHome } from '../core/takeHome';
import { crest, icon } from '../ui/glyphs';
import { closeX, primary, request } from './logbook';
import type { Effect } from '../core/audio';
import type { Passage } from './route';
import { backs, PrintRecord } from './pieces';

export const saveMark =
  '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>';
const schoolAlt =
  'Nina and her father walking hand in hand towards the red number thirteen, sharing an impossibly long green scarf. Pip watches from the quay.';
export const scenes = [
  'the stop and number thirteen',
  'Dad’s tall hat',
  'the clock tower',
  'a pair of headlamps',
  'the shared scarf',
  'the harbour wall',
  'a paper boat',
  'two pairs of boots',
  'Pip on a bollard',
];

export function saveCard(data: string, filename: string) {
  takeHome('Waypoint - ' + filename + '.jpg', data);
}

// Exactly the same crop is used on a loose ticket and on Nina's table.
export function impressionOn(c: HTMLCanvasElement, image: HTMLImageElement, piece: number) {
  const w = image.naturalWidth / 3,
    h = image.naturalHeight / 3;
  c.getContext('2d')!.drawImage(image, (piece % 3) * w, Math.floor(piece / 3) * h, w, h, 0, 0, c.width, c.height);
}

export function school() {
  const plate = document.querySelector<HTMLImageElement>('[data-school]');
  if (plate) plate.loading = 'eager';
  return plate;
}

const numeral = (n: number) => String(n + 1).padStart(2, '0');

export function tileTable(state: PrintRecord) {
  return `<article class="typeset" aria-labelledby="puzzle-title">
    <div class="press-desk">
      <header><div class="bench-mark">${crest}<span>NINA TOCK &nbsp;·&nbsp; ALDERWICK</span></div>
        <h2 id="puzzle-title">The school run</h2>
        <div role="status" class="proof-readout"></div>
        ${closeX('Put the tickets away', 'walk')}
      </header>
      <div class="chase" role="group" aria-label="Nine ticket backs. Select two to trade places. Use arrow keys to move around.">
      ${state.order
        .map(
          (piece, i) => `<button type="button" data-position="${i}" aria-pressed="false" class="press-slip" disabled>
        <canvas width="512" height="342" aria-hidden="true"></canvas>
        <small>${numeral(backs.indexOf(piece as (typeof backs)[number]))}</small>
        <em aria-hidden="true">${icon('check')}</em>
      </button>`,
        )
        .join('')}
      </div>
      <footer>
        <span class="proof-hint" aria-live="polite">Choose two tickets to swap them.</span>
        <div class="press-actions">
          ${request('proof-undo', 'Undo', 'text-link', true)}
          ${request('proof-hint', 'Hint', 'btn secondary')}
          ${primary('print-now', 'Print ' + icon('right'), true)}
        </div>
      </footer>
    </div>
  </article>`;
}

type Drag = { from: number; target: number; pointer: number; active: boolean; x: number; y: number };
type Change = [number, number];
export class MakePrint {
  private image?: HTMLImageElement;
  private selected = -1;
  private hint?: readonly [number, number];
  private history: Change[] = [];
  private drag?: Drag;
  private cells: HTMLButtonElement[];
  private grid: HTMLElement;
  private status: HTMLElement;
  private feedback: HTMLElement;
  private ignoreClick = false;
  private readonly state: PrintRecord;
  private print: HTMLButtonElement;
  private undo: HTMLButtonElement;
  private help: HTMLButtonElement;
  private active = 0;

  constructor(
    host: HTMLElement,
    private p: Passage,
    private fx: (cue: Effect) => void,
    private reduced: boolean,
    private finish: () => void,
    replay = false,
  ) {
    const state = (this.state = replay ? new PrintRecord({ visited: true, turned: true }, true) : p.press);
    host.innerHTML = tileTable(state);
    this.grid = host.querySelector<HTMLElement>('.chase')!;
    this.status = host.querySelector<HTMLElement>('.proof-readout')!;
    this.feedback = host.querySelector<HTMLElement>('.proof-hint')!;
    this.print = host.querySelector<HTMLButtonElement>('[data-do="print-now"]')!;
    this.undo = host.querySelector<HTMLButtonElement>('[data-do="proof-undo"]')!;
    this.help = host.querySelector<HTMLButtonElement>('[data-do="proof-hint"]')!;
    this.cells = Array.from(this.grid.querySelectorAll<HTMLButtonElement>('.press-slip'));
    const image = school();
    const fault = () => {
      if (!this.grid.isConnected) return;
      this.feedback.textContent = 'The picture didn’t open. Check the game files and try again.';
      this.help.disabled = true;
    };
    this.help.disabled = true;
    if (!image) {
      fault();
      return;
    }
    const show = () => {
      if (!this.grid.isConnected || this.image) return;
      this.image = image;
      this.bind();
      this.draw();
    };
    if (image.complete && image.naturalWidth) show();
    else image.decode().then(show).catch(fault);
  }
  private bind() {
    this.cells.forEach((cell, i) => {
      cell.disabled = false;
      cell.addEventListener('focus', () => (this.active = i));
      cell.addEventListener('click', (e) => {
        if (this.ignoreClick && e.detail) return;
        this.choose(i);
      });
      cell.onpointerdown = (e) => {
        if (e.button !== 0 || this.drag || this.state.ready) return;
        this.ignoreClick = false;
        cell.setPointerCapture(e.pointerId);
        this.drag = { from: i, target: i, pointer: e.pointerId, active: false, x: e.clientX, y: e.clientY };
      };
      cell.onpointermove = (e) => {
        const d = this.drag;
        if (!d || d.pointer !== e.pointerId) return;
        const dx = e.clientX - d.x,
          dy = e.clientY - d.y;
        if (!d.active && Math.hypot(dx, dy) < 6) return;
        d.active = true;
        cell.classList.add('lift');
        cell.style.transform = `translate(${dx}px,${dy}px) rotate(-1.5deg)`;
        const next = this.cells.findIndex((el) => {
          const r = el.getBoundingClientRect();
          return (
            el !== cell && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
          );
        });
        if (d.target !== next) {
          this.cells[d.target]?.classList.remove('over');
          this.cells[next]?.classList.add('over');
          d.target = next;
        }
      };
      cell.onpointerup = (e) => {
        const d = this.drag;
        if (!d || d.pointer !== e.pointerId) return;
        this.stopDrag();
        if (!d.active) return;
        this.ignoreClick = true;
        if (d.target >= 0 && d.target !== i) this.exchange(i, d.target);
      };
      cell.onpointercancel = cell.onlostpointercapture = (e: PointerEvent) => {
        if (this.drag?.pointer === e.pointerId) this.stopDrag();
      };
    });
  }
  stopDrag() {
    this.drag = undefined;
    for (const c of this.cells) {
      c.classList.remove('over', 'lift');
      c.style.transform = '';
    }
  }
  private choose(i: number) {
    if (!this.image || this.state.ready || !this.cells[i]) return;
    this.active = i;
    if (this.selected >= 0 && this.selected !== i) this.exchange(this.selected, i);
    else {
      this.selected = this.selected === i ? -1 : i;
      this.fx('paper');
      this.draw();
    }
  }
  private exchange(a: number, b: number, undo = false) {
    if (!this.state.swap(a, b)) return;
    this.selected = -1;
    this.hint = undefined;
    this.active = b;
    if (this.state === this.p.press) this.p.save();
    if (!undo) this.history.push([a, b]);
    this.fx(this.state.ready ? 'stamp' : this.state.order[b] === b || this.state.order[a] === a ? 'switch' : 'paper');
    this.draw(true);
    if (!this.reduced)
      for (const [from, to] of [
        [a, b],
        [b, a],
      ]) {
        const cell = this.cells[to],
          prev = this.cells[from];
        const x = prev.offsetLeft - cell.offsetLeft,
          y = prev.offsetTop - cell.offsetTop;
        cell.animate(
          [
            { transform: `translate(${x}px,${y}px) scale(.965)`, zIndex: 4 },
            { transform: 'none', zIndex: 2 },
          ],
          { duration: 234, easing: 'cubic-bezier(.25,.8,.19,1)' },
        );
      }
    if (this.state.ready) this.print.focus({ preventScroll: true });
    else if (this.grid.contains(document.activeElement)) this.cells[b].focus({ preventScroll: true });
  }
  private draw(redraw = false) {
    const { state, hint, image } = this;
    if (!image) return;
    const done = state.ready;
    this.grid.classList.toggle('pulled', done);
    this.grid.parentElement!.classList.toggle('aligned', done);
    for (const [i, piece] of state.order.entries()) {
      const cell = this.cells[i],
        serial = numeral(backs.indexOf(piece as (typeof backs)[number]));
      const c = cell.querySelector('canvas')!;
      if (redraw || !cell.dataset.piece) impressionOn(c, image, piece);
      cell.dataset.piece = String(piece);
      cell.querySelector('small')!.textContent = serial;
      cell.setAttribute('aria-pressed', String(i === this.selected));
      cell.setAttribute(
        'aria-label',
        `Row ${1 + Math.floor(i / 3)}, column ${1 + (i % 3)}. Ticket ${serial}, ${scenes[piece]}.${i === piece ? ' In place.' : ''}${hint?.includes(i) ? ' Suggested pair.' : ''}`,
      );
      cell.classList.toggle('lined', i === piece);
      cell.classList.toggle('match', !!hint?.includes(i));
      cell.disabled = done;
    }
    this.status.textContent = done ? 'Ready to print' : state.placed + ' / 9 in place';
    this.status.setAttribute('aria-label', done ? 'All nine tickets in place' : this.status.textContent);
    this.print.disabled = !done;
    this.help.disabled = done;
    this.undo.disabled = done || !this.history.length;
    this.feedback.textContent = done
      ? 'The picture is whole.'
      : hint
        ? 'Swap the two marked tickets.'
        : this.selected >= 0
          ? 'Choose a second ticket.'
          : 'Swap two tickets. Follow the scarf.';
  }
  action(code: string) {
    if (!this.image) return;
    this.stopDrag();
    if (code === 'proof-undo' && !this.state.ready) {
      const change = this.history.pop();
      if (change) this.exchange(...change, true);
    }
    if (code === 'proof-hint' && !this.state.ready) {
      const pair = this.state.suggest(this.selected);
      if (!pair) return;
      this.hint = pair;
      this.selected = -1;
      this.fx('paper');
      this.draw();
      this.cells[pair[0]].focus({ preventScroll: true });
    }
    if (code === 'print-now' && this.state.ready) this.finish();
  }
  key(code: string) {
    if (this.drag) return;
    if (code === 'KeyH') this.action('proof-hint');
    else if (code === 'KeyZ') this.action('proof-undo');
    else if (/^Digit[1-9]$/.test(code)) this.choose(+code.slice(5) - 1);
    else if (['Enter', 'Space', 'KeyE'].includes(code)) {
      if (this.state.ready) this.action('print-now');
      else this.choose(this.active);
    } else if (code.startsWith('Arrow')) {
      const dz = code === 'ArrowUp' ? -3 : code === 'ArrowDown' ? 3 : 0;
      this.active = dz
        ? (9 + this.active + dz) % 9
        : 3 * Math.floor(this.active / 3) + ((3 + (this.active % 3) + (code === 'ArrowRight' ? 1 : -1)) % 3);
      this.cells[this.active].focus({ preventScroll: true });
    }
  }
}

export function impression() {
  return `<section class="mounted" aria-labelledby="proof-name">
    <div class="rag-paper">
      <img alt="${schoolAlt}"/>
      <div><span>Pulled by Pip &nbsp; · &nbsp; 01 / 13</span><b id="proof-name">The school run</b><em>Nina Tock</em></div>
    </div>
    <footer>${request('again-proof', 'Play again', 'text-link')}${request('save-proof', saveMark + ' Save print', 'btn secondary')}${primary('walk', 'Back to town')}</footer>
  </section>`;
}
