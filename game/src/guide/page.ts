import './page.css';
import { icon } from '../ui/glyphs';
import { button } from '../manhattan/sheet';
import type { Duty } from '../manhattan/duty';
import type { Place } from './outside';
import { person } from '../borough/neighbours';
import { Entries, label, metres, needsRepair, openTask, position, type Filter } from './directory';
import { letters, Atlas } from './atlas';

const filters: Record<Filter, string> = {
  near: 'Nearby',
  landmarks: 'Sights',
  walks: 'Walks',
  errands: 'Errands',
  visits: 'Visited',
  repairs: 'Repairs',
};
const none: Record<Filter, string> = {
  near: 'Try a street number, a shop or a first name.',
  walks: 'Find the park, the chess courts and the sculpture gardens.',
  landmarks: 'Find museums and hotels along the line.',
  errands: 'Speak to someone behind a counter. Unfinished errands will wait here through the shift.',
  visits: 'Walk through a doorway to add it here.',
  repairs: 'All clear. Damaged properties appear here until repaired.',
};
const tool = (key: string, title: string, logo: string) =>
  `<button data-city="${key}" title="${title}" aria-label="${title}">${logo}</button>`;
const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export const guidePage = (d: Duty) => `<section class="og-sheet" aria-label="Street guide">
<header><span><strong>${d.line.code}</strong> Street guide</span>
<nav>${button('timetable', 'Stops') + button('resume', 'Resume', 'arrow')}</nav></header>
<div class="og-map">
 <canvas class="og-streets" aria-label="Street plan. Blue for the bus route, dashed orange for walking. Choose a building or a listing."></canvas>
 <div class="og-north" aria-hidden="true">N<svg width="17" height="22" viewBox="0 0 14 18"><path d="M7 0L14 18 7 14 0 18Z" fill="currentColor"/><path fill="#ffcd63" d="M7 4L12 15 7 12Z"/></svg></div>
 <div class="og-tools">
 ${
   tool('closer', 'Zoom in', icon('add')) +
   tool('farther', 'Zoom out', '−') +
   tool(
     'show-me',
     'Show my position',
     '<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="6.4"/><circle cx="10" cy="10" r="2" fill="currentColor"/><path d="M10 1v3m0 12v3M1 10h3m12 0h3"/></svg>',
   ) +
   tool('fit-walk', 'Fit entire walk', icon('expand'))
 }
 </div>
</div>
<section class="og-register" aria-label="Directory">
<label class="og-find"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
<input aria-label="Find a place, street or person" type="search" maxlength="72" autocomplete="off" spellcheck="false" placeholder="Place, street or person"></label>
<nav class="og-tags">${Object.entries(filters)
  .map(([key, name]) => button('filter-' + key, name))
  .join('')}</nav>
<div class="og-list"></div>
<div class="og-pages">${tool('earlier', 'Previous places', icon('left'))}<span></span>${tool('later', 'More places', icon('right'))}</div>
</section>
<footer>
  <div class="og-detail" aria-live="polite"></div>
  <div class="og-actions">${button('clear-pin', 'Clear pin') + button('pin', 'Pin walk', 'arrow')}</div>
</footer>
</section>`;

export class GuidePage {
  private data: Entries;
  private map: Atlas;
  private field: HTMLInputElement;
  private placing: Place[] = [];
  private rows: Place[] = [];
  private index = 0;
  private perPage = 7;
  private tab: Filter = 'near';
  private choice?: Place;
  constructor(
    private root: HTMLElement,
    private d: Duty,
  ) {
    d.book.refresh();
    this.data = new Entries(d);
    this.field = root.querySelector('input')!;
    this.map = new Atlas(d, this.get<HTMLCanvasElement>('.og-streets'), (entry) => this.reveal(entry));
    // Stop all key events here, including remapped controls and key repeats.
    // Arrow keys and spaces belong to the text field. Escape first clears it.
    this.field.onkeydown = (e) => {
      e.stopPropagation();
      if (e.isComposing || e.repeat) return;
      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        if (this.choice) this.get<HTMLButtonElement>('[data-city=pin]').focus({ preventScroll: true });
      }
      if (e.code === 'Escape') {
        e.preventDefault();
        if (this.field.value) {
          this.field.value = '';
          this.search();
        } else this.field.blur();
      }
    };
    this.field.oninput = () => this.search();
    this.perPage = matchMedia('(max-height:480px), (max-width:680px)').matches ? 5 : 7;
    if (d.book.pin?.kind === 'walk') this.tab = 'walks';
    this.search(d.book.pin ?? d.foot.walk.current);
  }
  private get<T extends HTMLElement = HTMLElement>(s: string) {
    return this.root.querySelector<T>(s)!;
  }
  private control(action: string) {
    return this.get<HTMLButtonElement>('[data-city="' + action + '"]');
  }
  private reveal(e: Place) {
    if (!this.placing.includes(e)) {
      this.tab = e.kind === 'walk' ? 'walks' : 'near';
      this.field.value = '';
    }
    this.search(e);
  }
  private search(prefer?: Place) {
    this.placing = this.data.search(this.field.value, this.tab);
    this.index = Math.floor(Math.max(0, prefer ? this.placing.indexOf(prefer) : 0) / this.perPage) * this.perPage;
    for (const key of Object.keys(filters))
      this.control('filter-' + key).setAttribute('aria-pressed', String(this.tab === key));
    this.list(prefer);
    const list = this.get('.og-list');
    const selected = list.querySelector<HTMLElement>('[aria-pressed=true]');
    if (selected)
      list.scrollTop +=
        selected.getBoundingClientRect().top -
        list.getBoundingClientRect().top -
        (list.clientHeight - selected.offsetHeight) / 2;
    else list.scrollTop = 0;
  }
  private list(prefer?: Place) {
    const p = position(this.d),
      all = this.placing.length,
      start = this.index;
    this.rows = this.placing.slice(start, start + this.perPage);
    const memo = this.d.foot.walk.journal;
    this.get('.og-list').innerHTML =
      this.rows
        .map((e, i) => {
          const mark =
            e.kind === 'walk'
              ? label(e)
              : openTask(this.d, e.id)
                ? 'Errand'
                : needsRepair(this.d, e.id)
                  ? 'Repair'
                  : memo.helped(e.id)
                    ? 'Helped'
                    : label(e);
          const span = metres(Math.hypot(p.x - e.x, p.z - e.z));
          return button(
            'place-' + e.id,
            `<b>${letters[i]}</b><span><strong>${escape(e.name)}</strong><small>${mark} · E ${e.street} St</small></span><em>${span}</em>`,
            undefined,
            e.kind !== 'walk' && memo.visited(e.id) ? 'og-seen' : '',
          );
        })
        .join('') || `<p>${this.field.value ? 'No matches. ' + none.near : none[this.tab]}</p>`;
    this.control('earlier').disabled = start === 0;
    this.control('later').disabled = start + this.rows.length === all;
    this.get('.og-pages span').textContent = all
      ? start + 1 + '–' + (start + this.rows.length) + ' of ' + all.toLocaleString('en-US')
      : 'No entries';
    this.select(prefer && this.rows.includes(prefer) ? prefer : this.rows[0]);
  }
  private select(e?: Place) {
    this.choice = e;
    for (const place of this.rows) this.control('place-' + place.id).setAttribute('aria-pressed', String(place === e));
    const d = this.d,
      walk = d.foot.walk;
    const caption = this.get('.og-detail');
    this.control('clear-pin').hidden = !d.book.pin;
    this.control('pin').disabled = !e;
    if (!e) {
      caption.innerHTML = `<strong class="og-title">${walk.journal.visits} visited · ${walk.journal.count} helped</strong><span>Drag the map to explore.</span>`;
      this.map.show([]);
      return;
    }
    const plan = d.book.preview(e);
    let note: string;
    if (e.kind === 'walk') note = e.tip;
    else {
      const host = person(e),
        job = walk.favor(e.id);
      note =
        job === 'asked'
          ? host.action
          : job === 'ready'
            ? 'Report back to ' + host.name
            : job === 'done'
              ? 'Helped ' + host.name
              : host.name + ' · ' + label(e);
    }
    const location =
      walk.current === e
        ? 'You’re here'
        : (walk.active ? '' : 'From ' + plan.stop.name + ' · ') +
          metres(plan.distance) +
          (plan.steps.length ? ' on foot' : ' direct');
    caption.innerHTML = `<div class="og-at">E ${e.street} St &nbsp; / &nbsp; ${escape(note)}</div>
     <strong class="og-title">${escape(e.name)}</strong><span>${escape(location)}</span>`;
    this.control('pin').innerHTML =
      (d.book.pin === e ? 'Keep pin' : walk.current === e ? 'Resume' : 'Pin walk') + icon('arrow');
    this.map.show(this.rows, plan);
  }
  // Return true only to leave the guide. Pinning never commands the vehicle.
  act(key: string) {
    if (key.startsWith('filter-')) {
      const tag = key.slice(7);
      if (Object.hasOwn(filters, tag)) {
        this.tab = tag as Filter;
        this.field.value = '';
        this.search();
      }
    } else if (key.startsWith('place-')) {
      const next = this.rows.find((e) => e.id === Number(key.slice(6)));
      if (next) this.select(next);
    } else if (key === 'earlier' || key === 'later') {
      this.index += key === 'earlier' ? -this.perPage : this.perPage;
      this.index = Math.min(Math.max(0, this.index), Math.max(0, this.placing.length - 1));
      this.list();
      this.get('.og-list').scrollTop = 0;
      if (this.control(key).disabled && this.rows.length)
        this.control('place-' + this.rows[0].id).focus({ preventScroll: true });
    } else if (key === 'closer') this.map.zoom(1.6);
    else if (key === 'farther') this.map.zoom(1 / 1.6);
    else if (key === 'fit-walk') this.map.frame(true);
    else if (key === 'show-me') this.map.near();
    else if (key === 'clear-pin') {
      this.d.book.mark();
      this.select(this.choice);
    } else if (key === 'pin' && this.choice) {
      if (this.choice !== this.d.foot.walk.current) this.d.book.mark(this.choice);
      return true;
    }
    return false;
  }
  dispose() {
    this.map.dispose();
  }
}
