import { mark, safe } from '../album/symbols';
import { albumNumber } from '../album/directory';
import { sideFor, sides } from '../album/sequence';
import { byNumber, musicTitle } from './radio';
import { printAt, type FrameSet } from './plates';
import { lineMark } from './terminus';
import './liner.css';

const noteUrl = (n: number) =>
  'https://github.com/0xAell/Waypoint/blob/main/docs/listening-notes.md#song-' + albumNumber(n);
const outbound = (address: string | undefined, label: string) => {
  if (!address) return '';
  const { protocol, hostname } = new URL(address);
  if (protocol !== 'https:' || !['www.youtube.com', 'github.com'].includes(hostname)) return '';
  return `<a href="${safe(address)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${label}<span aria-hidden="true">↗</span></a>`;
};

/** Every destination has a physical sleeve. The outside links are opt-in.
 * Sound, portrait photography and the letter reader all work offline. */
export class LinerNotes {
  private el = document.createElement('dialog');
  constructor() {
    this.el.className = 'wpt-liner';
    this.el.setAttribute('aria-labelledby', 'wpt-source-title');
    document.body.append(this.el);
    this.el.addEventListener('keydown', (e) => e.stopPropagation());
  }
  hide() {
    this.el.close();
  }
  show(n: number, reading: boolean, guest: string | undefined, local: () => void) {
    const r = byNumber.get(n);
    if (!r || this.el.open) return;
    const d = this.el;
    const pictures: [FrameSet, string][] = [
      ['Views', 'Window'],
      ['Street', 'Pavement'],
    ];
    if (guest) pictures.push(['Visitors', guest], ['Keepsakes', 'Keepsake']);
    d.innerHTML = `<div class="wpt-artbook">
      <header>${lineMark} <span>Songs Between Stops</span><button type="button" data-leave aria-label="Close sleeve">${mark('exit')}</button></header>
      <div class="wpt-contact">
        <section class="wpt-lens">
          <figure><img alt="" /><figcaption></figcaption></figure>
          <div class="wpt-tabs" role="group" aria-label="Field photographs">${pictures.map(([key, title]) => `<button type="button" data-pic="${key}">${safe(title)}</button>`).join('')}</div>
        </section>
        <section class="wpt-notes">
          <small>${albumNumber(n)} &nbsp; / &nbsp; ${safe(sides[sideFor(n)].name)}</small>
          <h2 id="wpt-source-title">${safe(r.place)}</h2>
          <h3>${reading ? 'On the bus' : 'On the turntable'}</h3>
          ${reading ? `<p>Evelyn’s letter &nbsp;·&nbsp; Original score</p><p class="wpt-score">${safe(musicTitle(r))}</p>` : `<p>${safe(r.titleEn)} &nbsp;·&nbsp; ${safe(r.artist)}</p>`}
          <h3>From the Waypoint collection</h3>
          <p lang="en">${safe(r.titleEn)}</p>
          <p class="wpt-song">${safe(r.artist)}${r.title === r.titleEn ? '' : ' · ' + safe(r.title)}</p>
          <nav aria-label="Open outside the game">${outbound(r.film, 'Lyric film') + outbound(r.recording, 'Recording') + outbound(noteUrl(n), 'Notes')}</nav>
          <button class="wpt-local" type="button" data-local>${mark('add')}Pair my own files</button>
          <p class="wpt-caption">Use your audio and English subtitles on this device. No upload.</p>
        </section>
      </div>
    </div>`;
    const controls = Array.from(d.querySelectorAll<HTMLButtonElement>('[data-pic]'));
    const img = d.querySelector('img')!;
    const label = d.querySelector('figcaption')!;
    const choose = (i: number) => {
      controls.forEach((b, k) => b.setAttribute('aria-pressed', String(i === k)));
      const [kind, alt] = pictures[i];
      img.alt = alt + ' · ' + r.place;
      img.src = printAt(n, kind);
      label.textContent = 'PL. ' + String(i + 1).padStart(2, '0') + '   /   ' + alt;
    };
    d.querySelector<HTMLButtonElement>('[data-leave]')!.onclick = () => this.hide();
    d.querySelector<HTMLButtonElement>('[data-local]')!.onclick = () => {
      this.hide();
      local();
    };
    controls.forEach((b, i) => {
      b.onclick = () => choose(i);
      b.onkeydown = (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const index = (i + (e.key === 'ArrowRight' ? 1 : -1) + controls.length) % controls.length;
        choose(index);
        controls[index].focus();
      };
    });
    choose(0);
    d.showModal();
    d.scrollTop = 0;
  }
}
