import { mark } from '../album/symbols';
import letters from '../album/letters.json';
import { albumNumber } from '../album/directory';
import { sideFor, sides } from '../album/sequence';
import { byNumber, musicTitle } from './radio';
import { printAt, type FrameSet } from './plates';
import { lineMark } from './terminus';
import './liner.css';

const mail: Record<number, readonly string[]> = letters;
const noteUrl = (n: number) =>
  'https://github.com/0xAell/Waypoint/blob/main/docs/listening-notes.md#song-' + albumNumber(n);
const outbound = (nav: HTMLElement, address: string | undefined, label: string) => {
  if (!address) return;
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return;
  if (url.hostname !== 'www.youtube.com' && url.hostname !== 'github.com') return;
  const link = document.createElement('a');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.referrerPolicy = 'no-referrer';
  const arrow = document.createElement('span');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '↗';
  link.append(label, arrow);
  nav.append(link);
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
  dispose() {
    this.hide();
    this.el.remove();
  }
  show(n: number, reading: boolean, guest: string | undefined, local?: () => void) {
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
          <div class="wpt-tabs" role="group" aria-label="Field photographs"></div>
        </section>
        <section class="wpt-notes">
          <small></small>
          <h2 id="wpt-source-title"></h2>
          ${reading ? '<h3>On the bus</h3><p>Evelyn’s letter &nbsp;·&nbsp; Original score</p><p class="wpt-score"></p>' : ''}
          <h3>${reading ? 'From the Waypoint collection' : 'On the bus stereo'}</h3>
          <p lang="en"></p>
          <p class="wpt-song"></p>
          <nav aria-label="Open outside the game"></nav>
          <details class="wpt-letter"><summary>Evelyn’s letter</summary><div></div></details>
          ${local ? '<button class="wpt-local" type="button" data-local>'+mark('add')+'Pair my own files</button><p class="wpt-caption">Use your audio and English subtitles on this device. No upload.</p>' : ''}
        </section>
      </div>
    </div>`;
    const notes = d.querySelector('.wpt-notes')!;
    notes.querySelector('small')!.textContent = albumNumber(n) + ' \u00a0 / \u00a0 ' + sides[sideFor(n)].name;
    notes.querySelector('h2')!.textContent = r.place;
    if (reading) notes.querySelector('.wpt-score')!.textContent = musicTitle(r);
    const letter = notes.querySelector('.wpt-letter div')!;
    for (const line of mail[n] ?? []) {
      const paragraph = document.createElement('p');
      paragraph.textContent = line;
      letter.append(paragraph);
    }
    notes.querySelector('p[lang]')!.textContent = r.titleEn;
    notes.querySelector('.wpt-song')!.textContent = r.artist + (r.title === r.titleEn ? '' : ' · ' + r.title);
    const nav = notes.querySelector('nav')!;
    outbound(nav, r.film, 'Lyric film');
    outbound(nav, r.recording, 'Recording');
    outbound(nav, noteUrl(n), 'Notes');
    const tabs = d.querySelector('.wpt-tabs')!;
    const controls = pictures.map(([key, title]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.pic = key;
      button.textContent = title;
      tabs.append(button);
      return button;
    });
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
    if (local) d.querySelector<HTMLButtonElement>('[data-local]')!.onclick = () => {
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
