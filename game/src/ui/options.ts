import {
  prefs,
  channelNames,
  factoryMix,
  sizes,
  type Channel,
  type Comfort,
  type CaptionSize,
} from '../core/preferences';
import type { Profile, Setting } from '../core/profile';
import { crest, icon } from './glyphs';
import { visit } from './focus';

const titles = { read: 'Reading', road: 'Gameplay', mix: 'Sound' };
type Page = keyof typeof titles;
const channels: Record<Channel, string> = {
  overall: 'Overall',
  speech: 'Dialogue',
  effects: 'Effects',
  music: 'Music',
  ambient: 'Ambience',
};
const actions: Record<Setting, [string, string]> = {
  eco: ['Economy graphics', 'Lighter reflections and simpler lighting.'],
  rain: ['Rain on the road', 'Wet streets need a longer braking distance.'],
  assist: ['Steering assist', 'Keep to the lane and line up with stops. Steer to take over.'],
  touch: ['Touch controls', 'Add pedals, a flight button and an on-screen stick.'],
  reduced: ['Reduced motion', 'Limit camera movement, flashes and screen shake.'],
  muted: ['Mute all', 'Silence the whole game without changing your mix.'],
  voices: ['Character voices', 'Spoken lines in town and aboard the bus. Text stays on.'],
  announce: ['Stop announcements', 'Nell calls the stops on the road.'],
  radio: ['Music', 'Radio, canal music and the air mail score.'],
};
const details: Record<Comfort, [string, string]> = {
  wait: ['Wait for me', 'Choose when to advance each conversation, opening line and ending.'],
  contrast: ['High contrast', 'Solid panels behind captions and a clearer focus ring.'],
  captions: ['Sound captions', 'Show brief descriptions of important sounds, even when muted.'],
  steady: ['Hold camera direction', 'Keep your chosen viewing angle while driving.'],
  hints: ['First steps', 'Show the introductory prompts on foot.'],
};
const sizeNames: Record<CaptionSize, string> = { normal: 'Standard', large: 'Large', extra: 'Larger' };
function switches(keys: (Setting | Comfort)[]) {
  return keys
    .map((key) => {
      const type = Object.hasOwn(actions, key);
      const [name, detail] = type ? actions[key as Setting] : details[key as Comfort];
      return `<button type="button" class="line-option" data-choice-key="${key}" data-group="${type ? 'profile' : 'local'}">
      <span><b>${name}</b><small>${detail}</small></span><span class="throw" aria-hidden="true"></span></button>`;
    })
    .join('');
}
const sheet: Record<Page, () => string> = {
  read: () => `<section>
     <h3>Subtitle size</h3>
     <div class="size-picker" role="group" aria-label="Subtitle size">${sizes.map((k) => `<button type="button" data-size="${k}">${sizeNames[k]}</button>`).join('')}</div>
     <p class="reading-proof"><b>Nell</b> Mind the step, Pip. We’re nearly home.</p>
   </section>
   <section><h3>Story</h3>${switches(['wait', 'contrast', 'captions', 'hints'])}</section>`,
  road: () => `<section><h3>Movement</h3>${switches(['reduced', 'steady', 'assist', 'touch'])}</section>
   <section><h3>City</h3>${switches(['rain', 'eco'])}</section>`,
  mix: () => `<section>${switches(['muted'])}</section>
  <section><h3>Volume</h3>
  <div class="desk">${channelNames
    .map(
      (key) => `<label class="fader" data-strip="${key}">
   <span>${channels[key]}</span><input data-level="${key}" type="range" aria-label="${channels[key]} volume" min="0" max="100" step="5"><output>100%</output></label>`,
    )
    .join('')}</div>
   <div class="fader-row"><button data-zero type="button">Restore levels</button><small class="silent-channels"></small></div>
  </section><section><h3>On air</h3>${switches(['voices', 'announce', 'radio'])}</section>`,
};

/** One modal for the platform, pause, journal and cab. All changes apply
 * immediately and survive a restored save. Escape keeps the chosen mix. */
export class Options {
  private box = document.createElement('dialog');
  private returnTo?: HTMLElement;
  get active() {
    return this.box.open;
  }
  private get scope() {
    return this.box.querySelector<HTMLElement>('.bindings-sheet')!;
  }
  constructor(
    private profile: Profile,
    private toggle: (k: Setting) => void,
    private changed: () => void,
  ) {
    const d = this.box;
    d.className = 'bindings-card preferences';
    d.setAttribute('aria-labelledby', 'tuning-title');
    d.addEventListener('close', () => {
      if (d.open) return;
      d.replaceChildren();
      d.remove();
      this.changed();
      if (this.returnTo?.isConnected) this.returnTo.focus({ preventScroll: true });
      this.returnTo = undefined;
    });
    d.addEventListener('click', (e) => {
      const button = e.target instanceof Element ? e.target.closest<HTMLButtonElement>('button') : null;
      if (!button) return;
      const { page, choiceKey, group, size } = button.dataset;
      if (button.hasAttribute('data-leave')) {
        d.close();
        return;
      }
      if (page) {
        this.page(page as Page);
        return;
      }
      if (choiceKey) {
        if (group === 'profile') this.toggle(choiceKey as Setting);
        else {
          const key = choiceKey as Comfort;
          prefs.access[key] = !prefs.access[key];
        }
      }
      if (size && sizes.includes(size as CaptionSize)) prefs.access.size = size as CaptionSize;
      if (button.hasAttribute('data-zero')) Object.assign(prefs.mix, factoryMix());
      this.apply();
    });
    d.addEventListener('input', (e) => {
      const f = e.target;
      if (!(f instanceof HTMLInputElement) || !f.dataset.level) return;
      const channel = f.dataset.level as Channel;
      prefs.mix[channel] = f.valueAsNumber;
      this.apply();
    });
  }
  open(origin?: HTMLElement, tab: Page = 'read') {
    const d = this.box;
    if (d.open) return;
    this.returnTo = origin ?? (document.activeElement instanceof HTMLElement ? document.activeElement : undefined);
    d.innerHTML = `<header>${crest}<div><small>Passenger services</small><h2 id="tuning-title">Options</h2></div>
      <button class="bindings-close" type="button" aria-label="Close options" data-leave>${icon('exit')}</button></header>
      <nav aria-label="Options pages">${Object.entries(titles)
        .map(([page, title]) => `<button type="button" data-page="${page}">${title}</button>`)
        .join('')}</nav>
      <div class="bindings-sheet" tabindex="0"></div>
      <footer><span role="status" class="bindings-status"></span><button data-leave data-dismiss type="button">Done ${icon('check')}</button></footer>`;
    document.body.appendChild(d);
    d.showModal();
    this.page(tab);
    visit(d.querySelector<HTMLElement>('[data-page="' + tab + '"]')!);
  }
  private page(tab: Page) {
    this.box
      .querySelectorAll<HTMLElement>('[data-page]')
      .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.page === tab)));
    this.scope.innerHTML = sheet[tab]();
    this.scope.scrollTop = 0;
    this.sync();
  }
  private apply() {
    prefs.save();
    this.changed();
    this.sync();
  }
  private sync() {
    const options = this.profile.settings,
      el = this.scope;
    for (const b of el.querySelectorAll<HTMLElement>('[data-choice-key]')) {
      const key = b.dataset.choiceKey!;
      const on = b.dataset.group === 'profile' ? options[key as Setting] : prefs.access[key as Comfort];
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('.throw')!.textContent = on ? 'On' : 'Off';
    }
    for (const b of el.querySelectorAll<HTMLElement>('[data-size]'))
      b.setAttribute('aria-pressed', String(b.dataset.size === prefs.access.size));
    for (const f of el.querySelectorAll<HTMLInputElement>('input[data-level]')) {
      const level = prefs.mix[f.dataset.level as Channel];
      if (f.valueAsNumber !== level) f.valueAsNumber = level;
      f.style.setProperty('--pct', level + '%');
      f.nextElementSibling!.textContent = level + '%';
      f.setAttribute('aria-valuetext', level + '%');
    }
    const note = el.querySelector('.silent-channels');
    if (note)
      note.textContent = options.muted
        ? 'All sound muted'
        : !prefs.mix.overall
          ? 'Overall level is zero'
          : 'Levels apply immediately';
    const local = prefs.saved && this.profile.saved;
    const status = this.box.querySelector('.bindings-status')!;
    const message = local ? 'Saved on this device.' : 'Storage unavailable. For this session only.';
    if (status.textContent !== message) status.textContent = message;
  }
}
