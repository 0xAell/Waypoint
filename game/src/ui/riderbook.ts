import { bindings } from '../core/bindings';
import type { Game } from '../game';
import { SPECIALS, type SpecialDef } from '../passengers/rules';
import { cast } from '../story/route';
import { STOPS } from '../world/route';
import { icon } from './glyphs';

/** A crop of the actual character. The portable build refers to the
 * same decoded sheet for the ticket cabinet and the live passenger list. */
export function picture(id: string) {
  const i = SPECIALS.findIndex((d) => d.id === id);
  if (i < 0) return '';
  return `<span class="sitter" aria-hidden="true" style="--print-x:${(i % 5) * 25}%;--print-y:${i >= 5 ? 100 : 0}%;--wash:${SPECIALS[i].color}"><i></i></span>`;
}
export function ridersSheet(root: HTMLElement) {
  const sheet = document.querySelector<HTMLImageElement>('img[data-riders]');
  if (sheet) root.style.setProperty('--riders', 'url("' + sheet.src + '")');
}
export function ruleCopy(def: SpecialDef, format: 'html' | 'text' = 'html') {
  return def.ruleText.replace('or L.', () => {
    const key = format === 'text' ? bindings.legend('L', 'road') : bindings.text('L', 'road');
    return `or ${key}.`;
  });
}
function favourite(def: SpecialDef) {
  const name = cast.find((r) => r.id === def.id)?.name;
  return name === def.name || !name ? '' : name;
}
function encounter(g: Game, n: number) {
  const d = SPECIALS[n];
  const riding = g.aboard.find((r) => r.id === d.id);
  const kept = g.profile.stamps.has(d.id);
  const alias = favourite(d);
  const mood = riding
    ? `<p class="riding-now onboard">To ${riding.stop} · ${riding.mood}% mood${riding.status ? ' &nbsp; ' + riding.status : ''}</p>`
    : '';
  const stop = STOPS[d.home].name;
  return `<div class="ride-paper">
    <section>
      <small>${alias ? alias + ' &ensp;/&ensp; ' : ''}${riding ? 'On board' : 'Night 1 · ' + stop}</small>
      <h3>${d.name}</h3>
      <div class="ride-copy"><b>${d.ruleTitle}.</b> ${ruleCopy(d)}</div>
      ${mood}
    </section>
    <div class="ride-fare">
      <span class="punch-mark ${kept ? 'punched' : ''}">${kept ? icon('check') : icon('ticket')} <span>${kept ? 'Stamped' : 'To collect'}</span></span>
      <span>${d.fare ? '$' + d.fare + ' fare' : 'Free ride'}</span>
      <span>Up to $${d.tip} tip</span>
    </div></div>`;
}
export function stamps(g: Game, who?: string) {
  const active = g.aboard;
  const initial = Math.max(
    0,
    SPECIALS.findIndex((d) => d.id === (who ?? active[0]?.id)),
  );
  return `<div class="stamp-page">
   <div class="stamp-line"><b>${g.profile.stamps.size} of ${SPECIALS.length} stamped</b>
   <p>Drop each rider off with at least 80% mood. Finish the shift to keep your stamps.</p></div>
   <div class="stamp-grid">${SPECIALS.map((d, i) => {
     const saved = g.profile.stamps.has(d.id);
     const here = active.some((r) => r.id === d.id);
     return `<button type="button" data-sitter="${i}" class="stamp ${saved ? 'earned' : ''} ${here ? 'on-board' : ''}"
       aria-label="${d.name}${here ? ', on board' : ''}${saved ? ', stamped' : ''}" aria-pressed="${initial === i}">
       ${picture(d.id)}<span>${d.name}</span>${saved ? '<i>' + icon('check') + '</i>' : ''}${here ? '<small>Aboard</small>' : ''}
       </button>`;
   }).join('')}</div>
   <div class="ride-detail" aria-live="polite" aria-atomic="true">${encounter(g, initial)}</div>
  </div>`;
}
export function wireCabinet(root: HTMLElement, g: Game) {
  const field = root.querySelector<HTMLElement>('.ride-detail')!;
  ridersSheet(root);
  const items = root.querySelectorAll<HTMLButtonElement>('[data-sitter]');
  let i = Number(root.querySelector<HTMLElement>('[data-sitter][aria-pressed=true]')!.dataset.sitter);
  items.forEach((b) => {
    const n = Number(b.dataset.sitter);
    const show = () => {
      if (i === n) return;
      for (const el of items) el.setAttribute('aria-pressed', String(el === b));
      field.innerHTML = encounter(g, n);
      i = n;
    };
    b.onfocus = show;
    b.onclick = () => {
      show();
      const r = field.getBoundingClientRect(),
        v = root.getBoundingClientRect();
      if (r.top < v.top || r.bottom > v.bottom) field.scrollIntoView({ block: 'nearest' });
    };
  });
}
