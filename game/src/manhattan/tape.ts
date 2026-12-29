import type { RecordCard } from './duty';
import { driverName, readTape, trip, validRibbon, who, type Ribbon } from './recorder';
import { validMeasure } from './meter';
import { fromRecord, serviceName } from './patterns';
import { button, distance, duration } from './sheet';
import { isChoice } from '../voyage/events';
import type { Choice } from '../voyage/events';
import './tape.css';
import { stamps } from './memento';

type Series = ReturnType<typeof readTape>;
const mix = ['', 'You', 'Aids', 'You + aids', 'March', 'Handover', 'Handover', 'Handover'];
const colours = ['#bec8c3', '#d59243', '#346285', '#346285', '#00766f', '#00766f', '#00766f', '#00766f'];

export function mayRepeat(q: RecordCard): q is RecordCard & { ticket: Choice; rest: boolean; manual: boolean } {
  return (
    Number.isInteger(q.seed) &&
    q.seed >= 0 &&
    q.seed <= 2147483647 &&
    isChoice(q.ticket) &&
    !!fromRecord(q) &&
    typeof q.rest === 'boolean' &&
    typeof q.manual === 'boolean'
  );
}

function plot(a: Series) {
  const width = 900,
    height = 234,
    pad = 3;
  const row = (n: number) => pad + height - n * 7.2;
  const span = width / a.length;
  const x = (i: number) => Number((span * i).toFixed(2));
  const y = (n: number) => Number(n.toFixed(2));
  const curve = (f: (point: Series[number]) => number) =>
    a.map((v, i) => (i ? 'L' : 'M') + x(i + 0.5) + ' ' + y(f(v))).join('');
  const speed = curve((p) => row(p.speed));
  const gas = curve((p) => 337 - p.gas * 0.83);
  const brake = curve((p) => 337 - p.brake * 0.83);
  const posted = a.map((p, i) => (i ? 'V' : 'M0 ') + row(p.limit ?? 25) + 'H' + x(i + 1)).join('');
  const grid = [0, 10, 20, 30].map((n) => `<path d="M0 ${row(n)}H900" stroke="#496168" stroke-width="1.1"/>`).join('');
  const drivers = a
    .map((v, i) => `<rect x="${x(i)}" y="347" width="${span + 0.6}" height="12" fill="${colours[v.driver]}"/>`)
    .join('');
  return `<svg viewBox="0 0 900 360" aria-hidden="true" preserveAspectRatio="none">
    <path d="M0 241H900V341H0Z" fill="#091e28"/>
    <path d="M0 4V340M150 4V340M300 4V340M450 4V340M600 4V340M750 4V340M900 4V340" stroke="#30515c"/>
    ${grid}
    <path d="${posted}" fill="none" stroke="#f8c15f" stroke-width="2.4" stroke-dasharray="7 5"/>
    <path d="${speed}L${x(a.length - 0.5)} 237H${x(0.5)}Z" fill="#50cfd7" opacity=".12"/>
    <path d="${speed}" fill="none" stroke="#7cf3e5" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="${gas}L${x(a.length - 0.5)} 337H${x(0.5)}Z" fill="#bee491" opacity=".26"/>
    <path d="${gas}" fill="none" stroke="#bee491" stroke-width="3"/>
    <path d="${brake}" fill="none" stroke="#ff9168" stroke-width="3.8"/>
    ${drivers}
   </svg>`;
}
function good(v: Ribbon | undefined): v is Ribbon {
  return !!v && validRibbon(v) && !!v.tape;
}
export function chart(q: RecordCard, finished: boolean, preferred?: number) {
  const line = fromRecord(q)!;
  const take = q.detail!;
  const rows = take
    .map((v, i) => (i > 0 && v?.meter && validMeasure(v.meter) && good(v.meter.road) ? i : 0))
    .filter(Boolean);
  const j = preferred && rows.includes(preferred) ? preferred : rows.at(-1)!;
  const stop = take[j],
    m = stop.meter!,
    r = m.road!,
    samples = readTape(r);
  const title = line.calls[j % line.calls.length].name,
    from = line.calls[j - 1].name;
  const { metres, driver, total } = trip(q);
  const roll = driver === 'legacy' ? 'Earlier service' : driverName(driver);
  const curve = rows.map((i) => button('leg-' + i, String(i), undefined, '', j === i)).join('');
  const load = stop.clear ? 'No request' : stop.miss ? 'Passed' : m.board + ' on · ' + m.exit + ' off';
  const miles = metres.map((n) => distance(n));
  const text = `<section class="ms-card tg-card">
  <header><span>${line.code}${line.pattern ? ' · ' + serviceName[line.pattern] : ''} <i>/</i> Driving record</span>${button('trace-back', 'Back', 'exit')}</header>
  <section class="tg-main">
    <div class="tg-heading"><div><h2>${title}</h2><p>From ${from} · ${duration(r.seconds)} · ${load}</p></div>
     <strong>${driverName(who(r))}<span>Leg ${j} / ${line.calls.length}</span></strong>
    </div>
    <div class="tg-display">
      <div class="tg-keys"><span>Speed</span><span>Accelerator</span><span>Brake</span><b>${samples.some((p) => p.limit === 15) ? '15 / 25' : '25'} mph</b></div>
      <div class="tg-plot">
        <div class="tg-axis">${[30, 20, 10, 0].map((n) => `<span style="top:${(237 - n * 7.2) / 3.6}%">${n}</span>`).join('')}<span style="top:79%">%</span></div>
        <div class="tg-screen">${plot(samples)}<u></u><input aria-label="Inspect interval" type="range" min="0" max="${samples.length - 1}" value="0"></div>
      </div>
      <output class="tg-values"></output>
    </div>
    <div class="tg-control" aria-label="Recorded legs">${curve}</div>
    <div class="tg-strip">
     <div><b>${roll}</b><span>${distance(total)} recorded</span></div>
     <div><b>${miles[0]}</b><span>Full control</span></div>
     <div><b>${miles[1]}</b><span>With aids</span></div>
     <div><b>${miles[2]}</b><span>Mr. March</span></div>
    </div>
    <p class="tg-foot">${samples.some((p) => p.limit === 15) ? 'Amber shows the lowest posted limit in each interval. ' : ''}Read peaks every ${r.step} s. Brake shows service pressure. Top speed ${m.mph} mph${m.mph > 31.5 ? ' (chart capped at 31.5 mph)' : ''}.</p>
    ${stamps(q)}${finished && mayRepeat(q) && Number.isFinite(q.start)?`<div class="gt-save"><span>Souvenir ticket · 7½ × 3 in</span>${button('memento','Save ticket','export')}</div>`:''}
    ${finished && mayRepeat(q) ? `<div class="tg-again"><span>Same passengers and conditions, from the first stop. Uses current driving aids.</span>${button('repeat', 'Drive again', 'arrow', 'ms-yes')}</div>` : ''}
  </section></section>`;
  return { text, bind: (panel: HTMLElement) => inspect(panel, samples, r) };
}

function inspect(panel: HTMLElement, samples: Series, r: Ribbon) {
  const range = panel.querySelector<HTMLInputElement>('.tg-screen input')!;
  const cursor = panel.querySelector<HTMLElement>('.tg-screen u')!;
  const out = panel.querySelector<HTMLOutputElement>('.tg-values')!;
  function seek(i: number) {
    const { speed, gas, brake, driver, limit } = samples[i];
    const readout = panel.querySelector('.tg-keys b');
    if (readout) readout.textContent = (limit ?? 25) + ' mph';
    const t = Math.min(r.seconds, (i + 1) * r.step);
    const items = [t.toFixed(1) + 's', speed.toFixed(1) + ' mph', gas + '%', brake + '%', mix[driver]];
    cursor.style.left = ((i + 0.5) / samples.length) * 100 + '%';
    range.value = String(i);
    range.setAttribute(
      'aria-valuetext',
      items[0] +
        ', ' +
        items[1] +
        ', ' +
        items[2] +
        ' power, ' +
        items[3] +
        ' brake, ' +
        items[4] +
        ', limit ' +
        (limit ?? 25) +
        ' mph',
    );
    out.innerHTML = items.map((n) => '<span>' + n + '</span>').join('');
  }
  range.addEventListener('input', () => seek(range.valueAsNumber));
  range.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const b = range.getBoundingClientRect();
    seek(Math.max(0, Math.min(samples.length - 1, Math.floor(((e.clientX - b.x) / b.width) * samples.length))));
  });
  range.addEventListener('keydown', (e) => {
    if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End') e.stopPropagation();
  });
  seek(samples.reduce((a, v, i) => (samples[a].brake < v.brake ? i : a), 0));
}
