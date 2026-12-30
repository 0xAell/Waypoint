import type { Library } from '../album/library';
import { clockText } from '../album/directory';
import { mark } from '../album/symbols';
import { cast } from '../album/travelers/cast';
import { runningOrder } from '../album/sequence';
import type { RouteMix } from '../album/tape';
import { byNumber } from './radio';
import { lineMark } from './terminus';
import { printAt } from './plates';
import { propose, rideTime } from './timetable';
import itineraries from './itineraries.json';
import './trips.css';

type Item = { number: number; length: number; recorded: boolean; visitor?: string; artist: string; name: string };
type Stage = 'drive' | 'seat' | 'edit';
type Request = { current: number; choices: readonly number[]; start: (trip: RouteMix, role: Stage) => void };
const count = (size: number) => size + (size === 1 ? ' stop' : ' stops');
export const firstRide = itineraries[0].stops;

/** A pull-out paper timetable, using the length of the local edition and
 * the actual city gaps. Browsing never writes a queue, preference or visit. */
export class TripDesk {
  private readonly paper = document.createElement('dialog');
  private readonly library: Library;
  constructor(library: Library) {
    this.library = library;
    const d = this.paper;
    d.className = 'wpt-desk';
    d.setAttribute('aria-labelledby', 'wpt-trips-title');
    d.addEventListener('keydown', (e) => e.stopPropagation());
    document.body.append(d);
  }
  hide() {
    this.paper.close();
  }
  open({ current, choices, start }: Request) {
    const d = this.paper;
    if (d.open) return;
    const lib = this.library;
    const all = new Map<number, Item>(
      runningOrder.map((n) => [
        n,
        {
          number: n,
          length: lib.length(n),
          recorded: lib.has(n),
          visitor: cast.get(n)?.name,
          artist: lib.source(n).artist,
          name: byNumber.get(n)!.place,
        },
      ]),
    );
    const complete = (numbers: readonly number[]) =>
      numbers.map((n) => all.get(n)).filter((r): r is Item => !!r?.recorded);
    const preset = itineraries
      .map((trip) => ({ ...trip, items: complete(trip.stops) }))
      .filter((trip) => trip.stops.length === trip.items.length);
    let chosen: Item[] = [];
    let seed = 0;
    let fixed = -1;
    const get = <T extends HTMLElement = HTMLElement>(selector: string) => d.querySelector<T>(selector)!;
    const list = (selector: string) => Array.from(d.querySelectorAll<HTMLButtonElement>(selector));
    const visits = new Set(lib.log.visits);
    d.innerHTML = `<div class="wpt-paper-map">
      <header>${lineMark}<h2 id="wpt-trips-title">Plan a ride</h2><button data-return aria-label="Close trip planner">${mark('exit')}</button></header>
      <div class="wpt-columns">
        <section class="wpt-itineraries">
          <h3>From the driver’s notebook</h3>
          <div class="wpt-index"></div>
          <div class="wpt-clock">
            <h3>By time</h3>
            <div class="wpt-minutes"><label><input type="number" inputmode="numeric" aria-label="Minutes available" value="10" min="1" max="360" step="1"> min</label>
              ${[5, 10, 20, 45].map((m) => `<button data-limit="${m}" aria-label="${m} minutes">${m}</button>`).join('')}
            </div>
            <div class="wpt-pool"><select aria-label="Choose destinations">
              <option value="all">All destinations</option><option value="new">Places left to visit</option>
              <option value="people">With a guest</option><option value="pinned"></option>
              <option value="shown"></option>
            </select><button data-toss aria-label="Suggest another trip" title="Suggest another trip">${mark('loop')}</button></div>
          </div>
        </section>
        <section class="wpt-schedule">
          <div class="wpt-frontispiece"><img alt=""><div>
            <small></small><h3></h3>
          </div></div>
          <p class="wpt-prose" role="status"></p>
          <ol class="wpt-stations" aria-label="Stops in planned order" tabindex="0"></ol>
          <p class="wpt-breaks">Includes 18 seconds in Manhattan between stops. Allow a few extra seconds to board.</p>
          <div class="wpt-ride">
            <button data-stage="edit" title="Edit in Mixtape">${mark('tape')} Edit</button>
            <button data-stage="drive">${mark('wheel')} Drive</button>
            <button data-stage="seat">${mark('seat')} Window seat</button>
          </div>
        </section>
      </div>
    </div>`;
    get('option[value=pinned]').textContent = 'From ' + (all.get(current)?.name ?? 'this stop');
    get('option[value=shown]').textContent = 'Current search (' + choices.length + ')';
    const index = get('.wpt-index');
    preset.forEach(({ title, items }, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.trip = String(i);
      const photo = document.createElement('img');
      photo.alt = '';
      photo.src = printAt(items[0].number);
      const name = document.createElement('span');
      name.textContent = title;
      const time = document.createElement('time');
      time.textContent = clockText(rideTime(items));
      button.append(photo, name, time);
      index.append(button);
    });
    const minutes = get<HTMLInputElement>('.wpt-minutes input');
    const filter = get<HTMLSelectElement>('.wpt-pool select');
    const toss = get<HTMLButtonElement>('[data-toss]');
    const trip = list('[data-trip]');
    const times = list('[data-limit]');
    const actions = list('[data-stage]');
    const schedule = get<HTMLOListElement>('.wpt-stations');
    const headline = get('.wpt-frontispiece h3');
    const art = get<HTMLImageElement>('.wpt-frontispiece img');
    const note = get('.wpt-prose');

    const draw = (title: string, copy: string) => {
      const ready = chosen.length > 0;
      const cover = chosen[0]?.number ?? current;
      if (art.dataset.number !== String(cover)) {
        art.dataset.number = String(cover);
        art.src = printAt(cover);
      }
      headline.textContent = title;
      note.textContent = copy;
      trip.forEach((b, i) => b.setAttribute('aria-pressed', String(i === fixed)));
      times.forEach((b) => b.setAttribute('aria-pressed', String(fixed < 0 && b.dataset.limit === minutes.value)));
      get('.wpt-frontispiece small').textContent = ready
        ? count(chosen.length) + '   /   ' + clockText(rideTime(chosen))
        : 'Waypoint · Line 13';
      schedule.replaceChildren(
        ...chosen.map((stop) => {
          const row = document.createElement('li');
          const details = document.createElement('div');
          const name = document.createElement('span');
          name.textContent = stop.name;
          details.append(name);
          if (stop.visitor) {
            const guest = document.createElement('small');
            guest.textContent = stop.visitor;
            details.append(guest);
          }
          const time = document.createElement('time');
          time.textContent = clockText(stop.length);
          row.append(details, time);
          return row;
        }),
      );
      schedule.scrollTop = 0;
      for (const a of actions) a.disabled = !ready;
    };
    const select = (i: number) => {
      const row = preset[i];
      if (!row) return;
      fixed = i;
      chosen = row.items;
      minutes.removeAttribute('aria-invalid');
      toss.disabled = false;
      draw(row.title, row.blurb);
    };
    const scheduleByTime = (another = false) => {
      fixed = -1;
      seed = another ? seed + 1 : 0;
      const duration = minutes.valueAsNumber;
      const valid = Number.isInteger(duration) && duration >= 1 && duration <= 360;
      minutes.setAttribute('aria-invalid', String(!valid));
      const rows = complete(filter.value === 'shown' ? choices : runningOrder).filter((r) =>
        filter.value === 'new' ? !visits.has(r.number) : filter.value === 'people' ? !!r.visitor : true,
      );
      const result = propose(
        rows,
        duration,
        filter.value === 'pinned' ? current : 0,
        seed,
        chosen.map((r) => r.number),
      );
      chosen = result.songs;
      toss.disabled = !result.another;
      const guests = chosen.filter((s) => s.visitor).length;
      const note = !valid
        ? 'Choose a whole number from 1 to 360 minutes.'
        : !chosen.length
          ? result.soonest
            ? 'Allow at least ' + result.soonest + ' minutes for this selection.'
            : 'Try another set of destinations.'
          : guests
            ? guests +
              (guests === 1 ? ' guest has' : ' guests have') +
              ' a place on your route. Watch the front door.'
            : 'A quiet ride. Take a seat by the window.';
      draw(!chosen.length ? 'Between services' : duration + ' minutes to spare', note);
    };
    get('[data-return]').onclick = () => this.hide();
    times.forEach(
      (b) =>
        (b.onclick = () => {
          minutes.value = b.dataset.limit!;
          scheduleByTime();
        }),
    );
    trip.forEach((b, i) => (b.onclick = () => select(i)));
    filter.onchange = () => scheduleByTime();
    minutes.oninput = () => scheduleByTime();
    minutes.onclick = () => {
      if (fixed >= 0) scheduleByTime();
    };
    toss.onclick = () => scheduleByTime(true);
    actions.forEach(
      (b) =>
        (b.onclick = () => {
          if (!chosen.length) return;
          const trip: RouteMix = { songs: chosen.map((t) => t.number), gap: 18 };
          this.hide();
          start(trip, b.dataset.stage as Stage);
        }),
    );
    if (preset.length) select(0);
    else scheduleByTime();
    d.showModal();
    d.scrollTop = 0;
    (trip[0] ?? minutes).focus({ preventScroll: true });
  }
}
