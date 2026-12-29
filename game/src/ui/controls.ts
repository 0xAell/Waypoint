import { bindings, face, games, groups, padSlots, position, type Adjustment } from '../core/bindings';
import { gamepad, PadReadout } from './controlChart';
import { crest, icon } from './glyphs';
import { visit } from './focus';

type Tab = 'keyboard' | 'gamepad' | 'feel';
const panels: { key: Tab; name: string }[] = [
  { key: 'keyboard', name: 'Keyboard' },
  { key: 'gamepad', name: 'Gamepad' },
  { key: 'feel', name: 'Camera & sticks' },
];

const guide = () => `<article class="bindings-intro">
   <div><strong>Make the controls yours</strong>
   <p>Select a key, then press a new one. If another action uses it, the two swap.</p></div>
   <figure class="keys-rose" aria-hidden="true">${Array.from('WASD', (name) => `<kbd>${bindings.name(name)}</kbd>`).join('')}</figure>
 </article>`;

const legend = (name: string) =>
  groups.flatMap(([, rows]) => rows.map(([id, label]) => [id, label])).find(([id]) => id === name)?.[1] ?? name;
const brief = (name: string) => (name === 'X' ? 'Free drive courses' : name === 'Space' ? 'Wingbeat' : legend(name));

function keyboard() {
  return (
    guide() +
    groups
      .map(
        ([name, options]) => `<section><h3>${name}</h3><div class="key-list">
    ${options
      .map(
        ([key, title, note]) => `<button type="button" data-bind="${key}">
        <span><strong>${title}</strong><small>${note}</small></span>
        <kbd>${bindings.name(key)}</kbd></button>`,
      )
      .join('')}
    </div></section>`,
      )
      .join('') +
    `<section><h3>Always available</h3>
      <p>Arrow keys move and steer. Esc goes back or pauses. Use Tab to move between controls and Enter to choose. The number row can select answers and puzzle pieces.</p>
    </section>`
  );
}

function pad(connected: boolean) {
  const actions = games
    .map(
      ([title, rows]) => `<section><h3>${title}</h3><div class="key-list pad-list">
    ${rows
      .map(
        ([
          n,
          label,
        ]) => `<button type="button" data-slot="${n}" aria-label="${title} · ${label} · ${position[bindings.button(n)]}">
       <strong>${label}</strong><kbd>${face[bindings.button(n)]}</kbd></button>`,
      )
      .join('')}
    </div></section>`,
    )
    .join('');
  return `<article class="bindings-intro pad-intro">
    ${gamepad}
    <div><strong data-pad-ready>${connected ? 'Gamepad connected' : 'Press a gamepad button'}</strong>
    <p>Test a standard controller here. Letters mark the button positions on the drawing. Select any action below to swap its play button everywhere.</p></div>
    </article>
    <section>
      <h3>Fixed controls</h3>
      <p>D-pad moves through menus. A selects, B goes back. LB and RB step through every control. Use the look stick to scroll. Menu pauses or resumes. View opens this card.</p>
      <p>Use the ${bindings.tuning.southpaw ? 'right' : 'left'} stick to move and the other to look. RT accelerates, LT brakes. Press LT again at a stop to reverse. When taking photos, zoom with the triggers and use the look stick for fine aim. D-pad left or right changes film, up or down adjusts exposure.</p>
      <p>While driving, press ↑ for assist, ↓ to recover, ← for slow motion or → to change the Free drive course. Hold the right stick button and tap the top face button for photos. For a puzzle, X gives a hint and Y resets. At the press Y undoes a swap. For keepsakes, rotate with the move stick, X flips and Y zooms.</p>
    </section>${actions}`;
}

function feel() {
  const step = (name: Adjustment, title: string, hint: string) => {
    const v = bindings.tuning[name];
    const low = name === 'sensitivity' ? 40 : 6,
      high = name === 'sensitivity' ? 200 : 38;
    const note = `<span><strong>${title}</strong><small>${hint}</small></span>`;
    if (typeof v === 'boolean')
      return `<button class="binding-property" type="button" data-tune="${name}" aria-pressed="${v}">${note}<b>${v ? 'On' : 'Off'}</b></button>`;
    const button = (d: number, symbol: string) =>
      `<button type="button" aria-label="${d < 0 ? 'Decrease' : 'Increase'} ${title.toLowerCase()}" data-tune="${name}" data-step="${d}" ${(d < 0 ? v <= low : v >= high) ? 'disabled' : ''}>${symbol}</button>`;
    return `<div class="binding-property">${note}
    <div class="key-step">${button(-1, '−')}<output>${v}%</output>${button(1, '+')}</div>
    </div>`;
  };
  return `<section><h3>Looking around</h3>
    ${step('sensitivity', 'Look speed', 'Drag, look keys and camera stick on foot or in the cab')}
    ${step('invert', 'Invert vertical look', 'Push up to look down on foot and on the road')}
    </section><section><h3>Gamepad</h3>
    ${step('southpaw', 'Swap sticks', 'Change which stick moves and which looks around')}
    ${step('deadzone', 'Dead zone', 'Raise it if you drift with both sticks centred')}
   </section><p>These preferences stay with this device, including when you load a story from a file.</p>`;
}

export class ControlCard {
  private dialog = document.createElement('dialog');
  private tab: Tab = 'keyboard';
  private chart?: PadReadout;
  private target?: { name: string; slot?: number; button: HTMLButtonElement };
  private previous?: HTMLElement;
  private reverting = false;
  private connected = false;
  get active() {
    return this.dialog.open;
  }
  get listening() {
    return this.target?.slot !== undefined;
  }
  private get sheet() {
    return this.dialog.querySelector<HTMLElement>('.bindings-sheet')!;
  }
  private get line() {
    return this.dialog.querySelector<HTMLElement>('.bindings-status')!;
  }

  constructor(private clear: () => void) {
    const el = this.dialog;
    el.className = 'bindings-card';
    el.setAttribute('aria-labelledby', 'bindings-title');
    el.addEventListener('close', () => {
      if (el.open) return;
      this.clear();
      this.chart = undefined;
      this.target = undefined;
      this.reverting = false;
      el.replaceChildren();
      el.remove();
      if (this.previous?.isConnected) this.previous.focus({ preventScroll: true });
      this.previous = undefined;
    });
    el.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.back();
    });
    el.addEventListener('keydown', (e) => {
      if (this.target?.slot !== undefined || !this.target) return;
      if (e.code === 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      if (e.code === 'Escape') {
        this.stop();
        return;
      }
      const { name } = this.target;
      const swap = bindings.assign(name, e.code);
      if (swap === null) {
        this.say('Choose a letter, punctuation key or Space. Esc cancels.');
        return;
      }
      this.stop();
      this.render(
        brief(name) + ' now uses ' + bindings.name(name) + '.' + (swap ? ' Swapped with ' + brief(swap) + '.' : ''),
        '[data-bind="' + name + '"]',
      );
    });
    el.addEventListener('click', (e) => {
      const b = e.target instanceof Element && e.target.closest<HTMLButtonElement>('button');
      if (b) this.action(b);
    });
  }
  open(tab: Tab = bindings.pad ? 'gamepad' : 'keyboard', origin?: HTMLElement) {
    if (this.active) return;
    this.clear();
    const el = this.dialog;
    this.previous = origin ?? (document.activeElement instanceof HTMLElement ? document.activeElement : undefined);
    el.innerHTML = `<header>${crest}<div><small>Driver’s field guide</small><h2 id="bindings-title">Controls</h2></div>
       <button class="bindings-close" aria-label="Close controls" type="button" data-dismiss>${icon('exit')}</button>
      </header>
      <nav aria-label="Control pages">${panels.map((t) => `<button type="button" data-panel="${t.key}">${t.name}</button>`).join('')}</nav>
      <div class="bindings-sheet" tabindex="0"></div>
      <footer><span class="bindings-status" role="status"></span><button type="button" data-defaults>Reset page</button>
      <button type="button" data-dismiss>Done ${icon('check')}</button></footer>`;
    document.body.append(el);
    this.tab = tab;
    this.render();
    el.showModal();
    visit(el.querySelector<HTMLElement>('[data-panel="' + tab + '"]')!);
  }
  private say(note = '') {
    const fallback =
      this.tab === 'keyboard'
        ? 'Key positions follow a US keyboard.'
        : this.tab === 'gamepad'
          ? 'Menu buttons stay fixed.'
          : 'Changes take effect right away.';
    this.line.textContent =
      note || (bindings.saved ? fallback : 'Device storage is unavailable. Changes last for this tab.');
  }
  private render(note = '', focus = '') {
    this.target = undefined;
    this.reverting = false;
    this.dialog
      .querySelectorAll('nav [data-panel]')
      .forEach((el) => el.setAttribute('aria-pressed', String(el.getAttribute('data-panel') === this.tab)));
    const info = this.sheet;
    const scroll = focus ? info.scrollTop : 0;
    info.innerHTML = this.tab === 'keyboard' ? keyboard() : this.tab === 'gamepad' ? pad(this.connected) : feel();
    this.chart = this.tab === 'gamepad' ? new PadReadout(info) : undefined;
    info.scrollTop = scroll;
    if (focus)
      visit(
        info.querySelector<HTMLElement>(focus + ':not(:disabled)') ??
          info.querySelector<HTMLElement>('[data-tune]:not(:disabled)') ??
          undefined,
      );
    this.say(note && !bindings.saved ? note + ' This tab only.' : note);
  }
  private stop() {
    if (this.target) this.target.button.removeAttribute('data-wait');
    this.target = undefined;
    this.dialog.querySelector('.key-capture')?.remove();
    this.say();
  }
  private action(b: HTMLButtonElement) {
    if (b.hasAttribute('data-dismiss')) {
      this.dialog.close();
      return;
    }
    if (b.dataset.choice !== undefined) {
      this.bindButton(+b.dataset.choice);
      return;
    }
    const again = b === this.target?.button;
    this.stop();
    if (again || b.hasAttribute('data-cancel')) return;
    if (b.hasAttribute('data-defaults')) {
      this.reverting = true;
      this.sheet.innerHTML = `<section class="restore-defaults"><h3>Reset this page?</h3>
      <p>This restores the original ${this.tab === 'feel' ? 'camera and stick settings' : this.tab === 'gamepad' ? 'play buttons' : 'keys'}. Your journeys and the other two pages stay as they are.</p>
      <button data-keep>Keep changes</button><button data-revert>Restore defaults</button></section>`;
      this.chart = undefined;
      this.sheet.scrollTop = 0;
      visit(this.sheet.querySelector<HTMLElement>('[data-keep]')!);
      return;
    }
    if (b.hasAttribute('data-keep') || b.hasAttribute('data-revert')) {
      const reset = b.hasAttribute('data-revert');
      if (reset) bindings.reset(this.tab);
      this.render(reset ? 'Original controls restored.' : 'Changes kept.');
      visit(this.dialog.querySelector<HTMLElement>('[data-panel="' + this.tab + '"]')!);
      return;
    }
    if (b.dataset.panel) {
      this.tab = b.dataset.panel as Tab;
      this.render();
      return;
    }
    if (b.dataset.bind) {
      const name = b.dataset.bind;
      this.target = { name, button: b };
      b.dataset.wait = 'true';
      this.say('Press a key for ' + brief(name) + '. Esc cancels.');
      visit(b);
      return;
    }
    if (b.dataset.slot !== undefined) {
      const slot = Number(b.dataset.slot);
      this.target = { name: face[slot], slot, button: b };
      b.dataset.wait = 'true';
      this.say('Choose a play button. Menu cancels.');
      const prompt = document.createElement('div');
      prompt.className = 'key-capture';
      prompt.innerHTML =
        padSlots
          .map((i) => `<button data-choice="${i}" type="button" aria-label="${position[i]}">${face[i]}</button>`)
          .join('') + '<button type="button" data-cancel>Cancel</button>';
      b.parentElement!.after(prompt);
      prompt.scrollIntoView({ block: 'nearest' });
      b.focus({ preventScroll: true });
      return;
    }
    if (b.dataset.tune) {
      const key = b.dataset.tune as Adjustment,
        d = b.dataset.step;
      bindings.adjust(key, d ? Number(d) : 1);
      const v = bindings.tuning[key];
      const label = b.closest('.binding-property')?.querySelector('strong')?.textContent;
      const atBound =
        typeof v === 'number' && (v === (key === 'sensitivity' ? 40 : 6) || v === (key === 'sensitivity' ? 200 : 38));
      const same = `[data-tune="${key}"]`;
      const selector = d ? same + `[data-step="${atBound ? -Number(d) : d}"]` : same;
      this.render(label + ' · ' + (typeof v === 'number' ? v + '%' : v ? 'On' : 'Off'), selector);
    }
  }

  back() {
    if (this.target) {
      const b = this.target.button;
      this.stop();
      visit(b);
      return;
    }
    if (this.reverting) {
      this.dialog.querySelector<HTMLButtonElement>('[data-keep]')!.click();
      return;
    }
    this.dialog.close();
  }
  bindButton(id: number) {
    if (this.target?.slot === undefined) return;
    const { slot, button } = this.target;
    const group = Array.from(this.sheet.querySelectorAll('[data-slot="' + slot + '"]')).indexOf(button);
    if (!bindings.assignButton(slot, id)) {
      this.say('Try a face button, a shoulder or a stick press. Menu cancels.');
      return;
    }
    this.stop();
    const scroll = this.sheet.scrollTop;
    this.render('Button changed to ' + face[id] + '. All play actions in that slot have moved.');
    this.sheet.scrollTop = scroll;
    visit(this.sheet.querySelectorAll<HTMLButtonElement>('[data-slot="' + slot + '"]')[group]);
  }
  sample(connected: boolean, values: readonly number[], axes: readonly number[]) {
    if (this.connected !== connected) {
      this.connected = connected;
      const title = this.dialog.querySelector('[data-pad-ready]');
      if (title) title.textContent = connected ? 'Gamepad connected' : 'Press a gamepad button';
    }
    this.chart?.update(values, axes);
  }
}
