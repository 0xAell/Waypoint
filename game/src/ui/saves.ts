import { takeHome } from '../core/takeHome';
import { crest, icon } from './glyphs';
import { anotherTab, monitorSlots, sessionOnly } from '../core/shelf';
import { Cabinet, cells, drawers, undo, prior, type Slot } from '../story/cabinet';
import {
  boardAgain,
  pack,
  readCase,
  restore,
  checkPhotos,
  nameSize,
  type JourneyData,
  type TicketCase,
} from '../story/passport';
import { title } from '../story/atlas';
import { profileSlot } from '../core/profile';
import { albumSlot, storySlot } from '../story/storage';
import { bookSlot } from '../story/film';
import { endings } from '../story/route';
import { districtCut, stampBlock } from '../story/etching';
import { seal } from '../story/seals';
import { two } from '../story/buttons';

const drawerName = (slot: Slot) =>
  slot === undo ? 'Before last load' : slot === prior ? 'Before restart' : 'Copy ' + two(slot);
const liveTitle = (v: TicketCase) =>
  v.story.last ? endings[v.story.last].name : v.story.boarded ? title(v.story.stage) : 'Central Station';
const summary = (v: TicketCase) => {
  const n = v.pictures.filter(Boolean).length + (v.whales?.length ?? 0);
  return (
    v.story.served.length +
    '/10 gifts · ' +
    v.story.notes.length +
    '/9 tickets' +
    (n ? ' · ' + n + (n === 1 ? ' photo' : ' photos') : '')
  );
};
const place = (v: TicketCase) => (v.story.stage === 3 ? seal(9) : districtCut(v.story.stage));
const image = (v: TicketCase) => {
  const src = v.pictures[3]?.data || v.pictures.find((p) => p)?.data || v.whales?.[0];
  return src ? '<img alt="" src="' + src + '">' : place(v);
};
const escape = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const stamp = (v: TicketCase) =>
  new Date(v.saved).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
const key = (code: string, label: string, kind = '') =>
  `<button class="case-key ${kind}" type="button" data-save="${code}">${label}</button>`;
const back = () => key('back', icon('left') + ' Back', 'plain');
const exportAsFile = (data: TicketCase) => {
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const date = new Date(data.saved).toISOString().slice(0, 19).replaceAll(':', '-');
  takeHome('Waypoint-' + date + '.json', blob);
};

function journey(v: TicketCase, label: string, cover = false) {
  const status = v.story.boarded ? title(v.story.stage) : 'First departure';
  return `<div class="case-card">
    <div class="case-art">${cover ? image(v) : place(v)}</div>
    <div>
      <small>${label}</small>
      <strong>${escape(cover ? v.label : liveTitle(v))}</strong>
      <span>${cover ? status + ' · ' : ''}${summary(v)}</span>
    </div>
  </div>`;
}

const elsewhere = 'Another tab updated this game. Export a file before closing this tab.';
const copyText =
  'Includes collected gifts, finished drives and in-game photographs. Unfinished puzzles and drives restart.';
export class SaveOffice {
  private desk = new Cabinet();
  private dialog = document.createElement('dialog');
  private live!: TicketCase;
  private editing?: Slot;
  private source?: TicketCase;
  private busy = false;
  private read = true;
  private revision = 0;
  private recoverable = false;
  private previous?: HTMLElement;
  private fallback?: HTMLElement;
  private get area() {
    return this.dialog.querySelector<HTMLElement>('.case-page')!;
  }
  private get line() {
    return this.dialog.querySelector<HTMLElement>('.case-message')!;
  }

  constructor(
    private sourceData: JourneyData,
    private done: () => void,
  ) {
    const d = this.dialog;
    monitorSlots([profileSlot, albumSlot, storySlot, bookSlot], () => {
      sourceData.profile.saved = sourceData.pass.safe = sourceData.album.safe = sourceData.prints.safe = false;
      const announce = () => {
        if (document.hidden) return;
        document.removeEventListener('visibilitychange', announce);
        if (this.active) {
          this.note(elsewhere, true);
          return;
        }
        const badge = document.createElement('div');
        badge.className = 'storage-alert';
        badge.setAttribute('role', 'status');
        badge.textContent = elsewhere;
        document.body.append(badge);
        window.setTimeout(() => badge.remove(), 9200);
        const line = document.querySelector('.tea-page>p');
        if (line) line.textContent = elsewhere;
      };
      if (document.hidden) document.addEventListener('visibilitychange', announce);
      else announce();
    });
    d.className = 'save-office';
    d.setAttribute('aria-labelledby', 'baggage-heading');
    d.addEventListener('click', (e) => {
      const b = e.target instanceof Element && e.target.closest<HTMLButtonElement>('button[data-save]');
      if (!b || this.busy) return;
      this.act(b.dataset.save!);
    });
    d.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!this.busy) this.act('write');
    });
    d.addEventListener('cancel', (e) => {
      if (this.busy) {
        e.preventDefault();
        return;
      }
      if (this.dialog.querySelector('[data-save="back"]')) {
        e.preventDefault();
        this.list();
      }
    });
    d.addEventListener('close', () => {
      if (d.open) return;
      this.revision++;
      d.replaceChildren();
      d.remove();
      this.source = undefined;
      this.live = undefined!;
      if (this.previous?.isConnected) this.previous.focus({ preventScroll: true });
      else if (this.fallback?.isConnected) this.fallback.focus({ preventScroll: true });
      this.previous = this.fallback = undefined;
    });
  }

  async beginAgain() {
    const data = this.sourceData;
    const before = pack(data, drawerName(prior));
    const fresh = boardAgain(data);
    await this.desk.open();
    const old = this.desk.entries.get(prior);
    await this.desk.replace(prior, before);
    try {
      restore(data, fresh, sessionOnly() || (!this.desk.persistent && !data.pass.safe));
    } catch (e) {
      if (e instanceof Error && e.message === 'Recovery copy needed')
        throw new Error('Storage was interrupted. Find the recovery copy in Saved games.');
      if (old !== 'unreadable') await this.desk.replace(prior, old);
      throw new Error('Couldn’t update the autosave. Export your story or make space and retry.');
    }
  }

  get active() {
    return this.dialog.open;
  }

  open() {
    if (this.dialog.open) return;
    this.revision++;
    this.previous =
      document.activeElement instanceof HTMLElement && document.activeElement !== document.body
        ? document.activeElement
        : undefined;
    this.fallback =
      document.querySelector<HTMLElement>('.intermission:not([hidden]) [data-do="locker"],.screen.title.on .locker') ??
      document.querySelector<HTMLElement>('.story:not([hidden]) [data-do="locker"]') ??
      undefined;
    const d = this.dialog;
    d.innerHTML = `<header>
      ${crest}<div><span>Left luggage</span><h2 id="baggage-heading">Saved games</h2></div>
      <button type="button" class="case-close" aria-label="Close saved games" data-save="close">${icon('exit')}</button>
      </header>
      <div class="case-page"></div>
      <div class="case-message" role="status"></div>`;
    document.body.append(d);
    this.live = pack(this.sourceData, 'Current journey');
    this.read = false;
    this.busy = false;
    this.list();
    d.showModal();
    const rev = this.revision;
    this.desk
      .open()
      .then(() => {
        if (!d.open || this.revision !== rev) return;
        this.read = true;
        this.list();
      })
      .catch((error) => {
        if (d.open && this.revision === rev) {
          this.area.querySelector<HTMLElement>('.case-drawers')?.replaceChildren();
          this.note(error.message, true);
        }
      });
  }

  private note(text: string, warning = false) {
    this.line.classList.toggle('bad-news', warning);
    this.line.textContent = text;
  }
  private set(html: string, note: string, focus = '') {
    this.area.innerHTML = stampBlock() + html;
    this.area.scrollTop = 0;
    this.note(note);
    if (this.dialog.open) {
      if (focus) {
        const el = this.area.querySelector<HTMLElement>(focus);
        el?.focus({ preventScroll: true });
        // Keep the heading in view on the preview. Scroll to the
        // editable line or a returning drawer on a short screen.
        if (focus !== '[data-save="back"]') el?.scrollIntoView({ block: 'nearest' });
      } else this.dialog.querySelector<HTMLElement>('.case-close')?.focus({ preventScroll: true });
    }
  }
  private cell(slot: Slot) {
    const data = this.desk.entries.get(slot);
    const label = drawerName(slot);
    const clear = !data;
    const sub = clear ? 'Keep a copy of this journey' : data === 'unreadable' ? 'Could not read save' : stamp(data);
    return `<button type="button" class="case-drawer ${clear ? 'vacant' : ''}" data-save="drawer-${slot}">
      <span class="case-number">${typeof slot === 'string' ? icon('restart') : two(slot)}</span>
      <span class="case-contents">
        <b>${clear ? 'Save a copy' : data === 'unreadable' ? label : escape(typeof slot === 'string' ? label : data.label)}</b>
        <span>${sub}</span>
        ${typeof data === 'object' ? `<span>${summary(data)}</span>` : ''}
      </span>
      ${typeof data === 'object' ? `<span class="case-art case-memento" aria-hidden="true">${image(data)}</span>` : ''}
      ${clear ? icon('add') : icon('right')}
    </button>`;
  }
  private list(note?: string, target?: Slot) {
    this.source = undefined;
    this.editing = undefined;
    this.recoverable = false;
    const saved =
      !sessionOnly() &&
      this.sourceData.pass.safe &&
      this.sourceData.profile.saved &&
      this.sourceData.prints.safe &&
      this.sourceData.album.safe;
    const storage =
      this.read && !this.desk.persistent
        ? 'Copies last until this tab closes. Export a file to keep them.'
        : 'Saves stay in this browser. Export a file to move your game.';
    this.set(
      `<section class="case-top">
      ${journey(this.live, saved ? 'Current journey · Autosave' : 'Current journey · This tab only')}
      <div class="case-buttons">
        ${key('export', icon('export') + ' Export file', 'ink')}
        ${key('import', icon('import') + ' Load file')}
      </div>
    </section>
    <input class="case-picker" type="file" accept="application/json,.json" hidden>
    <div class="case-drawers" aria-label="Local copies">
      ${this.read ? drawers.map((i) => this.cell(i)).join('') : ''}
      ${this.read && this.desk.entries.get(undo) ? this.cell(undo) : ''}
      ${this.read && this.desk.entries.get(prior) ? this.cell(prior) : ''}
    </div>`,
      note ?? (anotherTab() ? elsewhere : storage),
      target ? '[data-save="drawer-' + target + '"]' : '',
    );
    const file = this.area.querySelector<HTMLInputElement>('input')!;
    file.onchange = () => {
      const pick = file.files?.[0];
      file.value = '';
      if (!pick || this.busy || !this.read) return;
      void this.run(async () => {
        const data = await readCase(pick);
        this.preview(data);
      });
    };
    this.area.querySelector<HTMLButtonElement>('[data-save="import"]')!.disabled = !this.read;
  }

  private preview(data: TicketCase, slot?: Slot) {
    this.editing = slot;
    this.source = data;
    const title = slot === undefined ? 'From file' : drawerName(slot);
    const action = data.story.boarded ? 'Load and play' : 'Load at station';
    const info = data.story.boarded ? 'Continue at the last landing.' : 'Start from Central Station.';
    this.set(
      `<section class="case-details">
        ${journey(data, title + ' · ' + stamp(data), true)}
        <div class="case-stat"><span>Night ${data.duty.unlocked} unlocked</span><span>Best $${data.duty.best}</span><span>${data.story.ends.length}/3 endings</span></div>
        <p>${info} This replaces the current story. You keep your settings and best night records. The previous journey stays in “Before last load”.</p>
        <div class="case-buttons">${back()}${key('load', action + ' ' + icon('arrow'), 'ink')}</div>
        ${
          slot
            ? `<div class="case-buttons case-extras">
          ${typeof slot === 'number' ? key('rewrite', 'Replace copy', 'plain') : ''}
          ${key('file', icon('export') + ' Export', 'plain')}
          ${key('remove', icon('bin') + ' Delete', 'warn plain')}
        </div>`
            : ''
        }
      </section>`,
      this.desk.persistent
        ? 'Photos from this save will replace the current album.'
        : 'Your previous journey will be kept only until this tab closes.',
      '[data-save="back"]',
    );
  }

  private name(slot: (typeof drawers)[number], replace: boolean) {
    this.editing = slot;
    this.set(
      `<form class="case-details">
      ${journey(this.live, (replace ? 'Replace copy ' : 'Save copy ') + two(Number(slot)))}
      <label for="copy-name">Name this copy</label>
      <input id="copy-name" type="text" autocomplete="off" spellcheck="false" maxlength="${nameSize}" value="${escape(liveTitle(this.live))}">
      <p>${copyText}${replace ? ' The old copy in this slot will be lost.' : ''}</p>
      <div class="case-buttons">${back()}<button type="submit" class="case-key ink" data-save="write">${replace ? 'Replace copy' : 'Save copy'} ${icon('check')}</button></div>
    </form>`,
      this.desk.persistent ? 'Your automatic save stays as it is.' : 'This copy will last until the tab closes.',
      '#copy-name',
    );
    this.area.querySelector<HTMLInputElement>('#copy-name')!.select();
  }

  private erase() {
    this.set(
      `<section class="case-details">
      <h3>Delete this copy?</h3>
      ${this.source ? journey(this.source, stamp(this.source), true) : ''}
      <p>This cannot be undone. Your current journey stays as it is.</p>
      <div class="case-buttons">${back()}${key('discard', 'Delete copy', 'warn solid')}</div>
    </section>`,
      'Only this copy and its photographs will be removed.',
      '[data-save="back"]',
    );
  }

  private async run(work: () => Promise<void>) {
    this.busy = true;
    this.dialog.setAttribute('aria-busy', 'true');
    try {
      await work();
    } catch (e) {
      this.note(e instanceof Error ? e.message : 'The file could not be read.', true);
    } finally {
      this.busy = false;
      this.dialog.removeAttribute('aria-busy');
    }
  }

  private async load(temporary: boolean) {
    const data = this.source;
    if (!data || (temporary && !this.recoverable)) return;
    if (this.editing !== undefined) await checkPhotos(data);
    if (anotherTab() && !temporary) {
      this.recoverable = true;
      this.set(
        `<section class="case-details"><h3>Open for this session?</h3><p>${elsewhere} You can still play this copy until the tab closes. Reload to see the other tab’s progress.</p><div class="case-buttons">${back()}${key('temporary', 'Open for one session', 'ink')}</div></section>`,
        'This keeps the other tab’s autosave safe.',
        '[data-save="back"]',
      );
      return;
    }
    const previous = this.desk.entries.get(undo);
    await this.desk.replace(undo, this.live);
    try {
      restore(this.sourceData, data, temporary);
    } catch (e) {
      const failed = e instanceof Error && e.message === 'Recovery copy needed';
      if (!failed) {
        if (previous !== 'unreadable') await this.desk.replace(undo, previous);
        this.recoverable = true;
        this.set(
          `<section class="case-details">
          <h3>Open for this session?</h3>
          <p>The browser can’t update your autosave. The existing save is unchanged. If you open this copy, progress lasts until you close or reload the tab. Use Export file to keep your progress.</p>
          <div class="case-buttons">${back()}${key('temporary', 'Open for one session', 'ink')}</div>
        </section>`,
          'You can also make space in this browser and retry.',
          '[data-save="back"]',
        );
      } else {
        this.list();
        this.note(
          'Storage stopped responding. Export your current journey now. A recovery copy is in “Before last load”.',
          true,
        );
      }
      return;
    }
    this.previous = this.fallback = undefined;
    this.dialog.close();
    this.done();
  }

  private act(action: string) {
    if (action === 'close') {
      this.dialog.close();
      return;
    }
    if (action === 'export') {
      exportAsFile(this.live);
      return;
    }
    if (!this.read) return;
    if (action === 'import') {
      this.area.querySelector<HTMLInputElement>('.case-picker')?.click();
      return;
    }
    if (action === 'back') {
      this.list(undefined, this.editing);
      return;
    }
    if (action.startsWith('drawer-')) {
      const slot = cells.find((s) => 'drawer-' + s === action);
      if (slot === undefined) return;
      const data = this.desk.entries.get(slot);
      this.editing = slot;
      if (data === 'unreadable') {
        this.set(
          `<section class="case-details"><h3>Couldn’t open this copy</h3><p>It may need a different version of the game. Your current journey is unchanged.</p>
          <div class="case-buttons">${back()}${key('remove', 'Delete…', 'warn plain')}</div></section>`,
          'Try a file exported from the same version.',
          '[data-save="back"]',
        );
      } else if (data) this.preview(data, slot);
      else if (typeof slot === 'number') this.name(slot, false);
      return;
    }
    if (action === 'load' || action === 'temporary') {
      void this.run(() => this.load(action === 'temporary'));
      return;
    }
    if (this.editing === undefined) return;
    const slot = this.editing;
    if (action === 'rewrite' && typeof slot === 'number') {
      this.name(slot, true);
      return;
    }
    if (action === 'remove') {
      this.erase();
      return;
    }
    if (action === 'file' && this.source) {
      exportAsFile(this.source);
      return;
    }
    if (action === 'discard') {
      void this.run(async () => {
        await this.desk.replace(slot);
        this.list('Copy removed.', typeof slot === 'number' ? slot : undefined);
      });
    }
    if (action === 'write' && typeof slot === 'number') {
      const label = this.area.querySelector<HTMLInputElement>('#copy-name')!.value;
      void this.run(async () => {
        const copy = pack(this.sourceData, label);
        await this.desk.replace(slot, copy);
        this.list(
          this.desk.persistent
            ? 'Saved “' + copy.label + '” in this browser.'
            : 'Kept “' + copy.label + '” for this session.',
          slot,
        );
      });
    }
  }
}
