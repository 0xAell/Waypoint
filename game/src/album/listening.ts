import { normaliseRide, prefs, type RideLevels } from '../core/preferences';
import { btn } from './symbols';

const slider = (key: keyof RideLevels, label: string) => `<label><span>${label}</span>
  <input type="range" min="0" max="100" step="1" data-level-ride="${key}" aria-label="${label} during songs">
  <output aria-hidden="true"></output></label>`;

export const listening = `<section class="nr-balance" aria-label="Sound during songs" hidden>
  <header><b>During songs</b>
    ${btn('neutral', 'Restore listening levels', 'turn', 'Reset')}
    ${btn('levelsDone', 'Back to playback controls', 'check', 'Done')}
  </header>
  ${slider('song', 'Music')}
  ${slider('street', 'Bus & street')}
</section>`;

/** Two relative levels only. They cannot override the user's mute or
 * accessibility settings. The recording clock keeps ticking at zero. */
export class Listening {
  private panel: HTMLElement;
  private trigger: HTMLButtonElement;
  private controls: HTMLElement[];
  constructor(
    root: HTMLElement,
    private adjust: () => void,
  ) {
    this.panel = root.querySelector('.nr-balance')!;
    this.trigger = root.querySelector('[data-night="levels"]')!;
    this.controls = Array.from(root.querySelectorAll('.nr-extra'));
    this.trigger.setAttribute('aria-expanded', 'false');
    for (const f of this.faders()) {
      f.onkeydown = (e) => e.stopPropagation();
      f.oninput = () => {
        prefs.ride[f.dataset.levelRide as keyof RideLevels] = f.valueAsNumber;
        this.read(f);
        this.adjust();
      };
      f.onchange = () => prefs.save();
    }
    this.sync();
  }
  private faders() {
    return this.panel.querySelectorAll<HTMLInputElement>('input');
  }
  private read(f: HTMLInputElement) {
    const text = f.value + '%';
    f.nextElementSibling!.textContent = text;
    f.setAttribute('aria-valuetext', text);
  }
  private sync() {
    for (const f of this.faders()) {
      f.value = String(prefs.ride[f.dataset.levelRide as keyof RideLevels]);
      this.read(f);
    }
  }
  reset() {
    Object.assign(prefs.ride, normaliseRide());
    this.adjust();
    this.sync();
    prefs.save();
  }
  open(show: boolean) {
    this.panel.hidden = !show;
    this.trigger.setAttribute('aria-expanded', String(show));
    for (const row of this.controls) row.hidden = show;
    if (show) this.sync();
  }
}
