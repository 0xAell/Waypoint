import { DutyBook } from './duties';
import { cash } from '../core/service';
import { morning, type Report } from './morning';
export type { Report } from './morning';
import { aperture, writeOffer } from './offer';
import { prefs } from '../core/preferences';
import { ruleCopy, picture, ridersSheet } from './riderbook';
import { stopArt } from './woodcuts';
import { STOPS } from '../world/route';
import { needleAt, speedometer } from './speedometer';
import { bindings } from '../core/bindings';
import type { Rider } from '../passengers/rider';
import type { Profile } from '../core/profile';
import type { Action } from '../core/input';
import { icon } from './glyphs';
import { departureCard } from '../waypoint/terminus';
import { welcome } from '../waypoint/welcome';
import type { SpecialDef } from '../passengers/rules';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};

function text(node: Element, value: string) {
  if (node.textContent !== value) node.textContent = value;
}
function attribute(node: Element, name: string, value: string) {
  if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}
function pressed(node: HTMLButtonElement, on: boolean) {
  attribute(node, 'aria-pressed', String(on));
}

export interface Line {
  names: string[];
  leg: number;
  /** Colours of unusual passengers getting off, per leg. */
  pips: string[][];
}

/** All on-screen text. Plain DOM over the canvas. */
export class Hud {
  readonly duties = new DutyBook();
  readonly root = document.getElementById('hud')!;
  readonly mirror = el('div', 'mirror');
  private bark = el('div', 'bark');
  private barkTimer = 0;
  private clock = el('div', 'blind-clock');
  private night = el('div', 'blind-night');
  private practice = false;
  private trip = -1;
  private money = el('b');
  private comfort = el('i');
  private comfortWrap = el('div', 'stat');
  private tickets = el('div', 'tickets');
  private cards = new Map<
    Rider,
    {
      root: HTMLElement;
      status: HTMLElement;
      mood: HTMLElement;
      meter: HTMLElement;
      meterLabel: HTMLElement;
      meterBar: HTMLElement;
      last: string;
      reading: HTMLElement;
      lastMood: number;
      meterWidth: number;
      stop: HTMLElement;
      to: number;
    }
  >();
  private landmark = el('span', 'stop-cut');
  private stopName = el('div', 'stop-name');
  private routeButton = el('button', 'line');
  private selector!: SVGTextElement;
  private pace = el('span', 'only-read');
  private stopMeta = el('div', 'stop-meta');
  private dots = el('div', 'dots');
  private needle!: SVGGElement;
  private speedText!: SVGTextElement;
  private lampDoor = el('span', 'lamp', 'Doors');
  private lampCabin = el('span', 'lamp', 'Lights');
  private lampLimit = el('span', 'lamp', '50 zone');
  private prompt = el('div', 'prompt');
  private toasts = el('div', 'toasts');
  private dialog = el('div', 'dialog');
  readonly screen = el('div', 'screen');
  onGuide: (tab?: number, rider?: string) => void = () => {};
  onPassport: () => void = () => {};
  onWindowSeat: () => void = () => {};
  onPlay: () => void = () => {};
  boarding = !(location.hash || new URLSearchParams(location.search).has('depot'));
  onNight: () => void = () => {};
  onCity: () => void = () => {};
  onStory: () => void = () => {};
  onWelcome: () => void = () => {};
  onDepartureCard: () => void = () => {};
  onLocker: () => void = () => {};
  onOptions: (origin?: HTMLElement) => void = () => {};
  onControls: (origin?: HTMLElement) => void = () => {};
  storyTitle = () => 'Start story';
  storyInfo = () => 'The Long Aisle';
  onAction: (action: Action) => void = () => {};
  private cue = el('div', 'cue');
  private speedToggle = el('button', 'tool slow', '¼×');
  private courseToggle = el('button', 'course');
  private bags = el('button', 'bag-round');
  private assist = el('button', 'assist', icon('wheel') + '<span>Assist</span>');
  private count = el('span', 'stop-count');
  private digital = el('span', 'speed');
  private percentage = el('b', 'percentage');
  private hand = el('div', 'touch-pad');
  private lampsButton!: HTMLButtonElement;
  private doorsButton!: HTMLButtonElement;
  private drive = el('div', 'drive');

  constructor() {
    const blind = el('div', 'blind');
    blind.append(this.clock, this.night);
    const stats = el('div', 'stats');
    const cash = el('div', 'stat', '<span>Takings</span>');
    cash.append(this.money);
    this.comfortWrap.innerHTML = '<span>Comfort</span>';
    this.comfortWrap.append(this.percentage);
    const bar = el('div', 'bar');
    bar.append(this.comfort);
    this.comfortWrap.append(bar);
    stats.append(cash, this.comfortWrap);
    const tl = el('div', 'panel-tl');
    tl.append(blind, stats);

    const line = this.routeButton;
    line.type = 'button';
    line.title = 'Pause and open the route map';
    line.onclick = () => this.onGuide(1);
    const lineHead = el('div', 'line-head');
    lineHead.append(this.count, this.stopMeta);
    const lit = el('div', 'lit-sign');
    lit.append(this.landmark, this.stopName);
    line.append(lineHead, lit, this.dots);

    const dash = el('div', 'dash');
    dash.innerHTML = speedometer();
    this.selector = dash.querySelector('.selector')!;
    const lamps = el('div', 'lamps');
    lamps.append(this.lampDoor, this.lampCabin, this.lampLimit);
    dash.append(this.pace, lamps);
    this.needle = dash.querySelector('.needle')!;
    this.speedText = dash.querySelector('.kmh')!;

    const toolbar = el('div', 'tools');
    const control = (action: Action, symbol: Parameters<typeof icon>[0], description: string, shortcut: string) =>
      `<button class="tool ${action}" aria-label="${description}" data-deck="road" data-key-title="${shortcut}" title="${description} (${bindings.legend(shortcut, 'road')})" data-action="${action}">${icon(symbol)}</button>`;
    toolbar.innerHTML =
      control('pause', 'pause', 'Pause and route map', 'P') +
      control('camera', 'camera', 'Change camera', 'C') +
      control('lights', 'lamp', 'Cabin lights', 'L') +
      control('horn', 'horn', 'Horn', 'H');
    bindings.title(this.assist, 'G', 'road', 'Steering assist');
    this.assist.dataset.action = 'assist';
    bindings.title(this.speedToggle, 'T', 'road', 'Slow motion');
    this.speedToggle.dataset.action = 'slow';
    this.speedToggle.setAttribute('aria-label', 'Quarter-speed slow motion');
    this.bags.dataset.action = 'bags';
    bindings.title(this.bags, 'B', 'road', 'Look for lost luggage inside while Nell drives');
    this.bags.innerHTML = bindings.keysIn('<kbd>B</kbd> Chase luggage', 'road');
    this.courseToggle.dataset.action = 'course';
    bindings.title(this.courseToggle, 'X', 'road', 'Change free drive course');
    toolbar.append(this.assist, this.speedToggle);
    this.hand.innerHTML = `<div class="turn">
        <button data-hold="KeyA" aria-label="Steer left">${icon('left')}</button>
        <button data-hold="KeyD" aria-label="Steer right">${icon('right')}</button>
      </div>
      <button class="doors" data-action="doors">${icon('doors')}Doors</button>
      <div class="pedals">
        <button data-hold="KeyS" aria-label="Brake and reverse">Brake</button>
        <button data-hold="KeyW" aria-label="Accelerate">Drive</button>
      </div>`;
    this.lampsButton = toolbar.querySelector('button.lights')!;
    this.doorsButton = this.hand.querySelector('button.doors')!;
    const docket = el('div', 'docket');
    docket.append(tl, toolbar);
    const classes = el('div', 'course-actions');
    const lens = el('button', 'take-picture');
    lens.dataset.action = 'picture';
    lens.innerHTML = bindings.cap('V', 'road') + icon('camera') + '<span>Picture run</span><b></b>';
    bindings.title(lens, 'V', 'road', 'Take a picture on the road');
    classes.append(this.courseToggle, lens, this.bags);
    const way = el('div', 'route-board');
    way.append(this.prompt, this.toasts, this.cue, line);
    const rail = el('div', 'carriage-rail');
    rail.append(this.tickets, this.bark);
    this.drive.append(this.mirror, docket, rail, way, dash, this.hand, this.digital, classes);
    ridersSheet(this.tickets);
    this.tickets.setAttribute('aria-label', 'Active requests');
    this.tickets.setAttribute('role', 'group');
    this.assist.setAttribute('aria-label', 'Steering assist');
    this.drive.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((b) => {
      b.onclick = () => {
        b.blur();
        this.onAction(b.dataset.action as Action);
      };
    });
    this.prompt.setAttribute('role', 'status');
    this.dialog.setAttribute('role', 'dialog');
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.frameOffer()).observe(this.dialog);
    this.dialog.inert = true;
    this.toasts.setAttribute('aria-live', 'polite');
    this.bark.setAttribute('aria-live', 'polite');
    this.mirror.setAttribute('aria-hidden', 'true');
    this.root.append(this.drive, this.dialog, this.screen);
    this.showDrive(false);
  }

  practiceSpeed(slow: boolean) {
    this.speedToggle.classList.toggle('on', slow);
    this.speedToggle.setAttribute('aria-pressed', String(slow));
  }
  leaveTrip() {
    this.drive.classList.add('into-town');
  }
  showBags(on: boolean) {
    this.bags.classList.toggle('offered', on);
  }
  setTrip(stage: number, ride: boolean) {
    this.trip = stage;
    if (!this.drive.classList.contains('story-drive')) {
      bindings.title(this.bags, 'B', 'road', 'Look for lost luggage inside while Nell drives');
      this.bags.innerHTML = bindings.keysIn('<kbd>B</kbd> Chase luggage', 'road');
    }
    this.showBags(ride);
    this.drive.classList.add('story-drive');
    bindings.title(this.courseToggle, 'G', 'road', ride ? 'Take the wheel' : 'Let Nell drive');
    this.courseToggle.innerHTML = bindings.keysIn('<kbd>G</kbd>', 'road') + (ride ? 'Take the wheel' : 'Ride along');
    this.money.previousElementSibling!.textContent = 'Lights';
    this.doorsButton.innerHTML = icon('doors') + 'Doors';
    this.lampDoor.textContent = 'Doors';
    this.lampLimit.textContent = ride ? 'Nell' : 'Pip';
    this.count.textContent = ride ? 'Nell driving' : 'Your drive';
    this.dots.innerHTML = ride
      ? '<span>Guided by Nell</span>'
      : bindings.keysIn('<span><kbd>W</kbd> Drive</span><span><kbd>E</kbd> Doors</span>', 'road');
  }
  setPractice(active: boolean, bridge: boolean) {
    this.trip = -1;
    this.showBags(false);
    bindings.title(this.bags, 'B', 'road', 'Visit the aisle while parked');
    this.bags.innerHTML = bindings.keysIn('<kbd>B</kbd> Walk inside', 'road');
    this.drive.classList.remove('story-drive', 'into-town');
    bindings.title(this.courseToggle, 'X', 'road', 'Change free drive course');
    this.bark.classList.remove('on');
    this.toasts.replaceChildren();
    this.practiceSpeed(false);
    this.practice = active;
    this.drive.classList.toggle('practice', active);
    this.courseToggle.innerHTML = bindings.keysIn('<kbd>X</kbd>', 'road') + (bridge ? 'City course' : 'Crash test');
    this.money.previousElementSibling!.textContent = bridge ? 'Cars damaged' : active ? 'Props broken' : 'Takings';
    this.comfortWrap.firstElementChild!.textContent = active ? 'Condition' : 'Comfort';
    this.doorsButton.innerHTML = active ? 'Restart' : icon('doors') + 'Doors';
    this.lampDoor.innerHTML = active ? bindings.text('E', 'road') + ' · Restart' : 'Doors';
    this.lampLimit.innerHTML = active ? bindings.text('T', 'road') + ' · ¼×' : '50 zone';
    this.count.textContent = bridge ? 'Test run' : active ? 'Ahead' : '';
    this.dots.innerHTML = active
      ? bindings.keysIn('<span><kbd>E</kbd> Restart course</span><span><kbd>R</kbd> Repair</span>', 'road')
      : '';
    this.advice('', '');
  }

  showDrive(on: boolean) {
    this.drive.classList.toggle('on', on);
    this.drive.inert = !on;
  }

  advice(text: string, type: string) {
    if (this.cue.textContent !== text) this.cue.textContent = text;
    if (this.cue.dataset.type !== type) this.cue.dataset.type = type;
  }

  frame(d: {
    reverse: boolean;
    assist: boolean;
    dt: number;
    clock: string;
    night: number;
    money: number;
    comfort: number;
    kmh: number;
    doors: boolean;
    cabin: boolean;
    limit: 'off' | 'near' | 'over';
  }) {
    const speed = Math.floor(d.kmh + 1e-5);
    text(this.clock, d.clock);
    text(this.night, this.trip >= 0 ? `Trip ${this.trip + 1} / 3` : this.practice ? 'Free drive' : `Night ${d.night}`);
    text(this.money, this.trip >= 0 ? d.money + '/3' : this.practice ? String(d.money) : cash(d.money));
    const reading = `${Math.round(d.comfort)}%`;
    if (this.percentage.textContent !== reading) {
      this.percentage.textContent = reading;
      this.comfort.style.width = reading;
    }
    this.comfortWrap.classList.toggle('low', d.comfort < 45);
    attribute(this.needle, 'transform', `rotate(${needleAt(d.kmh).toFixed(1)} 100 100)`);
    text(this.speedText, String(speed));
    text(this.selector, d.reverse ? 'R' : d.doors ? 'P' : 'D');
    pressed(this.lampsButton, d.cabin);
    pressed(this.assist, d.assist);
    const speedLabel = `${d.reverse ? 'R ' : ''}${speed} km/h`;
    text(this.pace, speedLabel);
    text(this.digital, speedLabel);
    this.digital.classList.toggle('over', d.limit === 'over');
    this.assist.classList.toggle('on', d.assist);
    this.lampsButton.classList.toggle('on', d.cabin);
    this.doorsButton.classList.toggle('on', d.doors);
    this.lampDoor.classList.toggle('on', d.doors);
    this.lampCabin.classList.toggle('on', d.cabin);
    this.lampLimit.classList.toggle(
      'on',
      this.practice ? this.speedToggle.classList.contains('on') : d.limit !== 'off',
    );
    this.lampLimit.classList.toggle('over', d.limit === 'over');
    if (this.barkTimer > 0) {
      this.barkTimer -= d.dt;
      if (this.barkTimer <= 0) this.bark.classList.remove('on');
    }
    for (const [r, c] of this.cards) {
      const rule = r.rule;
      if (!rule) continue;
      if (rule.view.status !== c.last) c.status.textContent = c.last = rule.view.status;
      const mood = Math.round(rule.mood);
      if (mood !== c.lastMood || c.to !== r.to) {
        c.lastMood = mood;
        c.to = r.to;
        const stop = STOPS[c.to % STOPS.length];
        c.stop.textContent = stop.short;
        c.mood.style.width = mood + '%';
        c.reading.textContent = mood + '%';
        c.root.title = `${ruleCopy(r.def!, 'text')} · To ${stop.name} · Mood ${mood}%`;
        c.root.setAttribute(
          'aria-label',
          `Review ${r.def!.name}’s ticket. ${r.def!.ruleTitle}. To ${stop.name}. Mood ${mood}%.`,
        );
        c.root.classList.toggle('unhappy', mood < 40);
      }
      const m = rule.view.meter;
      if (c.meter.hidden !== !m) c.meter.hidden = !m;
      if (m) {
        text(c.meterLabel, m.label);
        const pct = Math.round(m.value * 100);
        if (c.meterWidth !== pct) c.meterBar.style.width = String((c.meterWidth = pct)) + '%';
      }
      c.root.classList.toggle('warn', !!m?.warn);
    }
  }

  setLine(l: Line) {
    this.count.textContent =
      l.leg === 0 ? 'Departure' : l.leg === l.names.length - 1 ? 'Terminus' : `Stop ${l.leg} / ${l.names.length - 1}`;
    this.dots.replaceChildren(
      ...l.names.map((n, i) => {
        const d = el('span', `dot ${i < l.leg ? 'done' : i === l.leg ? 'next' : ''}`);
        d.title = n;
        const pips = el('span', 'pips');
        for (const c of l.pips[i]) {
          const p = el('i');
          p.style.background = c;
          pips.append(p);
        }
        d.append(pips);
        return d;
      }),
    );
  }
  setStop(name: string, meta: string, late: boolean) {
    if (this.stopName.textContent !== name) {
      this.stopName.textContent = name;
      const index = STOPS.findIndex((s) => s.name === name);
      this.landmark.innerHTML = index < 0 ? '' : stopArt(index);
      this.routeButton.setAttribute('aria-label', name + '. Pause and open the route map');
    }
    if (this.stopMeta.textContent !== meta) this.stopMeta.textContent = meta;
    this.stopMeta.classList.toggle('late', late);
  }

  addTicket(r: Rider) {
    const d = r.def!;
    const root = el('button', 'ticket');
    root.setAttribute('aria-label', `Review ${d.name}’s ticket`);
    root.onclick = () => {
      if (r.rule) this.onGuide(2, d.id);
    };
    root.style.setProperty('--c', d.color);
    root.innerHTML = `<div class="t-heading">${picture(d.id)}<div><div class="t-name">${d.name}</div><div class="t-rule">${d.ruleTitle}</div></div></div>`;
    const status = el('div', 't-status');
    const meter = el('div', 't-meter');
    const meterLabel = el('span');
    const mb = el('div', 'bar');
    const meterBar = el('i');
    mb.append(meterBar);
    meter.append(meterLabel, mb);
    const moodRow = el('div', 't-mood', '<span>Mood</span>');
    const reading = el('b', 't-pct');
    const stop = el('span', 't-alight', STOPS[r.to % STOPS.length].short);
    const b = el('div', 'bar');
    const mood = el('i');
    b.append(mood);
    moodRow.append(b, reading, stop);
    root.append(status, meter, moodRow);
    this.tickets.append(root);
    this.cards.set(r, {
      root,
      status,
      mood,
      meter,
      meterLabel,
      meterBar,
      last: '',
      reading,
      lastMood: -1,
      meterWidth: -1,
      stop,
      to: -1,
    });
    this.tickets.classList.toggle('many', this.cards.size > 2);
    this.tickets.classList.toggle('crowded', this.cards.size > 4);
  }
  removeTicket(r: Rider) {
    const c = this.cards.get(r);
    if (!c) return;
    this.cards.delete(r);
    this.tickets.classList.toggle('many', this.cards.size > 2);
    this.tickets.classList.toggle('crowded', this.cards.size > 4);
    c.root.remove();
  }
  clearTickets() {
    this.cards.clear();
    this.tickets.classList.remove('many', 'crowded');
    this.tickets.replaceChildren();
    this.toasts.replaceChildren();
    this.bark.classList.remove('on');
  }

  say(who: string, text: string, color = '#f1e5c8', seconds = 0) {
    this.bark.innerHTML = '';
    const n = el('b');
    n.textContent = who;
    n.style.color = color;
    this.bark.append(n, document.createTextNode(text));
    this.bark.classList.add('on');
    this.barkTimer = Math.max(2.4 + text.length * 0.055, seconds + 0.14);
  }
  toast(text: string, kind: 'good' | 'bad' | 'info' = 'info') {
    const t = el('div', `toast ${kind}`);
    t.textContent = text;
    this.toasts.append(t);
    while (this.toasts.children.length > 4) this.toasts.firstChild!.remove();
    setTimeout(() => t.classList.add('out'), 3200);
    setTimeout(() => t.remove(), 3700);
  }
  setPrompt(html: string) {
    if (this.prompt.dataset.h === html) return;
    this.prompt.dataset.h = html;
    this.prompt.innerHTML = bindings.keysIn(html, 'road');
    this.prompt.classList.toggle('on', !!html);
  }

  framing = { x: 0, y: 0.2, magnification: 1 };
  frameOffer() {
    if (this.dialog.classList.contains('on')) this.framing = aperture(this.dialog);
  }
  offerVoice(enabled: boolean) {
    const replay = this.dialog.querySelector<HTMLButtonElement>('.d-listen');
    if (replay) replay.hidden = !enabled || prefs.mix.speech === 0 || prefs.mix.overall === 0;
  }
  openDialog(
    d: SpecialDef,
    from: number,
    to: number,
    pick: (yes: boolean) => void,
    replay: () => void,
    voice: boolean,
  ) {
    writeOffer(this.dialog, d, from, to, pick, replay);
    this.offerVoice(voice);
    this.dialog.inert = false;
    this.dialog.classList.add('on');
    this.drive.classList.add('talking');
    this.drive.inert = true;
    this.frameOffer();
  }
  closeDialog() {
    this.dialog.inert = true;
    this.drive.inert = !this.drive.classList.contains('on');
    this.dialog.classList.remove('on');
    this.drive.classList.remove('talking');
  }

  title(profile: Profile, selected: number, select: (n: number) => void, start: (night?: number) => void, practice: () => void) {
    if (this.boarding) {
      this.screen.className = 'screen title arrival on';
      this.screen.innerHTML = welcome();
      this.screen.querySelector<HTMLButtonElement>('.wp-play')!.onclick = this.onPlay;
      return;
    }
    this.screen.className = 'screen title on';
    const choose = profile.unlocked > 1;
    const record = profile.records.find((m) => m.night === selected);
    this.screen.innerHTML = `
      <div class="hero-tools">
        <button class="round help" aria-label="Driver’s guide" title="Driver’s guide">${icon('book')}<span>Driver’s guide</span></button>
        <button class="round controls-card" title="Controls" aria-label="Controls">${icon('gamepad')}</button>
        <button class="round locker" title="Saved games" aria-label="Saved games">${icon('case')}</button>
        <button class="round tune-card" title="Options" aria-label="Options">${icon('adjust')}</button>
        <button class="round volume"></button>
        <button class="round fullscreen"></button>
      </div>
      ${departureCard(this.storyTitle(),this.storyInfo(),choose ? `<div class="night-select"><button class="prev" aria-label="Previous night" ${selected === 1 ? 'disabled' : ''}>${icon('left')}</button><button type="button" class="open-duties" aria-haspopup="dialog" aria-label="Open duty book for night ${selected}" title="Duty book · Find a shift and plan your stops"><b>Night ${selected}</b>${icon('book')}</button><button class="next" aria-label="Next night" ${selected === profile.unlocked ? 'disabled' : ''}>${icon('right')}</button><small>${record ? cash(record.money) + ' best · ' + record.stars + ' of 5 stars' : `Best $${profile.best} · ${profile.stamps.size}/10 tickets`}</small></div>` : '')}<button class="say-hello" aria-label="Say hello to Pip" hidden></button>`;
    const button = (cls: string) => this.screen.querySelector<HTMLButtonElement>('.' + cls)!;
    button('locker').onclick = this.onLocker;
    button('tune-card').onclick = () => this.onOptions(button('tune-card'));
    button('controls-card').onclick = () => this.onControls(button('controls-card'));
    button('say-hello').onclick = this.onWelcome;
    button('wpt-book').onclick = this.onPassport;
    button('wpt-seat').onclick = this.onWindowSeat;
    button('night-start').onclick = this.onNight;
    button('city-start').onclick = this.onCity;
    button('story-start').onclick = this.onStory;
    button('big').onclick = () => start();
    button('practice-start').onclick = practice;
    button('help').onclick = () => this.onGuide();
    if (choose) {
      const entry = button('open-duties');
      entry.onclick = () => this.duties.open(profile, selected, entry, start);
      button('prev').onclick = () => select(selected - 1);
      button('next').onclick = () => select(selected + 1);
    }
    button('volume').onclick = () => this.onAction('mute');
    const full = button('fullscreen');
    full.hidden = !document.fullscreenEnabled;
    full.onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        full.hidden = true;
      }
    };
    this.menuIcons(profile);
    this.onDepartureCard();
  }

  menuIcons(profile: Profile) {
    const action = (name: string, text: string, svg: string) => {
      const b = this.screen.querySelector<HTMLButtonElement>('.' + name);
      if (!b) return;
      b.innerHTML = svg;
      b.title = text;
      b.setAttribute('aria-label', text);
    };
    const muted = profile.settings.muted;
    action('volume', muted ? 'Enable sound' : 'Mute sound', icon(muted ? 'quiet' : 'sound'));
    action(
      'fullscreen',
      document.fullscreenElement ? 'Exit full screen' : 'Full screen',
      icon(document.fullscreenElement ? 'shrink' : 'expand'),
    );
  }

  hideScreen() {
    this.screen.className = 'screen';
    this.screen.replaceChildren();
    this.drive.inert = this.drive.classList.contains('talking');
  }

  report(r: Report, next: () => void, again: () => void, home: () => void) {
    morning(this.screen, r, next, again, home);
    this.screen.scrollTop = 0;
  }
}
