import { bindings } from '../core/bindings';
import type { SpecialDef } from '../passengers/rules';
import { STOPS } from '../world/route';
import { icon } from './glyphs';
import { ruleCopy } from './riderbook';
import './offer.css';

/** One billet per passenger. A late shift can deal different seats and
 * destinations, so these figures come from the current booking. */
export function writeOffer(
  root: HTMLElement,
  d: SpecialDef,
  from: number,
  to: number,
  pick: (yes: boolean) => void,
  replay: () => void,
) {
  const count = to - from;
  const dest = STOPS[to % STOPS.length].name;
  const source = STOPS[from % STOPS.length].short;
  const choice = (yes: boolean) =>
    `<button type="button" class="btn ${yes ? 'yes' : 'no'}">
      ${bindings.cap(yes ? '1' : '2', 'menu')}
      <span><small>${yes ? 'Board' : 'Pass'}</small>${yes ? d.accept : d.refuse}</span>
    </button>`;
  root.setAttribute('aria-labelledby', 'request-name');
  root.setAttribute('aria-describedby', 'request-greeting request-rule request-stop');
  root.innerHTML = `<div class="d-main">
    <div class="d-strip" id="request-stop">
      <b>13</b><span class="d-from">${source} ${icon('arrow')}</span>
      <strong>${dest}</strong>
      <small>${count} stop${count === 1 ? '' : 's'}</small>
    </div>
    <div class="d-paper">
      <div class="d-heading">
        <div><div class="d-kind">${d.kind} · ${d.origin}</div>
          <h2 id="request-name">${d.name}</h2>
        </div>
        <button type="button" class="d-listen" aria-label="Hear the request again" title="Hear the request again">${icon('sound')}</button>
      </div>
      <p class="d-greet" id="request-greeting">${d.greet}</p>
      <div class="d-rule" id="request-rule"><b>${d.ruleTitle}</b> <span>${ruleCopy(d)}</span></div>
      <div class="d-cost">
        <span>${d.fare ? `Fare <b>$${d.fare}</b>` : 'Free ride'}</span>
        <span>Tip up to <b>$${d.tip}</b></span>
      </div>
    </div></div>
    <div class="d-btns">${choice(true)}${choice(false)}</div>`;
  root.querySelector<HTMLButtonElement>('.yes')!.onclick = () => pick(true);
  root.querySelector<HTMLButtonElement>('.no')!.onclick = () => pick(false);
  const listen = root.querySelector<HTMLButtonElement>('.d-listen')!;
  listen.onclick = () => {
    replay();
    if (!document.documentElement.classList.contains('reduced'))
      listen
        .querySelector('svg')
        ?.animate([{ transform: 'scale(.75)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], {
          duration: 410,
          easing: 'ease-out',
        });
  };
}

/** A phone leaves less glass above the paper than a landscape window.
 * Reframe from the available space, even when someone enlarges captions.
 * The entrance animation uses transforms and never moves this crop. */
export function aperture(root: HTMLElement) {
  const w = innerWidth,
    h = innerHeight;
  if (root.offsetLeft > w * 0.34 && root.offsetWidth < w * 0.63) {
    const mid = Math.min(0.413, root.offsetLeft / (2 * w) + 0.012);
    return { x: 0.5 - mid, y: 0.128, magnification: 1.07 };
  }
  const room = Math.max(0.28, Math.min(0.72, root.offsetTop / h));
  return { x: 0, y: 0.5 - 0.458 * room, magnification: Math.min(1.11, 1.91 * room) };
}
