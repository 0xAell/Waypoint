import { cash, type Mark } from '../core/service';
import type { Profile } from '../core/profile';
import { takeHome } from '../core/takeHome';
import { bookings, type Booking } from '../passengers/roster';
import { STOPS } from '../world/route';
import { crest, icon } from './glyphs';
import { picture, ridersSheet, ruleCopy } from './riderbook';
import { stopArt } from './woodcuts';
import { runningCard } from './runningCard';
import './duties.css';

// The column for stop k is the leg leaving it. A passenger getting off
// there has already left the bus before the next conversation starts.
const calls = STOPS.slice(1);
const number = (n: number) => String(n).padStart(2, '0');
const name = (n: number) => STOPS[n % STOPS.length].name;
const legs = (r?: Booking) =>
  `<span aria-hidden="true" class="duty-columns">${calls
    .map((stop, i) => {
      const leg = i + 1;
      const on = !!r && leg >= r.leg && leg < r.to;
      return `<i data-from="${leg}" title="${stop.name} to ${name(leg + 1)}" class="${on ? 'run-on' : ''}">${r ? '' : number(leg)}</i>`;
    })
    .join('')}</span>`;
const rows = (list: Booking[], profile: Profile) =>
  list
    .map(({ def: d, leg, to }, i) => {
      const kept = profile.stamps.has(d.id);
      return `<button data-run="${d.id}" aria-pressed="false" aria-label="${d.name}, ${name(leg)} to ${name(to)}${kept ? ', stamped' : ''}">
    <span class="duty-person">${picture(d.id)}<b>${d.name}</b>${kept ? icon('check') : ''}</span>
    ${legs(list[i])}
  </button>`;
    })
    .join('');

function remarks(item: Booking, others: Booking[]) {
  const mixed = (a: string, b: string) =>
    others.find(({ def }) => (a === item.def.id && def.id === b) || (b === item.def.id && def.id === a));
  const pairs = [
    ['mothman', 'count', 'Two requests for the same switch. Check both moods before you change the lights.'],
    ['yaga', 'officer', 'Finish the twenty-second run on Long Bridge before picking up Baba Yaga.'],
    ['bigfoot', 'professor', 'Watch the yellow boxes. Save the fast run for a clear stretch.'],
    ['kappa', 'professor', 'Leave room to slow down gently. Kappa is carrying water.'],
    ['officer', 'kappa', 'Take a long run-up. A heavy foot will spill the water.'],
  ];
  for (const [a, b, tip] of pairs) {
    const partner = mixed(a, b);
    if (partner) {
      const meet = name(Math.max(item.leg, partner.leg));
      const part = name(Math.min(item.to, partner.to));
      return `<b>With ${partner.def.name} · ${meet} to ${part}</b> ${tip}`;
    }
  }
  return '';
}
function advice(row: Booking, all: Booking[]) {
  const { def: d, leg, to } = row;
  const aboard = all.filter((t) => t.leg < leg && t.to > leg);
  const hint = remarks(
    row,
    all.filter((t) => t !== row && t.leg < to && t.to > leg),
  );
  return `<div class="duty-view">
     <div class="duty-sketch">${stopArt(leg)}</div>
     <div>
       <small>Call ${number(leg)} · ${d.fare ? cash(d.fare) + ' fare' : 'Free ride'}</small>
       <h3>${d.name}</h3>
       <p class="duty-line">${name(leg)} ${icon('arrow')} ${name(to)}</p>
     </div>
   </div>
   <div class="duty-request"><b>${d.ruleTitle}</b><p>${ruleCopy(d)}</p></div>
   <div class="duty-along">
     <small>${aboard.length ? 'Already aboard if accepted' : 'First regular on this leg'}</small>
     ${aboard.length ? `<p>${aboard.map((t) => t.def.name).join(' · ')}</p>` : ''}
     ${hint ? `<p class="duty-tip">${hint}</p>` : ''}
   </div>`;
}

function history(records: Mark[], max: number) {
  return `<div class="duty-history">
  <form class="duty-jump" novalidate>
    <label for="duty-no">Find a night <small>1 to ${max}</small></label>
    <input id="duty-no" inputmode="numeric" maxlength="5" placeholder="№" autocomplete="off">
    <button data-duty="go" disabled type="submit">Show roster</button>
  </form>
  <div class="duty-records">
    <b>Recent shifts</b>
    <p>Best takings, rating and run of perfect stops on each of your last twelve nights. They may come from different drives.</p>
    <div class="duty-top"><b>Night</b><b>Takings</b><b>Stars</b><b>Streak</b><i></i></div>
    ${
      records.length
        ? records
            .map(
              (r) => `<button data-best="${r.night}">
      <b>${r.night}</b><span>${cash(r.money)}</span><span>${r.stars} / 5</span><span>${r.streak}</span>${icon('right')}
    </button>`,
            )
            .join('')
        : '<p>Your next completed shift will appear here.</p>'
    }
  </div>
 </div>`;
}
function pageFrame() {
  return `<header>
   <h2 id="duty-title">${crest} Duty book</h2>
   <div class="duty-number">
    <button data-duty="previous" aria-label="Previous night">${icon('left')}</button>
    <b aria-live="polite"></b>
    <button data-duty="next" aria-label="Next night">${icon('right')}</button>
   </div>
   <div class="duty-tools">
    <button data-duty="history"></button>
    <button data-leave aria-label="Close duty book">${icon('exit')}</button>
   </div>
 </header>
 <div class="duty-pages"></div>
 <footer>
   <div class="duty-marks"></div>
   <button data-duty="print" aria-label="Save passenger list as a picture">${icon('export')}<span>Save sheet</span></button>
   <button data-duty="start"></button>
 </footer>`;
}

/** Dispatch is a read-only preview. No live timetable, game RNG, record or
 * unlock changes until the driver signs on with the orange button. */
export class DutyBook {
  private sheet = document.createElement('dialog');
  get active() {
    return this.sheet.open;
  }

  open(profile: Profile, initial: number, origin: HTMLButtonElement, drive: (night: number) => void) {
    const d = this.sheet;
    if (d.open) return;
    let night = initial,
      list: Booking[] = [],
      current = '',
      historyOpen = false;
    d.className = 'duty-book';
    d.setAttribute('aria-labelledby', 'duty-title');
    ridersSheet(d);
    // A CSS portrait can already be visible while its hidden print source
    // is still lazy. Start decoding on opening the book, ahead of the tap.
    const roll = document.querySelector<HTMLImageElement>('img[data-riders]');
    if (roll) roll.loading = 'eager';
    const ready = roll?.decode().catch(() => {});
    d.innerHTML = pageFrame();
    document.body.append(d);
    const pages = d.querySelector<HTMLElement>('.duty-pages')!;
    const btn = (code: string) => d.querySelector<HTMLButtonElement>('[data-duty="' + code + '"]')!;
    const turn = (id: string) => {
      const item = list.find((t) => t.def.id === id);
      if (!item) return;
      current = item.def.id;
      for (const b of pages.querySelectorAll<HTMLButtonElement>('[data-run]')) {
        const run = list.find((t) => t.def.id === b.dataset.run)!;
        b.setAttribute('aria-pressed', String(run === item));
        b.toggleAttribute('data-aboard', run.leg < item.leg && run.to > item.leg);
      }
      const detail = pages.querySelector<HTMLElement>('.duty-advice')!;
      detail.innerHTML = advice(item, list);
      detail.scrollTop = 0;
    };
    const valid = (to: number) => Number.isSafeInteger(to) && to >= 1 && to <= profile.unlocked;
    const show = (to: number, focus = false) => {
      if (!valid(to)) return;
      night = to;
      list = bookings(to);
      historyOpen = false;
      btn('history').textContent = 'Find night';
      btn('history').setAttribute('aria-expanded', 'false');
      btn('previous').disabled = to === 1;
      btn('next').disabled = to === profile.unlocked;
      d.querySelector('.duty-number b')!.textContent = 'Night ' + night;
      btn('start').textContent = 'Drive night ' + night;
      const best = profile.records.find((t) => t.night === night);
      d.querySelector('.duty-marks')!.textContent = best
        ? `${cash(best.money)} best · ${best.stars} / 5 stars · ${best.streak} perfect in a row`
        : `${profile.stamps.size} of 10 tickets stamped`;
      pages.innerHTML = `<div class="duty-graph">
     <div class="run-head"><b>From each stop</b>${legs()}</div>
     <div class="run-scroll">${rows(list, profile)}</div>
     <div class="run-key"><span>Boarding</span><span>Already aboard</span><span>${icon('check')} Stamped</span></div>
    </div><section class="duty-advice" tabindex="0" aria-live="polite" aria-label="Passenger request"></section>`;
      turn(current || list[0].def.id);
      const picked = d.querySelector<HTMLButtonElement>('[data-run][aria-pressed=true]')!;
      if (focus) picked.focus({ preventScroll: true });
      picked.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    };
    const find = () => {
      historyOpen = true;
      btn('history').textContent = 'Roster';
      btn('history').setAttribute('aria-expanded', 'true');
      pages.innerHTML = history(profile.records, profile.unlocked);
      const input = pages.querySelector('input')!;
      const target = () => (/^\d{1,5}$/.test(input.value) ? Number(input.value) : 0);
      input.oninput = () => {
        btn('go').disabled = !valid(target());
      };
      pages.querySelector('form')!.onsubmit = (e) => {
        e.preventDefault();
        show(target(), true);
      };
      // Leave focus on the tab so that touch does not summon the keyboard
      // in front of the records until the driver actually wants to type.
      btn('history').focus();
    };
    const leave = () => {
      d.close();
      d.onclick = null;
      d.oncancel = null;
      d.replaceChildren();
      d.remove();
      origin.focus({ preventScroll: true });
    };
    d.oncancel = (event) => {
      event.preventDefault();
      leave();
    };
    d.onclick = async (event) => {
      const b = (event.target as Element).closest<HTMLButtonElement>('button');
      if (!b || b.disabled) return;
      if (b.hasAttribute('data-leave')) return leave();
      if (b.dataset.best) return show(Number(b.dataset.best), true);
      if (b.dataset.run) return turn(b.dataset.run);
      switch (b.dataset.duty) {
        case 'previous':
        case 'next':
          show(night + (b.dataset.duty === 'previous' ? -1 : 1));
          if (b.disabled) btn(b.dataset.duty === 'previous' ? 'next' : 'previous').focus();
          break;
        case 'history':
          if (historyOpen) show(night, true);
          else find();
          break;
        case 'print':
          try {
            const which = night,
              selected = list;
            await ready;
            if (d.open && d.contains(b))
              takeHome(`Waypoint - Night ${which}.jpg`, runningCard(which, selected, profile));
          } catch {
            btn('print').textContent = 'Retry';
          }
          break;
        case 'start':
          if (valid(night)) {
            leave();
            drive(night);
          }
          break;
      }
    };
    show(initial);
    d.showModal();
    d.querySelector<HTMLButtonElement>('[data-run][aria-pressed=true]')!.focus({ preventScroll: true });
  }
}
