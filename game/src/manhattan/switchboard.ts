import type { Duty } from './duty';
import { lamps, ventilation, wipers } from './operation';
import { bindings } from '../core/bindings';
import './switchboard.css';

function key(command: string, digit: string, name: string, desc: string) {
  return `<button data-city="${command}" title="${desc}" aria-label="${desc}">${digit ? `<kbd>${digit}</kbd>` : ''}<span>${name}</span></button>`;
}
const gauge = (id: string, label: string) => `<span class="sb-gauge">${label} <b data-read="${id}"></b><i></i></span>`;
const field = (id: string, label: string) => `<span>${label} <b data-read="${id}"></b></span>`;
export const openDesk = `<button data-city="desk" aria-label="Driver panel" aria-controls="ms-circuit" title="Driver panel · 0"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 18a10 10 0 1 1 18 0H3ZM12 13l4-5M5 13h1M8 8l1 1m10 4h-1"/><circle cx="12" cy="14" r="1"/></g></svg><span>Cab</span></button>`;
export const board = `<section id="ms-circuit" class="ms-circuit ms-dark" aria-label="Driver panel" hidden>
<header><strong>Air supply</strong> <span>PSI</span><b data-read="rpm"></b></header>
<div class="sb-display">
 <div class="sb-row">${gauge('front', 'Front') + gauge('rear', 'Rear') + gauge('apply', 'Brake')}</div>
 <div class="sb-data">${field('temp', 'Discs') + field('grade', 'Grade') + field('weight', 'Load') + field('litres', 'Trip') + field('used', 'Fuel') + field('air', 'Cab') + field('steerKg', 'Steer') + field('driveKg', 'Drive')}</div>
</div>
<div class="sb-start sb-row">
 ${key('starter', '3', 'Start', 'Start or stop engine') + key('brakeTest', '', 'Test brake', 'Press and release service brake') + key('panelPark', 'T', 'Park', 'Parking brake')}
</div>
<div class="sb-switch sb-row">
 ${key('selectR', '4', 'R', 'Reverse') + key('selectN', '5', 'N', 'Neutral') + key('selectD', '6', 'D', 'Drive')}
</div>
<div class="sb-boarding sb-row">
 ${key('knee', '7', 'Kneel', 'Lower or raise suspension') + key('ramp', '8', 'Plate', 'Extend or stow front plate') + key('retard', '9', 'Coast', 'Retarder intensity')}
</div>
<div class="sb-extra sb-valves">
 ${key('frontDoor', '•', 'Front door', 'Open or close front door') + key('rearDoor', '•', 'Rear door', 'Open or close rear door')}
</div>
<div class="sb-extra">
 ${key('wiper', '', 'Wipers', 'Wiper speed') + key('beam', '', 'Lights', 'Headlights') + key('vent', '', 'Cab air', 'Heat and ventilation') + key('hazards', '', 'Hazards', 'Hazard lights')}
</div>
<div class="sb-look"><button data-city="switches" title="Look at controls · −">Switches</button><button data-city="column" title="Examine wheel at a stand">Wheel</button><button data-city="selector" title="Look at transmission · =">Ignition</button></div>
</section>`;

export class Switchboard {
  private buttons = new Map<string, HTMLButtonElement>();
  private meters = new Map<string, HTMLElement>();
  private toggle;
  private board;
  constructor(private road: HTMLElement) {
    this.board = road.querySelector<HTMLElement>('.ms-circuit')!;
    this.toggle = road.querySelector<HTMLButtonElement>('[data-city=desk]')!;
    for (const o of this.board.querySelectorAll<HTMLButtonElement>('button')) this.buttons.set(o.dataset.city!, o);
    for (const o of this.board.querySelectorAll<HTMLElement>('[data-read]')) this.meters.set(o.dataset.read!, o);
  }
  private button(id: string, name: string, lit: boolean, ready = false) {
    const el = this.buttons.get(id)!,
      label = el.lastElementChild!;
    if (name && label.textContent !== name) label.textContent = name;
    if (el.getAttribute('aria-pressed') !== String(lit)) el.setAttribute('aria-pressed', String(lit));
    el.classList.toggle('ready', ready);
  }
  private set(id: string, label: string, pct?: number, warning = false) {
    const o = this.meters.get(id)!;
    if (o.textContent !== label) o.textContent = label;
    if (pct !== undefined) o.parentElement!.style.setProperty('--charge', Math.round(pct * 100) + '%');
    o.parentElement!.classList.toggle('low', warning);
  }
  update(d: Duty) {
    const op = d.operation,
      m = d.gear,
      live = !d.relief.operating,
      open = op.panel && live;
    this.toggle.hidden = !live;
    this.toggle.setAttribute('aria-expanded', String(open));
    this.toggle.setAttribute('aria-pressed', String(open));
    this.road.classList.toggle('open-desk', open);
    this.board.hidden = !open;
    if (!open) return;
    this.board.classList.toggle('quick', !op.detailed);
    this.set('rpm', Math.round(m.rpm) + ' RPM');
    this.set('front', Math.round(m.psi).toString(), m.psi / 125, m.psi < 76);
    this.set('rear', Math.round(m.rearPsi).toString(), m.rearPsi / 125, m.rearPsi < 76);
    this.set('apply', Math.round(m.cylinder).toString(), m.cylinder / 90);
    this.set('temp', Math.round(m.brakeC) + '°C', undefined, m.brakeC >= 245);
    this.set('grade', (100 * Math.tan(d.bus.pitch)).toFixed(1) + '%');
    this.set('weight', (d.bus.mass / 1000).toFixed(1) + ' t');
    this.set('steerKg', (d.bus.frontKg/1000).toFixed(2)+' t');
    this.set('driveKg', ((d.bus.mass-d.bus.frontKg)/1000).toFixed(2)+' t');
    this.set('litres', m.litres.toFixed(2) + ' L');
    this.set('used', m.lph.toFixed(1) + ' L/h');
    this.set('air', Math.round(op.saloon) + '°C');
    this.button('starter', op.cranking ? 'Starting' : m.engine ? 'Stop' : 'Start', m.engine, !op.cranking && !m.engine);
    this.button(
      'brakeTest',
      op.checked ? 'Checked' : op.test ? 'Testing' : 'Test brake',
      op.checked,
      !op.checked && m.engine,
    );
    this.buttons.get('brakeTest')!.disabled = op.checked || !m.engine || op.test > 0;
    this.button('panelPark', '', d.setBrake, d.setBrake && m.range === 'D');
    for (const c of ['R', 'N', 'D'])
      this.button('select' + c, '', m.range === c, c === 'D' && d.status === 'approach' && m.range === 'N' && m.engine);
    const w=d.model.stepwells;
    const level = d.status === 'loading' && op.access && w.front > 0.99;
    for (const side of ['front', 'rear'] as const) {
      const id = side + 'Door', button = this.buttons.get(id)!;
      const key = bindings.name(side === 'front' ? 'Semicolon' : 'Quote');
      if (button.firstElementChild!.textContent !== key) button.firstElementChild!.textContent = key;
      const on=side==='front'?w.frontTarget:w.rearTarget;
      const title=side==='front'?'Front':'Rear';
      const state=on?w[side]===1?'open':'opening':w[side]?'closing':'closed';
      this.button(id,title+' door',!!on,d.lockedStep===side);
      const hint=title+' door · '+state+(d.lockedStep===side?' · requested':'');
      if (button.title!==hint) button.title=button.ariaLabel=hint;
    }
    this.button(
      'knee',
      op.down ? 'Raise' : 'Kneel',
      op.down,
      level && ((!op.down && !op.ready) || (op.down && !op.ramp && op.stepClear)),
    );
    this.button(
      'ramp',
      op.extended ? 'Stow' : 'Plate',
      op.extended,
      level && d.bus.kneel === 1 && ((!op.ready && !op.extended) || (op.stepClear && op.extended)),
    );
    this.button('retard', ['Coast', 'Ret 1', 'Ret 2'][m.retarder], m.retarder > 0);
    this.button('wiper', 'Wipe · ' + ['Off', 'Auto', 'Int', 'Fast'][op.wiper], op.wiper > 1);
    this.button('vent', 'Air · ' + ventilation[op.mode], op.mode !== 0, op.air.film > 0.33 && !op.air.demand);
    const vent = this.buttons.get('vent')!;
    vent.title = vent.ariaLabel =
      'Air · ' +
      ventilation[op.mode] +
      ' · ' +
      Math.round(op.air.wet * 100) +
      '% RH · Glass ' +
      Math.round(op.air.pane) +
      '°C · Demist with period';
    this.button('beam', 'Lamp · ' + lamps[op.beam], op.beam !== 0 && op.beam !== 3);
    this.button('hazards', 'Hazards', op.hazards);
    this.buttons.get('wiper')!.ariaLabel = 'Wipers · ' + wipers[op.wiper];
    this.buttons.get('hazards')!.classList.toggle('hazard', op.hazard);
  }
}
