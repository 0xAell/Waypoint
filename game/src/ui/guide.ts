import { handbook, wireHandbook } from './handbook';
import { map, wireMap } from './turnsheet';
import { stamps, wireCabinet } from './riderbook';
import type { Game } from '../game';
import type { Setting } from '../core/profile';
import { crest, icon } from './glyphs';

const options: [Setting, string, string][] = [
  ['assist', 'Steering assist', 'Follows the lane and aims for each bay. Steer to take over.'],
  ['touch', 'On-screen controls', 'Drive with touch pedals and direction buttons.'],
  ['muted', 'Mute all sound', 'Silence the bus, the radio and the announcements.'],
  ['radio', 'Music', 'The cab radio, the clarinet in the arcade and Marigold’s flying music.'],
  ['voices', 'Cast voices', 'Spoken stories and passenger reactions. Captions stay on.'],
  ['announce', 'Stop announcements', 'Hear Nell call the next stop on the road.'],
  ['reduced', 'Reduced motion', 'Disable camera shake, flashes and menu movement.'],
  ['rain', 'Rain', 'Wet streets, lower tyre grip and longer braking distances. Turn off for a dry road.'],
  ['eco', 'Performance mode', 'Simpler lighting and lower resolution for slower devices.'],
];

const tabs = [
  ['Handbook', 'Help'],
  ['Route map', 'Map'],
  ['Passengers', 'Riders'],
  ['Settings', 'Setup'],
] as const;
export function guide(
  host: HTMLElement,
  g: Game,
  paused: boolean,
  close: () => void,
  toggle: (key: Setting) => void,
  controls: (origin?: HTMLElement) => void,
  access: (origin?: HTMLElement) => void,
  initial?: number,
  rider?: string,
) {
  host.className = 'screen guide on';
  const mission = g.tour ? 'story' : g.freeDrive ? 'road' : 'night';
  const label = paused
    ? g.tour
      ? 'Dispatch paused'
      : g.freeDrive
        ? 'Free drive paused'
        : 'Shift paused'
    : 'Driver’s guide';
  const copy = !paused
    ? 'Manhattan · Alderwick'
    : g.tour
      ? 'Trip ' + (g.tour.stage + 1) + ' of 3'
      : g.freeDrive
        ? 'Free drive'
        : 'Night ' + g.night + ' · $' + g.money;
  host.innerHTML = `<section class="book" role="dialog" aria-modal="true" aria-label="Driver’s guide">
    <header>${crest}<div><small>Line 13</small><h2>${label}</h2></div>
      <button class="round close" aria-label="Close guide">${icon('exit')}</button></header>
    <nav aria-label="Guide sections">${tabs.map(([tab, short], i) => `<button data-tab="${i}" aria-label="${tab}"><span>${tab}</span><small>${short}</small></button>`).join('')}</nav>
    <div class="book-page" tabindex="0"></div>
    <footer><span>${copy}</span>${paused ? `<button class="text-link reset">${g.tour ? 'Reposition' : g.freeDrive ? 'Repair bus' : 'Back to road'}</button><button class="text-link retry">Restart</button><button class="text-link home">Main menu</button>` : ''}
      <button class="btn primary resume">${paused ? 'Resume' : 'Back'} ${icon('arrow')}</button></footer>
    </section>`;
  const button = (cls: string) => host.querySelector<HTMLButtonElement>('.' + cls)!;
  const page = host.querySelector<HTMLElement>('.book-page')!;
  const settings = () =>
    `<button class="setting" type="button" data-controls><span><b>Controls</b><small>Remap keys, test a gamepad and adjust the camera</small></span>${icon('gamepad')}</button>` +
    `<button type="button" class="setting" data-access><span><b>Reading, gameplay & sound</b><small>Volume levels, subtitle size, reading pace and high contrast</small></span>${icon('adjust')}</button>` +
    options
      .map(
        ([
          key,
          label,
          hint,
        ]) => `<button class="setting" data-setting="${key}" aria-pressed="${g.profile.settings[key]}">
    <span><b>${label}</b><small>${hint}</small></span><i></i></button>`,
      )
      .join('');
  const menu = host.querySelectorAll<HTMLButtonElement>('[data-tab]');
  const show = (index: number) => {
    for (const [i, b] of menu.entries()) b.setAttribute('aria-pressed', String(i === index));
    page.dataset.leaf = String(index);
    page.innerHTML = [
      () => handbook(paused ? mission : 'city', g.profile.settings.touch),
      () => map(g, paused),
      () => stamps(g, rider),
      settings,
    ][index]();
    page.scrollTop = 0;
    if (index === 0) wireHandbook(page, g.profile.settings.touch, controls);
    if (index === 1) wireMap(page, g, paused);
    if (index === 2) wireCabinet(page, g);
    if (index === 3)
      page.querySelectorAll<HTMLButtonElement>('[data-controls]').forEach((b) => (b.onclick = () => controls(b)));
    page.querySelectorAll<HTMLButtonElement>('[data-access]').forEach((b) => (b.onclick = () => access(b)));
    page.querySelectorAll<HTMLButtonElement>('[data-setting]').forEach((b) => {
      b.onclick = () => {
        const key = b.dataset.setting as Setting;
        toggle(key);
        b.setAttribute('aria-pressed', String(g.profile.settings[key]));
      };
    });
  };
  menu.forEach((b, index) => {
    b.onclick = () => show(index);
  });
  button('close').onclick = button('resume').onclick = close;
  if (paused) {
    const confirm = (name: string, go: () => void) => {
      button(name).onclick = () => {
        if (g.freeDrive) {
          go();
          return;
        }
        page.scrollTop = 0;
        page.innerHTML = `<div class="confirmation"><h3>Leave this shift?</h3><p>Only completed shifts are saved.</p><button class="btn primary">Yes, ${name === 'home' ? 'return to menu' : 'restart'}</button> <button class="btn secondary">Cancel</button></div>`;
        button('confirmation .primary').onclick = go;
        button('confirmation .secondary').onclick = () => show(1);
        button('confirmation .secondary').focus();
      };
    };
    confirm('retry', () => g.restart());
    confirm('home', () => g.showTitle());
    button('reset').disabled = g.phase === 'open';
    button('reset').onclick = () => {
      close();
      g.resetBus();
    };
  }
  show(initial ?? (paused ? 1 : 0));
  button('resume').focus({ preventScroll: true });
}
