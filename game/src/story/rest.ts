import { icon, crest } from '../ui/glyphs';
import type { Passage } from './route';
import { request, two } from './buttons';

export function rest(pass: Passage, location: string, parked: boolean, muted: boolean) {
  const stop = pass.last ? 'After hours' : 'Stop ' + two(pass.stage + 1);
  const item = (id: string, label: string, picture: Parameters<typeof icon>[0]) =>
    request(id, icon(picture) + '<span>' + label + '</span>', 'tea-link');
  const comment = pass.safe
    ? 'Gifts, tickets and finished drives are saved.'
    : 'Storage is unavailable. Export a copy before leaving.';
  return `<section class="tea-break" role="dialog" aria-modal="true" aria-labelledby="break-heading">
    <figure class="tea-cover"></figure>
    <div class="tea-page">
      <div class="tea-line">${crest}<span>${stop} · ${location}</span></div>
      <h2 id="break-heading">On a break</h2>
      <p>${comment}</p>
      ${request('resume', 'Resume ' + icon('arrow'), 'tea-resume')}
      <div class="tea-grid">
      ${item('locker', 'Saved games', 'case')}
      ${item('controls', 'Controls', 'gamepad')}
      ${item('options', 'Options', 'adjust')}
      ${item('mutepause', muted ? 'Unmute' : 'Mute', muted ? 'quiet' : 'sound')}</div>
      <footer>${request('title', 'Main menu', 'tea-home')}
      ${parked ? request('back-cab', icon('wheel') + ' Back to cab', 'tea-cab') : `<span aria-hidden="true">Waypoint &ensp;No. 13</span>`}</footer>
    </div></section>`;
}
export function hangCover(element: HTMLElement) {
  const pic = document.querySelector<HTMLImageElement>('[data-break]');
  if (!pic) return;
  const page = pic.cloneNode() as HTMLImageElement;
  page.loading = 'eager';
  page.hidden = false;
  page.removeAttribute('data-break');
  page.alt = 'Pip is asleep on the back seat at Central, beside a cup of tea.';
  element.querySelector('.tea-cover')!.appendChild(page);
}
