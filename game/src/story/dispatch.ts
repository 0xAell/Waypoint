import { icon } from '../ui/glyphs';
import { stopArt } from '../ui/woodcuts';
import { bindings } from '../core/bindings';
import { type Route, STOPS } from '../world/route';
import { legDistance } from './transit';
import { lines } from './lines';
import { chapters, type Passage } from './route';
import { request, two } from './buttons';
import './dispatch.css';

const mapStrip = (index: number) => {
  const c = chapters[index];
  const places = Array.from({ length: c.to - c.from + 1 }, (_, i) => (c.from + i) % STOPS.length);
  return `<ol class="call-strip" aria-label="Route to ${c.destination}">${places
    .map(
      (n, i) => `<li style="--sequence:${i}">
    ${stopArt(n)}<i aria-hidden="true"></i>
    <span>${STOPS[n].short}</span></li>`,
    )
    .join('')}</ol>`;
};

export function routeCard(p: Passage, road: Route, index: number, touch: boolean, parked: boolean, seated: boolean) {
  const c = chapters[index];
  const replay = index < p.stage;
  const trip = legDistance(road, index).length;
  const length = trip < 1000 ? Math.round(trip) + ' m' : (trip / 1000).toFixed(2) + ' km';
  const steer = touch ? 'Drive' : bindings.cap('W', 'road');
  const door = touch ? 'Tap Doors' : 'Press ' + bindings.cap('E', 'road');
  const luggage = touch ? 'tap Chase luggage' : 'press ' + bindings.cap('B', 'road');
  const line = replay
    ? `Best so far   ·   ${p.arches[index]}/3 lights   ·   ${p.luggage[index]}/3 cases`
    : lines.nell[c.unlock][0];
  const returnTo = seated ? 'back-seat' : 'walk';
  return `<article class="waybill" aria-labelledby="trip-name">
    <header>
      <div class="run-roundel"><small>LINE</small><b>13</b></div>
      <div><span>${replay ? 'Replay' : 'Trip'} ${two(index + 1)}<i> • </i>${c.stamp}</span>
      <h2 id="trip-name">${c.destination}</h2></div>
      <div class="run-measure"><small>From ${STOPS[c.from].short}</small><strong>${length}</strong></div>
    </header>
    ${mapStrip(index)}
    <p class="driver-note" aria-live="polite">${replay ? '' : '<b>Nell</b>'}${line}</p>
    <div class="twin-fares">
      <button class="wheel-fare" type="button" data-do="road">
        <span>${icon('wheel')} Take the wheel ${icon('right')}</span>
        <small>Hold ${steer} for a guided drive past three amber lights. ${door} at the bay.</small>
      </button>
      <button class="porter-fare" type="button" data-do="ride">
        <span>${icon('case')} Ride along ${icon('right')}</span>
        <small>Let Nell drive. Enjoy the view or ${luggage} to catch three runaway cases.</small>
      </button>
    </div>
    <footer>
      ${request(returnTo, icon('left') + (seated ? 'Row twelve' : 'Stay here'), 'text-link')}
      <span>${parked ? 'Starting this trip ends Free Drive.' : 'Switch seats on the road' + (touch ? '.' : ' with ' + bindings.cap('G', 'road') + '.')}</span>
    </footer>
  </article>`;
}
