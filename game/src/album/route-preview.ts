import { alignment, services } from '../manhattan/line';
import { skies } from '../manhattan/skies';
import { mark, safe } from './symbols';
import './route-preview.css';

const postcards = import.meta.glob<string>('./departures/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
});
const miles = services.map((s) => (alignment(s).length / 1609.344).toFixed(1));
const format = (h: number) => String(h).padStart(2, '0') + ':00';
const colour = ['#fbd185', '#6bdfc0', '#edab8c'];
const across = [
  ['The Met', 'Fifth Avenue'],
  ['The park wall', 'Fifth Avenue'],
  ['Breuer Building', 'Madison Avenue'],
];
const skyPaths = [
  'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  'M6 14h-.5a4 4 0 0 1-.1-8A6.1 6.1 0 0 1 17 7a3.6 3.6 0 1 1 1.2 7H17M9 12l-2 5m6-5-3 8m7-4-2 5',
  'M21 14a9 9 0 0 1-11-11 9 9 0 1 0 11 11M17 3v6m-3-3h6',
  'M12 2v20m-8-5 16-10M4 7l16 10M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-.7-1-4M17 19l-1-4 4-.7m0-4-4-.7 1-4M4 14l4 .7-1 4',
];
const label = (service: number, sky: number) => services[service].code + '  ·  ' + skies[sky].name;
const skyIcon = (n: number) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.65" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${skyPaths[n]}"/></svg>`;
export type Schedule = { line: number; sky: number };
export const runName = ({ line, sky }: Schedule) => label(line, sky);
const controls = `
<header>
  <div><small>Line 13</small><h1 id="route-preview-title">The Manhattan run</h1></div>
  <button data-run="cancel" aria-label="Close without changing the route" title="Back">${mark('close')}</button>
</header>
<div class="route-layout" tabindex="0" role="region" aria-label="Route, weather and stop list">
<section aria-label="Route and conditions">
  <div class="route-names" role="group" aria-label="Route">
  ${services.map((s, i) => `<button data-line-card="${i}" aria-pressed="false" style="--dye:${colour[i]}"><b>${s.code}</b><span>${safe(s.name)}</span></button>`).join('')}
  </div>
  <div class="route-print"><img alt=""><p class="route-caption"></p></div>
  <div class="route-skies" role="group" aria-label="Time and weather in Manhattan">
  ${skies.map((s, i) => `<button class="route-option" data-sky-card="${i}" aria-pressed="false">${skyIcon(i)}<span>${safe(s.name)}</span><span class="route-times">${format(s.hour)}</span></button>`).join('')}
  </div>
  <p class="route-hint"></p>
</section>
<section class="route-table" aria-label="Stops on one circuit">
  <div class="route-count" aria-live="polite" aria-atomic="true"></div>
  <div class="route-graph"></div>
</section>
</div>
<footer>
  <span class="route-info"></span>
  <button data-run="save"></button>
</footer>`;

function diagram(i: number) {
  const service = services[i];
  const leg = (up: boolean) => {
    const calls = service.calls.filter((s) => s.uptown === up);
    return `<div class="route-leg ${up ? 'north' : 'south'}"><b>${up ? '↑ Madison' : 'Fifth ↓'}</b><ol>${calls.map((stop) => `<li class="route-stop">${safe(stop.name)}</li>`).join('')}</ol></div>`;
  };
  return `<div class="route-turn">${service.north}th St</div><div class="route-legs">${leg(false) + leg(true)}</div><div class="route-turn">${service.south}th St</div>`;
}
export class ServiceCard {
  private readonly el = document.createElement('dialog');
  private edit: Schedule = { line: 0, sky: 2 };
  private back?: HTMLElement;
  private apply?: (selected: Schedule) => void;
  private readOnly = false;
  private get<T extends HTMLElement = HTMLElement>(selector: string) {
    return this.el.querySelector<T>(selector)!;
  }
  constructor() {
    const d = this.el;
    d.className = 'night-route';
    d.setAttribute('aria-labelledby', 'route-preview-title');
    d.innerHTML = controls;
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.hide();
    });
    d.addEventListener('click', (e) => {
      const b = (e.target as Element).closest('button');
      if (!b || b.disabled) return;
      const { run, lineCard, skyCard } = b.dataset;
      if (run) {
        const accept = this.apply;
        this.hide();
        if (run === 'save' && !this.readOnly) accept?.({ ...this.edit });
      } else if (!this.readOnly) {
        if (lineCard !== undefined) this.edit.line = Number(lineCard);
        if (skyCard !== undefined) this.edit.sky = Number(skyCard);
        this.update();
      }
    });
    document.body.append(d);
  }
  show(current: Schedule, locked: boolean, opener: HTMLElement, accept: (next: Schedule) => void) {
    this.edit = { ...current };
    this.back = opener;
    this.readOnly = locked;
    this.apply = accept;
    const d = this.el;
    this.get('.route-hint').textContent = locked
      ? 'The coach stays on this route for the rest of the shift.'
      : 'Choose the weather between songs. Each record has its own sky.';
    this.get('[data-run=save]').textContent = locked ? 'Back' : 'Use this route';
    this.update();
    d.showModal();
    this.get(locked ? '[data-run=save]' : '[data-line-card][aria-pressed=true]').focus({ preventScroll: true });
    d.scrollTop = 0;
    this.get('.route-layout').scrollTop = 0;
  }
  hide() {
    if (!this.el.open) return;
    this.el.close();
    this.back?.focus({ preventScroll: true });
    this.apply = undefined;
    this.back = undefined;
  }
  private update() {
    const { line, sky } = this.edit;
    const city = services[line];
    const d = this.el;
    d.style.setProperty('--route-ink', colour[line]);
    d.querySelectorAll<HTMLButtonElement>('[data-line-card],[data-sky-card]').forEach((b) => {
      const selected =
        b.dataset.lineCard !== undefined ? line === Number(b.dataset.lineCard) : sky === Number(b.dataset.skyCard);
      b.setAttribute('aria-pressed', String(selected));
      b.disabled = this.readOnly;
    });
    const photo = this.get<HTMLImageElement>('.route-print img');
    photo.alt = city.code + ' at ' + across[line][0] + ' · ' + skies[sky].name;
    photo.src = postcards['./departures/' + line + '-' + sky + '.webp'];
    this.get('.route-caption').textContent = across[line].join('  ·  ');
    this.get('.route-count').textContent = city.calls.length + ' stops  ·  ' + miles[line] + ' mi per loop';
    if (this.get('.route-graph').dataset.line !== String(line)) {
      this.get('.route-graph').innerHTML = diagram(line);
      this.get('.route-graph').dataset.line = String(line);
    }
    this.get('.route-info').textContent = city.description;
  }
}
