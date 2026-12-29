import { icon, crest } from '../ui/glyphs';
import type { Passage } from '../story/route';
import { request, primary, secondary, two } from '../story/logbook';
import { ceiling, range, distance, letters, crosswind, type Flight, type Steering } from './courier';
import { Vector3, type PerspectiveCamera } from 'three';
import { clamp, smooth } from '../core/math';
import { bindings } from '../core/bindings';
import { prepareFlight } from './sky';
import './airmail.css';

import { stamp } from './stamps';
import { marks, seconds, type Run } from './ratings';

function record(play: Run | undefined, word: string) {
  if (!play) return '';
  const { score, centres } = marks(play);
  return `<span class="address-score"><i>${word}</i> <b>${score}/13</b><small><span> · ${centres} centre${centres === 1 ? '' : 's'}</span> · ${seconds(play.ticks)}</small></span>`;
}

function departure(p: Passage, i: number) {
  const sent = p.mail[i] >= 0,
    l = letters[i];
  const { solo, glide } = p.sorties[i];
  const summary =
    record(solo, 'Solo') + record(glide, 'Glide') ||
    (sent ? `<span class="address-score"><i>Best</i> <b>${p.mail[i]}/13</b></span>` : '');
  return request(
    'flight:' + i,
    `
    ${stamp(i)}
    <span class="destination">
      <small><em>${two(i + 1)} </em><span>${l.time} · </span>${l.wind}</small>
      <b>${l.place}</b>
      <span>${l.cargo}</span>
    </span>
    <span class="tally">${summary || '<span class="unflown">Awaiting pickup</span>'}</span>
    <span class="send-letter">${sent ? 'Again' : 'Fly'}${icon('right')}</span>
  `,
    'air-ticket',
  );
}
export function office(p: Passage, touch: boolean) {
  prepareFlight(
    Math.max(
      0,
      p.mail.findIndex((n) => n < 0),
    ),
  );
  const delivered = p.mail.filter((n) => n >= 0).length;
  return `<article class="folio airmail dispatch-mail" aria-label="Choose a delivery">
    <div class="post-mast">
      <span class="mini">${crest} Luggage rack · Upper level</span>
      <h2>Alderwick Air Mail</h2>
      <span class="delivered"><b>${delivered}/3</b> delivered</span>
    </div>
    <p>Fly Marigold between the flags to collect stamps. <span>Every letter gets through.</span></p>
    <section class="departures">
      ${letters.map((_, i) => departure(p, i)).join('')}
    </section>
    <div class="mail-footer">
      ${secondary('walk', icon('left') + 'Town')}
      <p>${touch ? 'Drag to steer. Tap Glide to let Marigold take over.' : 'Steer with ' + bindings.cap('WASD', 'flight') + '. Boost with ' + bindings.cap('Space', 'flight') + '. Press ' + bindings.cap('G', 'flight') + ' to glide.'}</p>
    </div>
  </article>`;
}
function series(marks: Flight['marks']) {
  const titles = { centre: 'Dead centre', stamp: 'Stamped', edge: 'Brushed a flag', miss: 'Missed' };
  return `<div class="stamp-line" role="list" aria-label="Flight results">${marks
    .map((hit, i) => {
      const label = `Flag ${i + 1} · ${titles[hit]}`;
      return `<span role="listitem" class="flag-${hit}" title="${label}" aria-label="${label}">${hit === 'centre' ? '★' : hit === 'stamp' ? '✓' : hit === 'edge' ? '∕' : '−'}</span>`;
    })
    .join('')}</div>`;
}
export function reply(p: Passage, f: Flight, personal = false) {
  const l = letters[f.course],
    remaining = p.mail.findIndex((n) => n === -1);
  const run = f.proof;
  const guided = run?.guided ?? f.assist;
  const mode = guided ? 'Glide' : 'Solo';
  const best = p.sorties[f.course][guided ? 'glide' : 'solo'];
  const rank = f.score === 13 ? 'First class' : 'Delivered';
  const now = run && marks(run);
  const row = (name: string, detail: string) => `<span><b>${detail}</b>${name}</span>`;
  return `<article class="folio airmail letter" aria-label="A letter back">
    <div class="post-mast">
      <span class="mini">${crest} ${rank} · ${mode}</span>
      <h2>${l.place}</h2>
    </div>
    <div class="paper-letter">
      <div class="address-print">${stamp(f.course)}<i aria-hidden="true">13</i></div>
      <div>
        <small>Postmarked · ${l.postmark}</small>
        <p>“${l.secret}”</p>
      </div>
    </div>
    <div class="mail-receipt">
      <div class="mail-counts">
        ${row('Stamps', f.score + '/13')}
        ${row('Centres', String(now?.centres ?? 0))}
        ${row('Best chain', String(f.combo))}
        ${run ? row('Time', seconds(run.ticks)) : ''}
      </div>
      ${series(f.marks)}
      <div class="record-label">
        ${personal ? `<strong>New ${mode} best</strong>` : record(best, mode + ' best')}
        <small>Stamps first, then centres, then time.</small>
      </div>
    </div>
    <div class="mail-footer">
      ${request('walk', icon('left') + 'Town', 'town-link')}
      ${secondary('flight:' + f.course, 'Fly again')}
      ${remaining !== -1 ? primary('flight:' + remaining, 'Next letter' + icon('right')) : primary('air', 'All routes')}
    </div>
  </article>`;
}

export function cockpit(f: Flight, touch: boolean) {
  return `<section class="air-speed">
    <div class="air-reckon"><span class="mini">Air mail / ${two(f.course + 1)}</span>
     <span class="air-chrono" title="Time to the final flag"></span>
    </div><h3>${letters[f.course].place}</h3>
    <div class="air-scores"><b>0/13</b><span></span><i><i></i></i></div>
    <div class="air-pips" aria-hidden="true">${'<i></i>'.repeat(13)}</div></section>
    <div class="flight-pad" aria-hidden="true"></div>
    <svg class="air-aim" aria-hidden="true" viewBox="-19 -19 38 38" hidden>
      <path class="cursor" d="M-16 -3V-10H-10M16 -3V-10H10M-16 3V10H-10M16 3V10H10" stroke-width="1.5" stroke-linecap="round" fill="none" stroke="#fff6d6" />
      <path class="course-bearing" d="M9-5 16 0 9 5Z" fill="#ffbe51"/>
      <g stroke="#382a2b" stroke-width="1.1"><rect x="-10.5" y="-6.5" width="21" height="13" rx="1.5" fill="#ffefc7"/>
      <path fill="none" d="M-10 -6L0 1 10 -6M-10 6 -3 0M10 6 3 0"/><circle fill="#c44528" r="2.2"/></g>
    </svg>
    <div class="air-map" aria-label="Air mail guide">
      <svg viewBox="-23 -16 46 32" aria-hidden="true">
        <path d="M-20 0H20M0-13V13" fill="none" stroke="#fff2dc" stroke-opacity=".36" stroke-width=".36" stroke-dasharray="1.3 1.3"/>
        <path d="M-19-10v-2h3M19-10v-2h-3M-19 10v2h3M19 10v2h-3" fill="none" stroke="#fff2dc" stroke-opacity=".47" stroke-width=".35"/>
        <path class="steering-line" fill="none" stroke-width=".48" stroke="#ffca73" stroke-dasharray=".7 .7" />
        <g class="next-pair" stroke-width=".97" stroke-linecap="round" fill="none">
          <path stroke="#6ddbc8" d="M-5 -4v8M-5 -3h-1.3"/>
          <path stroke="#ff9268" d="M5 -4v8M5 -3h1.3"/>
        </g>
        <circle class="trim-target" fill="none" stroke="#fff5cd" stroke-width=".51" r="1.22"/>
        <path class="flying-dot" stroke="#10364a" stroke-width=".43" d="M0-2.21L4 .6L1 .45L0 1.64L-1 .45L-4 .6Z" fill="white"/>
      </svg>
      <div class="air-next"><span></span> <small>to flag</small></div>
      ${
        f.course === 0
          ? ''
          : `<div class="windsock" aria-label="Wind direction">
        <span>Wind</span><i><b></b></i></div>`
      }
    </div>
    <div class="air-keys">${request('air', icon('left') + 'Routes', 'slip')}${request('view', icon('camera') + '<span> View</span>', 'slip')}
    ${request('pilot', 'Glide', 'slip')}${request('rush', 'Boost', 'slip')}</div>
    <aside class="air-hit" role="status"></aside>
    <div class="air-instruct">${touch ? 'Drag to steer' : bindings.text('WASD', 'flight') + ' or drag to steer · ' + bindings.text('Space', 'flight') + ' to boost'}</div>`;
}

const get = (root: Element, s: string) => root.querySelector<HTMLElement>(s)!;
export class Dashboard {
  private controls: HTMLElement;
  private board: HTMLElement;
  private score: HTMLElement;
  private left: HTMLElement;
  private progress: HTMLElement;
  private clock: HTMLElement;
  private wind: HTMLElement | null;
  private pips: HTMLElement[];
  private dot: SVGPathElement;
  private pair: SVGGElement;
  private line: SVGPathElement;
  private trim: SVGCircleElement;
  private rush: HTMLElement;
  private indicator: HTMLElement;
  private response: HTMLElement;
  private pilot: HTMLElement;
  private instruct: HTMLElement;
  private seal: SVGSVGElement;
  private projected = new Vector3();
  private pressed?: { id: number; x: number; y: number; fromX: number; fromY: number };
  private target?: Steering['target'];
  private pressedBoost = false;
  private boostUntil = 0;
  get boost() {
    return this.pressedBoost || this.f.t < this.boostUntil;
  }
  burst() {
    if (!this.f.home) this.boostUntil = this.f.t + 1.65;
  }
  private last = -1;
  private shown = 0;
  private stampTime = -10;
  constructor(
    root: Element,
    readonly f: Flight,
  ) {
    this.seal = root.querySelector<SVGSVGElement>('.air-aim')!;
    this.board = get(root, '.air-speed');
    this.controls = get(root, '.air-keys');
    this.score = get(root, '.air-scores b');
    this.left = get(root, '.air-scores span');
    this.progress = get(root, '.air-scores i i');
    this.clock = get(root, '.air-chrono');
    this.wind = root.querySelector<HTMLElement>('.windsock b');
    bindings.title(get(root, '[data-do="view"]'), 'C', 'flight', 'Change view');
    bindings.title(get(root, '[data-do="air"]'), 'J', 'flight', 'Choose another route');
    bindings.title(get(root, '[data-do="rush"]'), 'Space', 'flight', 'Boost');
    this.pips = [...root.querySelectorAll<HTMLElement>('.air-pips i')];
    this.dot = root.querySelector<SVGPathElement>('.flying-dot')!;
    this.pair = root.querySelector<SVGGElement>('.next-pair')!;
    this.line = root.querySelector<SVGPathElement>('.steering-line')!;
    this.trim = root.querySelector<SVGCircleElement>('.trim-target')!;
    this.indicator = get(root, '.air-next span');
    this.response = get(root, '.air-hit');
    this.instruct = get(root, '.air-instruct');
    this.pilot = get(root, '[data-do="pilot"]');
    get(root, '[data-do="view"]').setAttribute('aria-label', 'Change view');
    const pad = get(root, '.flight-pad');
    pad.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || this.pressed || f.marks.length === 13) return;
      pad.setPointerCapture(e.pointerId);
      this.pressed = { id: e.pointerId, x: e.clientX, y: e.clientY, fromX: f.x, fromY: f.y };
      this.target = { x: f.x, y: f.y };
      f.assist = false;
    });
    pad.addEventListener('pointermove', (e) => {
      const p = this.pressed;
      if (!p || p.id !== e.pointerId) return;
      this.target = {
        x: clamp(p.fromX + ((e.clientX - p.x) * 57) / Math.min(innerWidth, 1024), -range, range),
        y: clamp(p.fromY - ((e.clientY - p.y) * 38) / Math.min(innerHeight, 680), -ceiling, ceiling),
      };
    });
    pad.addEventListener('lostpointercapture', () => {
      this.pressed = undefined;
      this.target = undefined;
    });
    const boost = (this.rush = get(root, '[data-do="rush"]'));
    boost.addEventListener('pointerdown', (e) => {
      boost.setPointerCapture(e.pointerId);
      this.pressedBoost = true;
    });
    boost.addEventListener('lostpointercapture', () => {
      this.pressedBoost = false;
    });
    this.update();
  }
  release() {
    this.pressed = undefined;
    this.target = undefined;
    this.pressedBoost = false;
    this.boostUntil = 0;
  }
  get aim() {
    return this.target;
  }
  private guide(camera: PerspectiveCamera, cap: Vector3) {
    const f = this.f,
      h = f.next,
      aim = this.seal;
    const show = f.s > 4 && !f.assist && f.marks.length < 13 && h.s - f.s > 5.8;
    aim.toggleAttribute('hidden', !show);
    if (!show) return;
    const v = this.projected.set(h.x, h.y, -h.s).project(camera);
    const rx = innerWidth * 0.5,
      ry = innerHeight * 0.5;
    const dx = rx * v.x,
      dy = -ry * v.y;
    const fit = Math.max(1, Math.abs(dx) / (rx * 0.914 - 12), Math.abs(dy) / (ry * 0.79 - 14));
    const a = smooth(5.8, 16.4, h.s - f.s);
    const scale = (0.82 + 0.31 * smooth(70, 20, h.s - f.s)) * Math.min(1, (innerWidth + 150) / 650);
    const clearance = Math.hypot((v.x - cap.x) * rx, (v.y - cap.y) * ry);
    const room = ry * 0.055 + 14 * scale;
    const lift = smooth(room, room + 16 * scale, clearance);
    aim.style.opacity = String(a * 0.939 * lift);
    aim.style.transform = `translate(${dx / fit}px,${dy / fit}px) scale(${scale})`;
    aim.classList.toggle('beyond', fit > 1);
    if (fit > 1) aim.style.setProperty('--bearing', Math.atan2(dy, dx) + 'rad');
  }
  update(camera?: PerspectiveCamera, cap?: Vector3) {
    if (camera && cap) this.guide(camera, cap);
    const f = this.f,
      n = f.marks.length,
      h = f.next;
    if (n !== this.last) {
      this.last = n;
      this.controls.inert = n === 13;
      this.board.classList.toggle('homeward', n === 13);
      this.controls.classList.toggle('landed', n === 13);
      this.score.textContent = f.score + '/13';
      if (n > 0) {
        const m = f.marks[n - 1];
        this.pips[n - 1].dataset.mark = m;
        this.stampTime = f.t;
        this.response.textContent =
          { stamp: 'Stamped', centre: 'Dead centre', edge: 'Brushed a flag', miss: 'Missed' }[m] +
          (f.chain > 1 ? ' × ' + f.chain : '');
        this.response.dataset.hit = m;
      }
      this.pips[n]?.classList.add('approaching');
      this.pips[n - 1]?.classList.remove('approaching');
      this.pair.setAttribute('transform', `translate(${h.x} ${-h.y}) scale(${h.radius / 5.13})`);
    }
    this.response.hidden = f.t - this.stampTime > 1.31;
    this.board.classList.toggle('casting', f.s < 4);
    if (n < 13) this.controls.inert = f.s < 4;
    this.instruct.hidden = f.s < 4 || n > 0 || f.t > 5.94 || f.assist;
    this.pilot.classList.toggle('road', f.assist);
    const label = f.assist ? 'Steer' : 'Glide';
    if (this.pilot.getAttribute('aria-pressed') !== String(f.assist)) {
      this.pilot.setAttribute('aria-pressed', String(f.assist));
      this.pilot.textContent = label;
      bindings.title(this.pilot, 'G', 'flight', f.assist ? 'Take the reins' : 'Let Marigold steer');
    }
    this.dot.setAttribute('transform', `translate(${f.x} ${-f.y}) rotate(${f.bank * -53})`);
    this.rush.classList.toggle('thrust', f.boost > 0.26);
    this.trim.style.display = this.target ? '' : 'none';
    if (this.target) this.trim.setAttribute('transform', `translate(${this.target.x} ${-this.target.y})`);
    const to = this.target ?? h;
    this.line.setAttribute('d', `M${f.x} ${-f.y}L${to.x} ${-to.y}`);
    if (f.t < this.shown) return;
    this.shown = f.t + 0.075;
    this.left.textContent = Math.ceil(distance - f.s) + ' m';
    this.clock.textContent = f.proof ? seconds(f.proof.ticks) : f.t.toFixed(1) + ' s';
    if (this.wind) this.wind.style.transform = `translateX(${((crosswind(f.course, f.t) / 5.32) * 250).toFixed(2)}%)`;
    this.progress.style.transform = 'scaleX(' + f.s / distance + ')';
    this.indicator.textContent = n === 13 ? 'Landing' : Math.ceil(h.s - f.s) + ' m';
  }
}
