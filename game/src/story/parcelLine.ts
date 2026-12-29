import { BackStep, halts, footOffset } from '../inside/backStep';
import type { Interior } from '../inside/town';
import { request, secondary } from './buttons';
import { icon } from '../ui/glyphs';
import type { Effect } from '../core/audio';
import './parcelLine.css';
import { Carrier, board, endpoint, offer } from '../news/carrier';

export const emblem = `<svg width="50" height="38" viewBox="0 0 50 38" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true"><path d="M2 34h46M5 24h36V9l5-4M8 24V11h15v13M16 11v8M26 21h11V5H26zM32 5v6M6 8V5m-4 6h3m0-5-2-2"/><circle cx="13" cy="29" r="4.3"/><circle cx="33" cy="29" r="4.3"/></svg>`;

export function waiting(at: number, stage: number, touch: boolean) {
  const choices = halts
    .map(({ name, hint }, i) =>
      i > stage || i === at
        ? ''
        : request(
            'rail:to' + i,
            `
    <span class="line-numeral">${i + 1}</span><span><b>${name}</b><small>${hint}</small></span>${icon('right')}`,
            'line-choice',
          ),
    )
    .join('');
  return `<section class="rail-pass" aria-label="Back step service">
    <div class="rail-invite">
      <header>${emblem}<div><small>The back step</small><h2>${halts[at].name}</h2></div></header>
      <p>Where shall we drop you?</p>
      <div class="rail-choices">${choices}${offer(at, stage)}</div>
      <div class="waiting-rule"></div>
      <div class="rail-lower">
        <span class="approach-info" role="status">Calling the trolley</span>
        ${request('rail:leave', 'Leave', 'text-link')}
      </div>
    </div>
    ${board(touch)}
    <div class="on-step" hidden>
      <div class="ride-card">${emblem}<div><small>West bank · through service</small>
        <strong role="status"></strong><div class="ride-measure"><div></div></div></div>
      </div>
      <div class="ride-options">
        ${secondary('rail:wave', (touch ? '' : '<kbd>H</kbd> ') + 'Greet')}
        ${secondary('rail:camera', (touch ? '' : '<kbd>C</kbd> ') + 'View')}
        ${secondary('rail:leave', 'Next stop')}
      </div>
    </div>
  </section>`;
}

export class ParcelLine {
  readonly ride;
  private carrier;
  private choose;
  private info;
  private pins;
  private on;
  private actions;
  private where;
  private fill;
  private earlier;
  private previous = '';
  private prior = '';
  constructor(
    private world: Interior,
    host: HTMLElement,
    at: number,
    private fx: (e: Effect, pitch?: number) => void,
  ) {
    const inside = <T extends HTMLElement>(k: string) => host.querySelector<T>(k)!;
    this.carrier = new Carrier(host);
    this.choose = inside('.rail-invite');
    this.on = inside('.on-step');
    this.actions = inside('.ride-options');
    this.info = inside('.approach-info');
    this.where = inside('.ride-card strong');
    this.fill = inside('.ride-measure div');
    this.pins = [...host.querySelectorAll<HTMLButtonElement>('.line-choice')];
    this.earlier = inside<HTMLButtonElement>('.ride-options [data-do="rail:leave"]');
    this.ride = world.backStep = new BackStep(
      world.street.trolleys.find((b) => b.service.side === -1)!.service,
      at,
      world.pass.stage,
      world.driver,
      fx,
    );
    this.render();
  }
  private render() {
    const r = this.ride;
    this.carrier.update(r);
    this.choose.hidden = !r.requesting;
    this.actions.hidden = !r.moving;
    this.on.hidden = r.requesting || r.next === -1 || !!r.paper;
    if (r.requesting) {
      const pickup = Math.round(Math.abs(halts[r.start].z + footOffset - r.car.z));
      const msg = r.car.dwell
        ? 'Finishing a delivery'
        : pickup > 1
          ? 'Trolley · ' + pickup + ' m away'
          : r.phase === 'choose'
            ? 'Step aboard'
            : 'Setting the step';
      const place = r.paper && !r.car.dwell && pickup <= 4 ? 'Watch for the gold flag' : msg;
      if (place !== this.previous) this.info.textContent = this.previous = place;
    } else if (r.next >= 0) {
      const alight = r.phase === 'land' || r.phase === 'braking' || r.phase === 'close' || r.done;
      const msg = (alight ? 'Arriving at ' : 'To ') + halts[r.next].name;
      if (msg !== this.prior) this.where.textContent = this.prior = msg;
      this.fill.style.transform = 'scaleX(' + r.progress.toFixed(3) + ')';
      this.earlier.hidden = !r.mayStop;
    }
  }
  update(dt: number, reduced: boolean) {
    this.world.update(dt, reduced);
    this.render();
  }
  act(value: string) {
    const r = this.ride;
    if (value === 'leave') r.cancel();
    else if ((value.startsWith('to') || value === 'paper') && r.requesting) {
      const paper = value === 'paper';
      r.send(paper ? endpoint(r.start, r.stage) : Number(value.slice(2)), paper);
      for (const pin of this.pins)
        pin.setAttribute('aria-pressed', String(pin.dataset.do === (r.paper ? 'rail:paper' : 'rail:to' + r.next)));
    } else if (r.paper) {
      if (value === 'throw' && r.phase === 'ride') r.paper.send();
    } else if (value === 'wave' && r.moving) r.greet();
    else if (value === 'camera' && r.moving) {
      r.lens = (r.lens + 1) % 3;
      this.world.snap = true;
      this.fx('switch');
    }
    this.render();
  }
  key(code: string) {
    const r = this.ride;
    if (code === 'Escape') return this.act('leave');
    if (r.requesting) {
      if (code === 'KeyF') this.act('paper');
      if (/^Digit[1-4]$/.test(code)) this.act('to' + (Number(code.slice(5)) - 1));
      if ((code === 'KeyE' || code === 'Space' || code === 'Enter') && r.next === -1) this.pins[0]?.click();
    } else if (r.paper) {
      if (['Space', 'Enter', 'KeyE', 'KeyH', 'KeyF'].includes(code)) this.act('throw');
    } else if (code === 'KeyH') this.act('wave');
    else if (code === 'KeyC' || code === 'Space' || code === 'KeyE') this.act('camera');
  }
  release() {
    this.ride.release();
    this.world.backStep = undefined;
    this.world.yaw = -1.42;
    this.world.pitch = 0.12;
    this.world.snap = true;
  }
}
