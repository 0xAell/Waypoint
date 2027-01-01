import { LanternArcade, rideControls, type MusicPass, type WalkPose } from '../arcade';
import { mark as playerIcon } from '../album/symbols';
import { printJpeg } from '../core/print';
import type { Sound } from '../core/audio';
import { chooseStop, reel, curtainCall, souvenir, exposeCrew, saveCrew } from './encore';
import type { Darkroom } from '../core/negative';
import type { Input } from '../core/input';
import { canvasTap } from '../core/tap';
import { clamp, smooth } from '../core/math';
import type { Setting } from '../core/profile';
import type { Game } from '../game';
import type { Hud } from '../ui/hud';
import { rest, hangCover } from './rest';
import { prefs } from '../core/preferences';
import { crest, icon } from '../ui/glyphs';
import { Luggage } from '../inside/luggage';
import { receipt } from '../news/carrier';
import { halts, usable } from '../inside/backStep';
import { ParcelLine, waiting } from './parcelLine';
import { Stationer, stationery } from './postshop';
import { counterTicket, turnTicket, oldNote, turnLetter } from './visiting';
import { names as shopNames } from '../inside/shops';
import { Bearing } from '../inside/bearing';
import { looseTicket, readings, inkBack, turnOver } from './fares';
import { Walker } from '../inside/quays';
import { Interior, Scenery } from '../inside/town';
import { deliverAt, handledAt, readAt, strikeAt } from '../inside/letterpress';
import { canHunt, subject, self, commissions, Roll, type Subject } from './film';
import { NightTea, firstDrop, lastDrop, pourEnd } from '../tin/tea';
import { KeptPortrait } from './kept';
import { scheduleDesk, scheduleText } from './schedule';
import { seatTwelve, stitch } from './porter';
import { chapbook } from '../inside/chapbook';
import { restartSlip } from './restart';
import { libraryDesk, petButton, magnify } from './reading';
import { routeCard } from './dispatch';
import { Album, whaleNames } from './album';
import { bindings } from '../core/bindings';
import { schedule, hangLabels, Steps } from './direction';
import { ridersSheet } from '../ui/riderbook';
import { bindCollection, leaf } from './ledger';
import { album, receiver, mountContacts, mountedPrint, printName } from './folio';
import { FieldCamera } from './darkroom';
import { requestStop, tripodMark } from '../inside/tripod';
import { proof as passProof } from './conductor';
import { dayPass } from './dayPass';
import { keeper, punches, count, complete } from './duty';
import { nellId } from '../inside/timepiece';
import { MakePrint, saveCard, impression, school } from './proofs';
import { seal } from './seals';
import { Gramophone, gramophone } from './records';
import { lines, stopKeys } from './lines';
import { Hatbox, millinery } from '../millinery/visit';
import { Desk, desk } from '../news/desk';
import { paperSpot } from '../inside/timetable';
import {
  cast,
  townsfolk,
  nina,
  printerIndex,
  chapters,
  chicks,
  clippings,
  distance,
  Passage,
  type Ending,
  type Spot,
} from './route';
import { two, request, primary, secondary, journal, fullPrint } from './logbook';
import { title, openNote, destination, pressAt, bindPlan } from './atlas';
import { HighRoad } from '../air/sky';
import { postTime } from '../air/hoist';
import { distance as flightLength, letters } from '../air/courier';
import { office, reply, cockpit, Dashboard } from '../air/airmail';
import { Drawer } from '../inside/case';
import { pocketPage, showSide } from './pockets';
import { Workshop } from './workshop';

import { stops, stopsText, type Look, readerText, address } from '../inside/reader';
import { Controls as TinControls, menu as tinTable, quote as mossQuote } from '../tin/panel';
import { aisleX, rowFinch, rowMoss, rowNine, rowTwelve, firstRow, rowSpacing } from '../inside/layout';
// Both versions of the first walk use the same lines. On foot Nell waits
// for Pip to reach a landmark before pointing anything out.
const boardingLines = ['welcome', 'seats', 'gate', 'town', 'flood', 'name', 'first'];
const atVisor = { x: aisleX(firstRow), z: firstRow - 0.186 };
const speakAt = [0, 0, 17.85, 9.51, 7.57, 7.57, 7.57];
type Phase =
  | 'arcade'
  | 'window'
  | 'barrow'
  | 'stationery'
  | 'gazette'
  | 'hatbox'
  | 'tin'
  | 'bags'
  | 'post'
  | 'air'
  | 'reply'
  | 'seat'
  | 'reader'
  | 'sheet'
  | 'intro'
  | 'walk'
  | 'talk'
  | 'game'
  | 'page'
  | 'book'
  | 'records'
  | 'photos'
  | 'picture'
  | 'flower'
  | 'visor'
  | 'camera'
  | 'typeset'
  | 'pull'
  | 'impression'
  | 'plate'
  | 'pocket'
  | 'depart'
  | 'ending'
  | 'pick'
  | 'crew'
  | 'credits';
const get = <T extends HTMLElement = HTMLElement>(n: Element, s: string) => n.querySelector<T>(s)!;
const next = primary('next', 'Next ' + icon('right'));
const muted = (m: boolean) => request('mute', icon(m ? 'quiet' : 'sound'), 'round sound');
const available = (i: number, p: Passage) => !!cast[i] && Math.floor(i / 3) <= p.stage;
export class Journey {
  readonly pass = new Passage();
  readonly prints = new Roll();
  readonly album = new Album();
  private portrait: KeptPortrait;
  readonly driver: Walker;
  readonly root = document.createElement('section');
  world!: Interior;
  air?: HighRoad;
  private dashboard?: Dashboard;
  private cargo?: Luggage;
  private cargoVoice = '';
  private cargoWarning = false;
  private prize = false;
  private postHat = false;
  private parked = false;
  private stereo?: MusicPass;
  private gallery?: LanternArcade;
  private rideDrawer?: HTMLElement;
  get offeringStory() { return this.phase === 'arcade' && this.rideDrawer?.hidden === false; }
  get arcade() { return this.phase === 'arcade' ? this.gallery : undefined; }
  movingView?: HTMLElement;
  private flightVoice = 0;
  private bestDelivery = false;
  private wingbeat = 0;
  get above() {
    return this.phase === 'air' || this.phase === 'reply' ? this.air : undefined;
  }
  phase: Phase = 'walk';
  private photo = 0;
  private box?: Drawer;
  private exchange?: { html: string; advance?: () => void; timer: number };
  get pocket() {
    return this.phase === 'pocket' ? this.box : undefined;
  }
  paused = false;
  private content = document.createElement('div');
  private curtain = document.createElement('div');
  private pausedBox = document.createElement('div');
  private caption = document.createElement('aside');
  private tip = document.createElement('div');
  private tools = document.createElement('div');
  private index = 0;
  private role = '';
  private cue = '';
  private length = 0;
  private remaining = 0;
  private timer = 0;
  private toastLife = 0;
  private seenPass = 0;
  private freshMark = 0;
  private turn = 0;
  private onFoot = 0;
  private trip = 0;
  field?: FieldCamera;
  private proof?: MakePrint;
  private toy?: TinControls;
  private editor?: Desk;
  private hat?: Hatbox;
  private kettle?: NightTea;
  private poured = -1;
  private advance?: () => void;
  private npc = 0;
  private nearby = '';
  private prompt = '';
  private arriving = '';
  private bearing = new Bearing();
  private steps = new Steps();
  private rolled = false;
  private cursor?: { x: number; y: number; id: number };
  private stick = { right: 0, forward: 0, fly: false };
  private collecting = false;
  private primed = '';
  private replay = false;
  private deck?: Gramophone;
  private walkRequested = false;
  private nextAside = 0;
  private storyEnd: Ending = 'land';
  workshop?: Workshop;
  onDrive!: (stage: number, ride: boolean) => void;
  onRestart!: () => Promise<void>;
  private beginning = false;
  private async restart() {
    const panel = get(this.content, '.return-slip');
    if (this.beginning || !panel || this.phase !== 'page') return;
    const note = get(panel, '.recovery-note');
    panel.setAttribute('aria-busy', 'true');
    this.beginning = true;
    note.textContent = 'Putting your journey away…';
    try {
      await this.onRestart();
    } catch (error) {
      note.classList.add('error');
      note.textContent = error instanceof Error ? error.message : 'Couldn’t keep a copy. Your story is still here.';
      return;
    } finally {
      this.beginning = false;
      panel.removeAttribute('aria-busy');
    }
    this.enter();
  }
  constructor(
    readonly game: Game,
    readonly hud: Hud,
    readonly sound: Sound,
    readonly input: Input,
    readonly toggle: (s: Setting) => void,
    private canvas: HTMLCanvasElement,
    readonly scenery = new Scenery(),
  ) {
    this.portrait = new KeptPortrait(game.model);
    this.syncPortrait();
    this.driver = new Walker((kind) => {
      this.sound.fx(kind, kind === 'step' ? 1 + Math.sin(this.driver.stride) * 0.113 : 1);
      if (kind === 'splash') this.notice('Wet feathers! Back on the quay.');
      if (kind === 'fence')
        this.notice(
          this.pass.ready ? 'Punch your ticket on the bridge.' : 'Help two neighbours here to open the next drive.',
        );
    });
    this.root.className = 'story';
    this.root.hidden = true;
    this.content.className = 'layer';
    this.curtain.className = 'vignette';
    this.pausedBox.className = 'intermission';
    this.pausedBox.hidden = true;
    this.caption.className = 'subtitle';
    this.caption.setAttribute('aria-live', 'polite');
    this.caption.hidden = true;
    this.tip.className = 'toastline';
    this.tip.setAttribute('role', 'status');
    this.tip.hidden = true;
    this.tools.className = 'story-tools';
    ridersSheet(this.content);
    this.root.append(this.curtain, this.content, this.caption, this.tip, this.tools, this.pausedBox);
    hud.root.append(this.root);
    hud.storyTitle = () => (this.pass.boarded ? 'Continue story' : 'Start story');
    hud.storyInfo = () => (this.pass.boarded ? this.pass.status : 'The Long Aisle');
    this.root.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-do]');
      if (!b || b.hasAttribute('disabled')) return;
      if (b.dataset.do === 'options') {
        this.hud.onOptions(b);
        return;
      }
      if (b.dataset.do === 'controls') {
        this.hud.onControls(b);
        return;
      }
      // Gameplay restores movement to the canvas. Leave the journal switch
      // focused so the next Tab advances one row, even after a setting changed.
      const pageKey = this.phase === 'book' && b.closest('nav') && e.detail === 0;
      if (!b.matches('[role="switch"]') && !b.closest('.gramophone')) b.blur();
      if (this.rideDrawer?.contains(b) && b.dataset.do !== 'mute' && b.dataset.do !== 'fold') this.setRideMenu(false);
      this.act(b.dataset.do!);
      if (pageKey && this.phase === 'book')
        this.content.querySelector<HTMLElement>('nav [aria-current="page"]')?.focus({ preventScroll: true });
    });
    canvas.addEventListener('pointermove', (e) => {
      if (this.active && !this.paused && this.phase === 'reader') {
        this.world.bus.reader.leaf.drag(e, this.world.camera, this.settings.reduced);
      }
    });
    canvas.addEventListener('lostpointercapture', (e) => {
      if (this.active && this.phase === 'reader') this.world.bus.reader.leaf.cancel(e.pointerId);
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (this.active && !this.paused && this.phase === 'reader' && e.button === 0) {
        const b = this.world.bus.reader,
          c = this.world.camera;
        if (b.look === 'read') b.leaf.grab(e, c);
        else if (b.canPet && b.leaf.touches(e, c, b.animal.skin.head, b.animal.cat)) this.act('scratch');
        return;
      }
      if (
        this.active &&
        !this.paused &&
        (this.phase === 'walk' || this.phase === 'arcade' || this.phase === 'sheet' || this.phase === 'seat' || this.rounding) &&
        e.button === 0
      )
        this.cursor = { x: e.clientX, y: e.clientY, id: e.pointerId };
    });
    const commit = canvasTap(canvas);
    canvas.addEventListener('pointerup', (e) => {
      const a = this.cursor;
      this.cursor = undefined;
      if (this.active && !this.paused && this.phase === 'reader') {
        const index = this.world.bus.reader.leaf.release(e);
        if (index !== undefined) this.act('read:' + index);
        return;
      }
      if (
        !this.active ||
        this.paused ||
        !a ||
        (this.phase !== 'walk' && this.phase !== 'arcade' && this.phase !== 'sheet' && this.phase !== 'seat' && !this.rounding) ||
        e.pointerId !== a.id ||
        Math.hypot(a.x - e.clientX, a.y - e.clientY) > 7
      )
        return;
      if (this.rideDrawer && !this.rideDrawer.hidden) return this.setRideMenu(false);
      if (this.arcade) {
        const hall = this.arcade;
        return commit(() => {
          if (this.active && !this.paused && this.arcade === hall) hall.tap(a.x, a.y);
        });
      }
      if (this.phase === 'seat') {
        if (this.world.bus.buckle.contains(a.x, a.y, this.world.camera)) {
          if (this.pass.scarf) this.act('punchCall');
          else {
            this.world.bus.sniff();
            this.sound.fx('sniff');
          }
        }
        return;
      }
      if (this.phase === 'sheet') {
        const n = this.world.bus.timetable.hit(a.x, a.y, this.world.camera);
        if (n >= 0) this.station(n);
        return;
      }
      if (this.rounding) {
        const cargo = this.cargo!;
        const v = this.world.project(cargo.point, 0.97);
        if (v.visible && Math.hypot(v.x - a.x, v.y - a.y) < 80) this.followCase();
        else {
          const pos = this.world.pick(a.x, a.y);
          if (pos) {
            cargo.cancel(this.world);
            this.driver.go(pos);
            this.sound.fx('button');
          }
        }
        return;
      }
      this.tap(a.x, a.y);
    });
    addEventListener(
      'keydown',
      (e) => {
        if (e.target instanceof Element && e.target.closest('dialog[open]')) return;
        if (!this.active || e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.defaultPrevented) return;
        if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement?.closest('button,[role="button"]'))
          return;
        this.key(bindings.key(e.code));
        // One press can cross back to the road. Don't let the same press
        // also operate the driver's controls when it reaches Input.
        if (!this.active) e.preventDefault();
      },
      { capture: true },
    );
  }
  get rounding() {
    return this.phase === 'bags' && this.game.mode === 'drive' && !!this.game.tour?.patrol;
  }
  get active() {
    return this.game.mode === 'inside' || this.rounding;
  }
  // These paper views do all their work in the DOM. The interactive
  // objects, voiced pages and scenes still need the simulation clock.
  get reading() {
    return (
      this.phase === 'book' ||
      this.phase === 'records' ||
      this.phase === 'photos' ||
      this.phase === 'picture' ||
      this.phase === 'plate' ||
      this.phase === 'stationery'
    );
  }
  get settings() {
    return this.game.profile.settings;
  }
  private prepareInterior() {
    this.world ??= new Interior(this.pass, this.driver, this.prints, this.album, this.scenery);
    this.syncPortrait();
    this.world.fx = (name, pitch) => this.sound.fx(name, pitch);
    this.world.camera.aspect = innerWidth / Math.max(1, innerHeight);
    this.world.yaw = this.world.pitch = 0;
    this.world.snap = true;
    this.world.fleet.reset(this.pass.served.has(2));
    this.world.gathering = false;
  }
  enter(arrived = false, parked = false, stereo?: MusicPass, crossing?:WalkPose) {
    this.stereo = stereo;
    if (!arrived && this.game.mode !== 'drive') this.seenPass = punches(this.pass);
    this.walkRequested = false;
    this.nextAside = 0;
    this.parked = parked;
    this.cargo?.exit();
    this.movingView = undefined;
    this.sound.start();
    this.sound.pause(false);
    this.sound.hush();
    this.sound.enter(true);
    this.sound.prime('nell');
    this.hud.hideScreen();
    this.hud.showDrive(false);
    this.game.mode = 'inside';
    // Walking through the last row doesn't need the market's separate
    // story props or dialogue. Construct them only on a visit there.
    if(!crossing)this.prepareInterior();
    this.driver.place(this.pass.stage);
    this.collecting = false;
    this.paused = false;
    this.pausedBox.hidden = true;
    this.root.hidden = false;
    this.primed = '';
    this.onFoot = 0;
    this.tools.innerHTML = '';
    this.timer = 0;
    this.turn = 0;
    this.notice('');
    if (parked) {
      // On a musical service, start at the same pair of number 12 plates
      // the rider just left. Let the real walking graph reveal the town.
      const z = stereo ? rowTwelve.z - .55 : firstRow - .47;
      this.driver.reset({ x: aisleX(z), z });
      if(crossing&&stereo) {
        this.caption.hidden=true;
        this.mode('arcade','<p class="arc-lyric" hidden lang="en"></p>');
        this.gallery??=new LanternArcade(this.input,this.sound,this.content);
        this.gallery.enter(stereo,this.settings.reduced,crossing);
        return;
      }
      this.walk();
      if (stereo && !this.settings.reduced) this.act('quay');
      this.sound.fx('step');
      this.speak('nell', 'cab');
    } else if (!this.pass.boarded) this.opening(false);
    else {
      this.walk();
      if (arrived) {
        this.world.sparkle(this.driver);
        this.sound.fx('arch');
        const c = chapters[this.pass.stage - 1];
        this.notice(c.item + ' recovered   •   ' + title(this.pass.stage), 4.2);
        this.speak('nell', this.pass.chapter?.intro ?? 'return');
      } else this.speak('dawn', 'play');
    }
    this.update(0);
  }
  /** The street driver stays at the wheel. Pip can follow a note to
   * a real seat using the normal walk graph, obeying story boundaries. */
  followInvitation(id: string) {
    if (!this.parked || this.phase !== 'walk') return;
    const target = this.targets().find(t => t.key === id);
    if (target) this.seek(target.p, id, id === 'printer' ? 1.277 : .89);
    else this.notice('Pip will look for that address next time.');
  }
  private syncPortrait() {
    this.game.model.cutting.set(this.pass);
    this.world?.bus.cutting.set(this.pass);
    this.portrait.refresh(this.pass.press.delivered ? this.prints.at(self) : undefined, this.world?.bus.postcard);
  }
  private stationer?: Stationer;
  private railway?: ParcelLine;
  private leaveCounter(){
    this.stationer?.dispose();
    this.stationer = undefined;
    this.railway?.release();
    this.railway=undefined;
  }
  private pad?: HTMLElement;
  private putRecordsAway() {
    this.book(1);
    this.content.querySelector<HTMLElement>('.listen-index')?.focus();
  }
  private mode(phase: Phase, html = '') {
    this.arcade?.leave();
    this.deck?.close();
    this.deck = undefined;
    this.pad = undefined;
    this.leaveCounter();
    if (this.phase === 'reader') this.world.bus.reader.leaf.cancel();
    this.syncPortrait();
    if (this.phase === 'talk' && this.world.focus >= 0) this.world.residents[this.world.focus].body.lips.stop();
    this.field?.close();
    this.field = undefined;
    if (this.arriving.startsWith('compose:')) requestStop(this.world);
    if (this.role === 'moss') this.world.moss.stop();
    if (this.role === 'finch') this.world.finch.stop();
    this.toy = undefined;
    this.editor = undefined;
    if (this.hat) this.world.linnet.leave();
    this.hat = undefined;
    this.poured = -1;
    if (this.kettle) this.kettle.root.visible = false;
    this.proof?.stopDrag();
    this.proof = undefined;
    if (phase !== 'pocket') this.exchange = undefined;
    const handover = phase === 'walk' && this.phase === 'intro' && this.walkRequested;
    const keepVoice = handover && this.cue === 'seats';
    if (!keepVoice) this.sound.hush();
    this.sound.reels?.air(phase === 'air' || phase === 'reply');
    this.input.clear(handover);
    this.stick = { right: 0, forward: 0, fly: false };
    this.dashboard = undefined;
    this.phase = phase;
    this.timer = 0;
    this.bearing.stop();
    this.arriving = '';
    this.nearby = '';
    this.prompt = '';
    this.advance = undefined;
    this.workshop?.tray?.dispose();
    this.workshop = undefined;
    if (this.tools.parentElement !== this.root) this.root.insertBefore(this.tools, this.pausedBox);
    const onRide = this.stereo && (phase === 'walk' || phase === 'arcade');
    this.content.innerHTML = onRide ? rideControls(phase === 'arcade') + html : html;
    if (phase === 'depart') get(this.content, '.waybill header').append(this.tools);
    if (phase === 'seat') get(this.content, '.coat-check header').append(this.tools);
    // Keep the same small control in the same corner on both walks.
    // Move the actual mission elements so the journal, routes and touch
    // controls continue to share state with the rest of the story.
    this.rideDrawer = undefined;
    if (onRide) {
      this.rideDrawer = get(this.content, '.arc-drawer');
      const errands = this.content.querySelectorAll('.mission, .kit, .learn');
      this.rideDrawer.append(...errands, this.tools);
    }
    this.root.dataset.phase = phase;
    this.root.dataset.parked = String(this.parked);
    this.content.hidden = false;
    this.content.scrollTop = 0;
    this.tip.hidden = true;
    this.toastLife = 0;
    if (!keepVoice) {
      this.caption.hidden = true;
      this.remaining = 0;
    }
    this.refreshTools();
  }
  private setRideMenu(open: boolean) {
    if (!this.rideDrawer) return;
    this.rideDrawer.hidden = !open;
    get(this.content, '[data-do="arc-menu"]').setAttribute('aria-expanded', String(open));
    if (open) {
      this.rideDrawer.scrollTop = 0;
      get(this.rideDrawer, '[data-do="arc-seat"]').focus({ preventScroll: true });
    }
  }
  private refreshTools() {
    this.tools.innerHTML =
      (this.parked && (this.phase === 'walk' || this.phase === 'arcade')
        ? request('back-cab', icon('wheel') + ' <span>Back to cab</span>', 'btn secondary journal back-cab')
        : '') +
      (this.phase === 'walk' && this.pass.served.has(5)
        ? '<button class="round viewfinder" aria-label="Use Dave’s spare lens" title="Use camera" data-do="finder">' +
          icon('camera') +
          '</button>'
        : '') +
      (this.phase === 'walk' && !this.rideDrawer ? request('book', icon('book') + '<span>Journal</span>', 'btn secondary journal') : '') +
      muted(this.settings.muted) +
      request('pause', icon('pause'), 'round break');
    const camera = this.tools.querySelector<HTMLElement>('.viewfinder');
    if (camera) bindings.title(camera, 'V', 'walk', 'Use Dave’s spare lens');
    const back = this.tools.querySelector<HTMLElement>('.back-cab');
    if (back) {
      back.setAttribute('aria-label', 'Back to cab');
      bindings.title(back, 'B', 'walk', 'Back to cab');
    }
    this.tools.querySelector<HTMLElement>('[data-do="book"]')?.setAttribute('aria-label', 'Journal');
    get(this.tools, '.sound').setAttribute('aria-label', this.settings.muted ? 'Unmute sound' : 'Mute sound');
    get(this.tools, '.break').setAttribute('aria-label', 'Pause game');
  }
  private speak(id: string, key: string, caption = true) {
    this.cue = key;
    this.role = id;
    const [text, , seconds] = lines[id][key];
    // Opening a save or just looking inside from the cab must not change
    // the ticket. Both greetings repeat on every visit.
    if (!(id === 'dawn' && key === 'play') && !(id === 'nell' && key === 'cab')) this.pass.remember(id, key);
    this.remaining = this.length = seconds + 0.33;
    if (this.phase === 'talk' && this.world.focus >= 0 && townsfolk[this.world.focus]?.id === id) {
      this.world.portrait.speak(key, seconds);
      this.world.residents[this.world.focus].body.lips.start(id, key);
    }
    if (id === 'linnet') {
      this.world.linnet.mixer = this.sound.reels;
      this.world.linnet.speak(key);
    }
    if (id === 'finch') {
      this.world.finch.mixer = this.sound.reels;
      this.world.finch.speak(key);
    }
    if (id === 'moss') {
      this.world.moss.mixer = this.sound.reels;
      this.world.moss.speak(key);
    }
    this.sound.cue(id, key);
    this.caption.hidden = !caption;
    if (caption) this.caption.innerHTML = `<b>Nell</b> <span>${text}</span>`;
  }
  private notice(text: string, time = 2.72) {
    this.tip.hidden = !text;
    this.toastLife = text ? time : 0;
    this.tip.textContent = text;
  }
  private opening(replay: boolean) {
    this.replay = replay;
    this.walkRequested = false;
    this.nextAside = 0;
    this.driver.place(0);
    this.world.shot = 0;
    this.index = 0;
    this.introLine();
    this.sound.play('door');
  }
  private introLine() {
    if (this.index === 1 && this.walkRequested) return this.takeAisle();
    if (this.index >= boardingLines.length) {
      this.begin();
      return;
    }
    const i = this.index;
    this.world.set(i < 3 ? 'aisle' : 'vista');
    const action =
      i < 2 && !this.replay
        ? secondary('on-foot', 'Walk')
        : i === 2 && !this.pass.scarf
          ? primary('take-scarf', 'Pick up scarf')
          : '';
    this.mode('intro', reel(i, boardingLines.length, request('skip', 'Skip opening', 'text-link') + action + next));
    this.speak('nell', boardingLines[i]);
    this.advance = () => {
      this.index++;
      this.introLine();
    };
  }
  private requestWalk() {
    if (this.phase !== 'intro' || this.replay || this.index > 1 || this.walkRequested) return;
    this.walkRequested = true;
    if (this.index === 1) return this.takeAisle();
    // Let the ticket feed and the last step finish, even on an early tap.
    const btn = get(this.content, '[data-do="on-foot"]');
    btn.textContent = 'Walk ✓';
    btn.setAttribute('aria-pressed', 'true');
  }
  private takeAisle() {
    const w = this.world;
    const z =
      this.cue === 'seats' ? clamp(w.camera.position.z - 2.176, rowTwelve.z + 0.33, firstRow - 0.47) : firstRow - 0.47;
    this.pass.boarded = true;
    this.pass.save();
    this.driver.reset({ x: aisleX(z), z });
    this.walk();
    this.walkRequested = false;
    if (this.cue !== 'seats') this.speak('nell', 'seats');
    if (w.shot < 1.113) this.sound.play('door');
    this.nextAside = 2;
  }
  private begin() {
    this.walkRequested = false;
    this.nextAside = 0;
    if (!this.replay) {
      this.pass.boarded = true;
      this.pass.save();
    }
    this.driver.place(this.pass.stage);
    this.walk();
    this.sound.fx('punchCall');
    if (!this.replay && this.pass.scarf) this.speak('nell', 'wool');
  }
  private walk(patrol = false) {
    const w = this.world;
    if (w.view === 'seat' || this.phase === 'intro') w.yaw = w.pitch = 0;
    w.set('walk');
    const p = this.pass;
    this.driver.bridge = p.last === 'bridge';
    const fleet = this.collecting;
    w.gathering = fleet;
    this.mode(
      patrol ? 'bags' : 'walk',
      `${schedule(p, this.parked && !this.stereo, fleet ? w.following.length : -1, this.rolled)}
      <div class="learn">${this.lesson()}</div>
      <div class="joystick" aria-label="Walk"><div></div></div><button class="leap">${crest}<span>Fly</span></button>`,
    );
    this.content.classList.toggle('rolled', this.rolled && !patrol);
    if (!patrol) {
      this.placeName();
      const marks = punches(p);
      this.freshMark = marks & ~this.seenPass ? marks : 0;
    }
    this.input.lookX = w.yaw;
    this.input.lookY = w.pitch;
    const joystick = get(this.content, '.joystick');
    const move = (e: PointerEvent) => {
      const r = joystick.getBoundingClientRect(),
        x = (e.clientX - r.x - r.width / 2) / (0.34 * r.width),
        y = (e.clientY - r.y - r.height / 2) / (0.34 * r.height);
      const d = Math.max(1, Math.hypot(x, y));
      this.stick.right = x / d;
      this.stick.forward = -y / d;
      get(joystick, 'div').style.transform = `translate(${(x / d) * 54}%,${(y / d) * 54}%)`;
    };
    joystick.onpointerdown = (e) => {
      joystick.setPointerCapture(e.pointerId);
      move(e);
    };
    joystick.onpointermove = (e) => {
      if (joystick.hasPointerCapture(e.pointerId)) move(e);
    };
    joystick.onlostpointercapture = () => {
      this.stick.forward = this.stick.right = 0;
      get(joystick, 'div').style.transform = '';
    };
    const fly = get(this.content, '.leap');
    fly.onpointerdown = (e) => {
      if (patrol) this.cargo?.cancel(w);
      fly.setPointerCapture(e.pointerId);
      this.stick.fly = true;
      this.driver.fly();
    };
    fly.onlostpointercapture = () => {
      this.stick.fly = false;
    };
    if (!patrol) {
      if(this.stereo){
        const sign=document.createElement('button');
        sign.dataset.do='arcade';
        sign.className='arc-go';
        sign.innerHTML=playerIcon('steps')+' Lantern Arcade '+icon('right');
        sign.title='Walk the endless gallery of songs';
        // The aisle and the market each have a route card. Reduced
        // motion leaves Pip at row 12 until the player chooses to walk.
        get(this.content,'.mission:not([hidden])').append(sign);
      }
      this.buildMarkers();
    }
  }
  private targets() {
    const result: { p: Spot; h: number; key: string; label: string; verb: string }[] = [];
    cast.forEach((n, i) => {
      if (available(i, this.pass))
        result.push({
          p: n,
          h: this.world.locals[i].h + 0.62,
          key: 'go:' + i,
          label: n.name,
          verb: 'Talk to ' + n.name,
        });
    });
    result.push({
      p: nina,
      h: this.world.residents[printerIndex].h + 0.62,
      key: 'printer',
      label: 'Nina Tock',
      verb: 'Visit the print shop',
    });
    result.push({
      p: rowTwelve,
      h: 1.41,
      key: 'seat',
      label: 'Row twelve',
      verb: this.pass.scarf ? 'Visit row twelve' : 'Check the seat',
    });
    result.push({ p: rowFinch, h: 1.31, key: 'gazette', verb: 'Read the paper', label: 'Row three' });
    result.push({ p: rowMoss, h: 1.28, key: 'moss', verb: 'Talk to Mrs Moss', label: 'Row seven' });
    result.push({ p: rowNine, h: 1.34, key: 'hatbox', verb: 'Meet Miss Linnet', label: 'Row nine' });
    result.push({ p: paperSpot, h: 1.1, key: 'sheet', verb: 'Read the timetable', label: 'Row five' });
    stops.forEach((p, i) => {
      if (i === 2 && this.pass.reader === 4) return;
      result.push({
        p,
        h: 1.25,
        key: 'find:' + i,
        label: stopsText[i],
        verb:
          i === 0
            ? this.pass.reader === 2
              ? 'Return the book'
              : 'Read the library card'
            : i === 1
              ? this.pass.reader === 3
                ? 'Set out a saucer'
                : this.pass.reader === 4
                  ? 'Visit Marmalade'
                  : 'Inspect the teacup'
              : 'A cat in a suitcase',
      });
    });
    if (this.pass.ready)
      result.push({
        p: pressAt(this.pass),
        h: 2.75,
        key: 'press',
        label: this.pass.chapter!.destination,
        verb: 'Punch ticket',
      });
    if (!this.collecting && this.pass.stage>0)
      halts.forEach((h,i)=>{
        if(i<=this.pass.stage) result.push({p:h,h:.663,key:'platform:'+i,label:'Parcel trolley',verb:'Ride the trolley'});
      });
    if (this.collecting)
      chicks.forEach((c, i) => {
        if (!this.world.following.includes(i))
          result.push({
            p: c,
            h: 1.12,
            key: 'chick:' + i,
            label: ['Port', 'Starboard', 'Bite'][i],
            verb: 'Gather',
          });
      });
    return result;
  }
  private buildMarkers() {
    get(this.content, '.points').innerHTML = this.targets()
      .map((o) => request(o.key, o.label, 'tag'))
      .join('');
  }
  private tap(x: number, y: number) {
    for (const a of this.targets()) {
      const v = this.world.project(a.p, a.h * 0.54);
      if (v.visible && Math.hypot(v.x - x, v.y - y) < 49) {
        this.act(a.key);
        return;
      }
    }
    const to = this.world.pick(x, y);
    if (to) {
      this.arriving = '';
      this.bearing.stop();
      this.driver.go(to);
      this.sound.fx('button');
    }
  }
  private seek(to: Spot, arrival: string, radius = 1.39) {
    if (this.phase !== 'walk') this.walk();
    if (this.driver.y > 0.08) {
      this.notice('Land first to set a route.');
      return;
    }
    if (distance(this.driver, to) < radius + (arrival.startsWith('stand:') ? .152 : .39)) {
      this.reach(arrival);
      return;
    }
    if (this.driver.go(to, radius)) {
      this.steps.reset(this.driver);
      this.arriving = arrival;
      this.sound.fx('button');
      this.bearing.follow(to);
    } else this.notice('Try a little closer to the quay.');
  }
  private reach(key: string) {
    if (!key) return;
    this.arriving = '';
    this.driver.route = [];
    const [what, v] = key.split(':'),
      i = Number(v);
    if ((what==='platform'||what==='stand')&&this.phase==='walk'){
      const p=this.driver;
      if(!usable(this.pass.stage,i)||this.collecting||p.y>.08)return;
      const where=halts[i];
      if (distance(p,where)>.389){
        if(what==='platform')this.seek(where,'stand:'+i,.21);
        else this.notice('Come round to the brass step on the quay.');
        return;
      }
      this.world.set('barrow');
      this.mode('barrow',waiting(i,this.pass.stage,this.settings.touch));
      this.railway=new ParcelLine(this.world,this.content,i,(key,pitch)=>this.sound.fx(key,pitch));
      return;
    }
    if (what === 'postboat' && this.phase === 'walk') {
      const end=this.world.terminus;
      const stop=end.afloat(this.driver,this.pass.stage);
      if(!stop || stop.skipper.index !== i || this.driver.y>.09)return;
      end.packet=i;
      stop.skipper.hold(false);
      this.world.set('launch');
      this.mode('window',oldNote(i, stop.skipper.name, this.settings.touch));
      this.sound.fx('paper');
      this.advance=()=>this.walk();
      return;
    }
    if (what === 'counter' && this.phase === 'walk') {
      const desk = this.world.street.counters;
      const stop = desk.nearby(this.driver,this.pass);
      if(!stop || stop.shop!==i || this.driver.y>.09)return;
      desk.visit(stop);
      this.world.set('window');
      this.mode('window',counterTicket(i, this.settings.touch));
      this.sound.fx('paper');
      this.advance=()=>this.walk();
      return;
    }
    if (what === 'compose' && subject(i) && canHunt(this.pass, i)) {
      const side = this.world.street.trolleys.find((o) => o.service.portraitStop !== undefined)?.service.side;
      this.shoot(i, side);
      return;
    }
    if ((what === 'hand-in' || what === 'meet-cards' || what === 'pose-again') && distance(this.driver, nina) <= 2.5) {
      this.cardsAtShop(what === 'pose-again');
      return;
    }
    if (what === 'plant' && this.pass.cutting && distance(this.driver, atVisor) < 1.83) {
      this.garden();
      return;
    }
    if (
      what === 'visor' &&
      distance(this.driver, atVisor) < 1.83 &&
      this.pass.press.delivered &&
      this.prints.at(self)
    ) {
      this.world.set('visor');
      this.mode(
        'visor',
        `<div class="visor-tools">${secondary('photos', icon('book') + ' Album')}${primary('walk', 'Back ' + icon('right'))}</div>`,
      );
      this.speak('nell', 'saved');
      this.advance = () => this.walk();
      return;
    }
    if (what === 'quay' && this.stereo && !this.settings.reduced && !this.input.dragging) {
      this.bearing.glance({x: 0, z:-17}, -.226);
    }
    if (what === 'back-cab') this.unpark();
    if (what === 'hatbox' && distance(this.driver, rowNine) < 1.74) {
      this.world.focus = -1;
      this.world.set('hatbox');
      this.mode('hatbox', millinery());
      this.hat = new Hatbox(
        this.content,
        this.world.linnet,
        this.sound,
        (key) => this.speak('linnet', key, false),
        () => this.walk(),
      );
      this.advance = () => this.hat?.action('more');
      return;
    }
    if (what === 'gazette' && distance(this.driver, rowFinch) < 1.74) {
      this.world.focus = -1;
      this.world.set('gazette');
      this.mode('gazette', desk());
      this.editor = new Desk(this.content, this.world, this.sound, (key) => this.speak('finch', key, false));
      return;
    }
    if (what === 'moss' && distance(this.driver, rowMoss) < 1.74) this.visitMoss();
    if (what === 'sheet' && distance(this.driver, paperSpot) < 1.74) this.showSchedule();
    if (what === 'find' && stops[i] && distance(this.driver, stops[i]) < 1.74) this.browse(i);
    if (what === 'printer' && distance(this.driver, nina) <= 2.43) this.visitPrinter();
    if (what === 'seat' && distance(this.driver, rowTwelve) < 2.61) this.cab();
    if (what === 'go' && available(i, this.pass) && distance(this.driver, cast[i]) <= 2.43) this.talk(i);
    if (what === 'press' && this.pass.ready && distance(this.driver, pressAt(this.pass)) <= 2.66) this.depart();
    if (what === 'note' && clippings[i] && distance(this.driver, clippings[i]) < 1.94) this.note(i);
  }
  private placeName() {
    // Keep city names out of the aisle. The enamel plate above Pip provides
    // the row to match the routing label, even when walking towards the cab.
    const z = this.driver.z;
    const cabin = get(this.content, '.mission.aisle-card');
    const aboard = z > 7.36 && !this.collecting;
    if (cabin.hidden === aboard) {
      cabin.hidden = !aboard;
      const market = get(this.content, '.mission');
      market.hidden = aboard;
      get(this.content, '.kit').hidden = aboard;
      const arcade = this.content.querySelector('.arc-go');
      if (arcade) (aboard ? cabin : market).append(arcade);
    }
    if (!aboard) return;
    const name = get(cabin, '.mini');
    const label =
      (this.parked && !this.stereo ? 'Parked' : 'Line 13') +
      '   /   ' +
      (z < 14.89 ? 'Arcade' : 'Row ' + two(clamp(1 + Math.round((firstRow - z) / rowSpacing), 1, 12)));
    if (name.textContent !== label) {
      name.textContent = label;
      const onward = get(cabin, '[data-do="quay"] span');
      onward.textContent = z < 14.89 || this.pass.stage || this.pass.met.size ? 'Walk to town' : 'Walk on';
    }
  }
  private near() {
    this.placeName();
    const p = this.driver,
      w = this.world;
    const marks = this.targets();
    let pick = '',
      verb = '',
      best = 2.367;
    const tags = get(this.content, '.points').children as HTMLCollectionOf<HTMLButtonElement>;
    const pins: Parameters<typeof hangLabels>[2] = [];
    marks.forEach((o, i) => {
      const d = distance(p, o.p),
        el = tags[i];
      const shelf =
        o.key.startsWith('find:') || o.key === 'sheet' || o.key === 'moss' || o.key === 'gazette' || o.key === 'hatbox';
      if (d < best && (!shelf || d < 1.74) && !o.key.startsWith('chick')) {
        best = d;
        pick = o.key;
        verb = o.verb;
      }
      if (!el) return;
      const s = w.project(o.p, o.h);
      const side = innerWidth < 720 ? 1 : 0;
      const priority = this.arriving === o.key || o.key === 'press';
      const blocked =
        (o.key.startsWith('platform:') && !priority && (d>6.46||d<2.41)) ||
        (o.key === 'printer' && w.residents[printerIndex].screen.showing < 0.433) ||
        (o.key.startsWith('go:') && w.locals[+o.key.slice(3)].screen.showing < 0.433) ||
        (p.z > 5.71 && o.key !== 'seat' && !shelf) ||
        (shelf && (d < 2.37 || d > 4.05 || p.z < 7.4 || !priority)) ||
        (o.key === 'seat' && (d > (priority ? 6 : 3.92) || d < 2.36)) ||
        !s.visible ||
        s.x < 58 ||
        s.x > innerWidth - 58 ||
        s.y < 75 ||
        s.y > innerHeight - 66 ||
        d > (priority ? 31 : side ? 8.5 : 12.5) ||
        (!priority && this.pass.served.has(Number(o.key.split(':')[1])) && d > 6.81);
      if (!blocked) pins.push({ slot: i, priority: d - (priority ? 50 : 0), x: s.x, y: s.y });
    });
    const byCab = distance(p, atVisor) < Math.min(1.72, distance(p, rowFinch));
    if (this.pass.cutting && byCab && !this.parked) {
      pick = 'plant';
      verb = this.pass.watered ? 'Check the geranium' : 'Water the geranium';
    }
    if (
      (!this.pass.cutting || this.pass.watered) &&
      this.pass.press.delivered &&
      this.prints.at(self) &&
      byCab &&
      !this.parked
    ) {
      pick = 'visor';
      verb = 'Look at the visor';
    }
    if (this.parked && p.z > firstRow - 0.31) {
      pick = 'back-cab';
      verb = 'Take the wheel';
    }
    if (this.pass.chapter && distance(p, pressAt(this.pass)) < 2.23 && this.pass.ready) {
      pick = 'press';
      verb = 'Punch ticket';
    }
    if (!pick && p.y<.09 && !this.arriving && !p.route.length && !this.collecting) {
      const stop = w.street.counters.nearby(p,this.pass);
      if(stop) {
        pick='counter:'+stop.shop;
        verb='Visit '+shopNames[stop.shop];
      } else {
        const row = w.terminus.afloat(p,this.pass.stage);
        if(row) {
          pick='postboat:'+row.skipper.index;
          verb = (this.pass.letters & (1 << row.skipper.index) ? 'Reread post' : 'Boat post')+' · '+row.skipper.name;
        }
      }
    }
    this.nearby = pick;
    const btn = this.arriving ? 'cancel' : pick ? 'interact' : '';
    const name = btn + (this.arriving || verb);
    if (this.prompt !== name) {
      this.prompt = name;
      const call = !this.arriving && pick.startsWith('go:') && this.pass.served.has(+pick.slice(3));
      get(this.content, '.near').innerHTML = this.arriving
        ? this.steps.button(this.pass, this.arriving)
        : btn
          ? primary(btn, `${this.settings.touch ? '' : bindings.cap('E', 'walk') + ' '}${verb}`) +
            (call
              ? request(
                  'punchCall',
                  this.settings.touch ? 'Greet' : bindings.cap('H', 'walk') + ' Greet',
                  'btn secondary encore',
                )
              : '')
          : '';
    }
    const close = cast.find((n, i) => available(i, this.pass) && distance(p, n) < 4.88);
    if (close && this.primed !== close.id) {
      this.primed = close.id;
      this.sound.prime(close.id);
    }
    const learn = get(this.content, '.learn');
    const hide = !!btn || this.onFoot > 22 || !this.caption.hidden;
    if (learn.hidden !== hide) learn.hidden = hide;
    if (this.arriving) this.steps.render(this.content, p);
    if (this.rideDrawer) {
      // Keep a single nearby prompt or a wayfinding label. The residents
      // themselves remain direct tap targets, including when unlabelled.
      if (btn || !this.rideDrawer.hidden) pins.length = 0;
      else if (pins.length > 1) pins.sort((a, b) => a.priority - b.priority).splice(1);
    }
    hangLabels(this.root, tags, pins);
  }
  private onWalk(dt: number) {
    const p = this.driver,
      w = this.world,
      c = this.input.controls();
    const sideways = -c.steer + this.stick.right,
      forward = c.throttle - c.reverse + this.stick.forward;
    if (sideways || forward) {
      this.arriving = '';
      this.bearing.stop();
    }
    this.bearing.update(p, this.input, dt, this.settings.reduced);
    if (this.arriving && this.input.dragging) this.input.lookY = clamp(this.input.lookY, -0.31, 0.451);
    w.yaw = this.input.lookX;
    w.pitch = this.input.lookY;
    p.update(dt, sideways, forward, w.yaw, this.input.space || this.stick.fly);
    this.onFoot += dt;
    // Leave the passenger’s words and any receipt alone before stamping.
    if (this.freshMark && this.timer > .73 && !this.arriving && this.tip.hidden && this.caption.hidden) {
      this.seenPass = this.freshMark;
      this.freshMark = 0;
      this.sound.fx('stamp', 1.126);
      this.notice(this.seenPass === complete ? 'Nell’s watch  ·  Check Keepsakes' :
        'Nell’s round  ·  ' + count(this.seenPass) + ' / 13  ·  Keepsakes', 3.42);
    }
    if (this.nextAside && (this.pass.served.size || this.pass.stage)) this.nextAside = 0;
    if (this.nextAside && p.z <= speakAt[this.nextAside] && !this.remaining && !this.sound.speaking) {
      this.speak('nell', boardingLines[this.nextAside++]);
      if (this.nextAside === boardingLines.length) this.nextAside = 0;
    }
    if (this.arriving && this.arriving !== 'muster' && !p.route.length) this.reach(this.arriving);
    if (this.phase !== 'walk') return;
    if (this.arriving !== 'compose:1') requestStop(w);
    if (!p.y) {
      const note = clippings.findIndex(
        (n, i) => !this.pass.notes.has(i) && openNote(this.pass, i) && distance(n, p) < 1.02,
      );
      if (note >= 0) {
        if (this.arriving !== 'note:' + note && (this.arriving || p.route.length)) {
          this.pass.notes.add(note);
          this.pass.save();
          this.sound.play('ticket');
          w.sparkle(clippings[note]);
          this.notice('Ticket saved   •   ' + clippings[note].name);
          get(this.content, '.kit .mini:last-child').innerHTML = icon('ticket') + ' ' + this.pass.notes.size + '/9';
        } else {
          this.note(note);
          return;
        }
      }
    }
    if (this.collecting) {
      const i = chicks.findIndex((n, k) => !w.following.includes(k) && distance(n, p) < 1.58);
      if (i !== -1) {
        w.following.push(i);
        this.sound.fx('duck', 0.9 + 0.16 * i);
        w.sparkle(chicks[i], 0.48);
        this.buildMarkers();
        const n = w.following.length;
        get(this.content, '.ask b').textContent = n + '/3';
        if (n === 3) get(this.content, '[data-do="gather"]').textContent = 'Lead them to Kappa';
        this.notice(['Port', 'Starboard', 'Bite'][i] + ' joined the fleet!');
      }
      if (w.following.length === 3 && distance(p, cast[2]) < 2.445 && w.fleet.home) {
        this.complete(2);
        return;
      }
    }
    this.turn -= dt;
    if (this.turn <= 0) {
      this.turn = 15.6;
      if (this.onFoot > 5 && this.pass.stage > 0) this.sound.fx('whale', 0.76 + 0.31 * Math.cos(this.onFoot));
    }
    this.near();
  }

  private note(i: number) {
    const s = clippings[i];
    if (!s || this.pass.notes.has(i)) return;
    this.driver.route = [];
    this.pass.notes.add(i);
    this.pass.save();
    this.inspectSlip(i, false);
    this.sound.play('ticket');
    this.world.sparkle(s);
  }
  private inspectSlip(i: number, journal: boolean) {
    if (!this.pass.notes.has(i) || !clippings[i]) return;
    this.mode('page', looseTicket(this.pass, i, journal));
    inkBack(this.content, i);
    if (journal) this.sound.fx('paper');
    else if (readings[i]) this.speak('scraps', readings[i], false);
    this.advance = () => (journal ? this.act('return-slip') : this.walk());
  }
  // The Half Fare address works from either end of the aisle. Coming back
  // midway through a round picks up at the last completed timetable.
  private visitMoss() {
    this.driver.route = [];
    if (!this.pass.halfFare) return this.mossSays(['knees', 'fare', 'name', 'round', 'turn'], 0);
    if (this.pass.cutting) return this.mossSays(['growing', 'sunday'], 3);
    if (this.pass.halfFare === 4) return this.mossFinished(2);
    this.runTin(this.pass.halfFare - 1);
  }
  private mossSays(keys: string[], round: number) {
    const key = keys[0];
    const last = keys.length === 1;
    this.world.focus = -1;
    if (this.world.view !== 'moss') this.world.set('moss');
    const label = ['See the tin', 'First loaves', 'High water', 'Sunday service'][round];
    const gift = key === 'plant';
    this.mode('talk', mossQuote(key, last ? label : 'Next', gift ? 'Back to the aisle' : 'Later'));
    this.speak('moss', key, false);
    this.content.dataset.auto = last ? 'no' : 'yes';
    if (!this.pass.halfFare && key === 'turn') {
      this.pass.halfFare = 1;
      this.pass.save();
    }
    if (gift && !this.pass.cutting) {
      this.pass.cutting = true;
      this.pass.save();
      this.syncPortrait();
    }
    this.advance = last ? () => this.runTin(round) : () => this.mossSays(keys.slice(1), round);
  }
  private mossFinished(round: number) {
    if (round === 0) this.mossSays(['keeper', 'shift', 'spring'], 1);
    if (round === 1) this.mossSays(['wife', 'flour', 'flood', 'pin'], 2);
    if (round === 2) this.mossSays(['gale', 'home', 'plant'], 3);
  }
  private runTin(round: number) {
    const w = this.world,
      game = w.moss.tin.game;
    w.set('tin');
    game.start(round);
    this.mode('tin', tinTable(game, this.pass.halfFare - 1));
    this.toy = new TinControls(
      this.content,
      w,
      this.sound,
      (key) => this.speak('moss', key, false),
      (n, complete) => (complete ? this.mossFinished(n) : this.runTin(n)),
    );
    w.update(0, this.settings.reduced);
    this.toy.project();
  }
  private garden() {
    const watered = this.pass.watered;
    this.world.set('flower');
    this.mode(
      'flower',
      `<div class="in-bloom">
      <div class="pot-tag"><strong>Mr Gale’s geranium</strong><small>From Mrs Moss · Row seven</small></div>
      <div class="pot-nav">
       ${watered ? '' : primary('water', '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><path d="M12 2C9 7 5 11 5 15a7 7 0 1 0 14 0c0-4-4-8-7-13ZM9 14Q8 17 12 18"/></svg> Water it')}
       ${watered ? secondary('moss', 'Visit Mrs Moss') : ''}
       ${(watered ? primary : secondary)('walk', 'Back ' + icon('right'))}
      </div>
    </div>`,
    );
    this.advance = () => this.act(watered ? 'walk' : 'water');
  }
  private water() {
    if (this.phase !== 'flower' || !this.pass.cutting || this.pass.watered) return;
    this.pass.watered = true;
    this.pass.save();
    this.syncPortrait();
    if (!this.kettle) {
      this.kettle = new NightTea();
      this.world.bus.cutting.root.add(this.kettle.root);
    }
    this.advance = undefined;
    this.poured = this.timer;
    this.world.bus.cutting.bloom(0, Math.min(2, Math.floor(this.pass.served.size / 3)));
    this.sound.fx('wood', 1.471);
    const button = get<HTMLButtonElement>(this.content, '[data-do=water]');
    button.disabled = true;
    button.textContent = 'Watering…';
  }
  private tending(dt: number) {
    const t = this.timer - this.poured;
    const cross = (time: number) => t >= time && t - dt < time;
    const still = this.settings.reduced;
    const garden = this.world.bus.cutting;
    const growth = smooth(1.316, pourEnd, t);
    if (!still) this.kettle?.pose(t);
    garden.bloom(still ? 1 : growth, Math.min(2, Math.floor(this.pass.served.size / 3)));
    garden.step(
      dt,
      still,
      -1.212 * smooth(firstDrop, firstDrop + 0.29, t) * smooth(lastDrop, 2.101, t),
      -1.821 * Math.sin(12 * t) * smooth(lastDrop, 1.68, t),
    );
    for (let i = 0; i < 6; i++) if (cross(firstDrop + i * 0.251)) this.sound.fx('water', 0.945 + i * 0.071);
    if (cross(3.291)) this.sound.fx('wood', 0.886);
    if (t >= pourEnd || (still && t > firstDrop + 0.245)) {
      this.poured = -1;
      this.sound.fx('lamp', 1.225);
      this.content.querySelector('.pot-nav')!.innerHTML =
        secondary('moss', 'Visit Mrs Moss') + primary('walk', 'Back ' + icon('right'));
      this.advance = () => this.walk();
    }
  }
  // Nina has a workshop rather than a route ticket. Both projects can be
  // put down mid-way without changing a neighbour, a fare or an ending.
  private visitPrinter(replay = false) {
    const s = this.pass.press;
    this.npc = this.world.focus = printerIndex;
    this.driver.route = [];
    this.world.set('talk');
    if (!s.visited || replay) {
      this.printerSays(['hello', 'shop', 'drawing', 'ask'], () => this.printerCounter(), 'At the counter');
      return;
    }
    if (this.pass.notes.size === 9 && !s.printed) {
      this.typeset();
      return;
    }
    this.printerCounter();
  }
  private printerSays(keys: string[], done: () => void, label: string) {
    const s = this.pass.press;
    this.npc = this.world.focus = printerIndex;
    if (this.world.view !== 'talk') this.world.set('talk');
    const card = this.content.querySelector('.speak-box') !== null;
    const key = keys[0],
      last = keys.length === 1;
    if (!card) this.world.snap = true;
    const reply = request('voice', icon('sound'), 'replay-voice');
    const copy =
      key === 'visor' || key === 'copy' ? self : commissions.findIndex((n) => key === n.key && key !== 'still');
    const art = this.world.prints.at(copy);
    this.mode(
      'talk',
      `<section class="speak-box" aria-labelledby="speaker" style="--tag:${nina.colour}">
      <header>${seal(printerIndex)}<div><span class="mini">${nina.job}</span><h2 id="speaker">${nina.name}</h2></div>${reply}</header>
      ${art ? '<img class="copy-at-shop" data-contact="' + copy + '" alt="' + commissions[copy].title + '">' : ''}
      <p aria-live="polite">${lines.nina[key][0]}</p>
      <div class="answers"><span class="side-replies">${request('walk', 'Later', 'text-link')}</span>${last ? primary('next', label + ' ' + icon('right')) : next}</div>
    </section>`,
    );
    get(this.content, '.replay-voice').setAttribute('aria-label', 'Repeat dialogue');
    if (art) mountContacts(this.content, this.world.prints);
    this.speak('nina', key, false);
    this.world.speaking = true;
    this.content.dataset.auto = last ? 'no' : 'yes';
    if (key === 'ask' && !s.visited) {
      s.visited = true;
      this.pass.save();
    }
    if (key === 'swap' && !s.turned) {
      s.turned = true;
      this.pass.save();
    }
    this.advance = last ? done : () => this.printerSays(keys.slice(1), done, label);
  }
  private printerCounter() {
    const p = this.pass,
      s = p.press;
    const all = p.notes.size === 9;
    this.world.set('talk');
    this.world.snap = true;
    this.mode(
      'talk',
      `<section class="speak-box print-counter" style="--tag:${nina.colour}">
      <header>${seal(printerIndex)}<div><span class="mini">Clock Market</span><h2 id="speaker">Nina’s print shop</h2></div></header>
      <div class="proof-jobs">
       ${this.pass.served.has(5) ? request('atelier', icon('camera') + '<span><b>Postcards for Nell</b><small>' + receiver(p, this.world.prints) + '</small></span>' + icon('right'), 'proof-job photograph-job') : ''}
       ${request(s.printed ? 'impression' : all ? 'restore-art' : 'book-tickets', seal(printerIndex) + '<span><b>The school run</b><small>' + (s.printed ? 'See the print' : all ? 'Arrange the tickets' : p.notes.size + ' of 9 tickets found') + '</small></span>' + icon('right'), 'proof-job')}
      </div>
      <div class="answers"><span class="side-replies">${request('meet-printer', 'My story', 'text-link')}</span>${primary('walk', 'Back to town')}</div>
    </section>`,
    );
    this.content.dataset.auto = 'no';
    this.advance = () =>
      this.act(
        this.pass.served.has(5) && !s.delivered
          ? 'atelier'
          : s.printed
            ? 'impression'
            : all
              ? 'restore-art'
              : 'book-tickets',
      );
  }
  private cardsAtShop(retake = false) {
    const p = this.pass,
      s = p.press,
      roll = this.world.prints;
    if (!p.served.has(5)) return;
    this.driver.route = [];
    this.world.set('talk');
    this.npc = this.world.focus = printerIndex;
    const invite = () =>
      this.printerSays(
        ['cards', 'wonder', 'list', 'wait'],
        () => {
          s.invited = true;
          p.save();
          this.photos();
        },
        'See the list',
      );
    if (!s.visited) {
      this.printerSays(['hello', 'shop', 'drawing', 'ask'], invite, 'A second idea');
      return;
    }
    if (!s.invited) {
      invite();
      return;
    }
    if (roll.progress < 3) {
      this.photos();
      return;
    }
    const pose = () => this.printerSays(['still'], () => this.findPhoto(self), 'Get ready');
    if (!s.reviewed) {
      this.printerSays(
        ['boat', 'parcel', 'clock', 'waitPip'],
        () => {
          s.reviewed = true;
          p.save();
          pose();
        },
        'Turn it round',
      );
    } else if (!roll.at(self) || retake) pose();
    else if (!s.delivered) {
      s.delivered = true;
      p.save();
      this.sound.fx('stamp');
      this.printerSays(['visor', 'copy'], () => this.seePrint(self), 'Look at the set');
    } else this.photos();
  }
  private photos() {
    if (!this.pass.served.has(5)) return;
    this.world.set('walk');
    this.driver.route = [];
    this.mode('photos', album(this.pass, this.world.prints));
    mountContacts(this.content, this.world.prints);
    this.sound.fx('journal');
    this.advance = () => this.shoot();
  }
  private seePrint(index: number, back = false, confirm = false) {
    if (!this.world.prints.at(index)) return;
    this.world.set('walk');
    this.mode('picture', mountedPrint(this.world.prints, index, back, confirm));
    mountContacts(this.content, this.world.prints);
    this.sound.fx('paper');
    this.advance = () => this.photos();
  }
  private toCounter(goal = 'hand-in') {
    this.seek(nina, goal, 1.277);
  }
  private findPhoto(i: Subject) {
    if (!canHunt(this.pass, i)) return;
    this.walk();
    const mark = tripodMark(this.world, i);
    requestStop(this.world, mark);
    this.seek(mark, 'compose:' + i, 0.276);
  }
  private shoot(i?: Subject, side?: number) {
    if (!this.pass.served.has(5)) return;
    this.driver.route = [];
    this.mode('camera');
    this.field = new FieldCamera(
      this.content,
      this.canvas,
      this.world,
      this.world.prints,
      this.sound,
      (job) => {
        if (job === 'walk') this.walk();
        else if (job === 'return' || job === 'finish') this.toCounter();
        else this.photos();
      },
      i,
      side,
    );
    this.field.step(0, this.input.controls(), this.settings.reduced);
    this.sound.fx('switch');
  }
  private typeset(replay = false) {
    const s = this.pass.press;
    if (!s.visited || this.pass.notes.size !== 9) return;
    if (!s.turned) {
      this.printerSays(['thread', 'swap'], () => this.typeset(), 'Arrange tickets');
      return;
    }
    if (s.printed && !replay) {
      this.impression();
      return;
    }
    this.mode('typeset');
    this.proof = new MakePrint(
      this.content,
      this.pass,
      (cue) => this.sound.fx(cue),
      this.settings.reduced,
      () => {
        if (!replay) {
          s.printed = true;
          this.pass.save();
        }
        const handOver = () => {
          if (!replay) {
            this.world.sparkle(nina, 1.38);
            this.printerSays(['dad', 'portrait', 'rider'], () => this.impression(), 'See the print');
          } else {
            this.world.set('walk');
            this.impression();
          }
        };
        if (this.settings.reduced) {
          this.sound.fx('stamp');
          handOver();
          return;
        }
        this.world.set('printing');
        this.mode('pull', request('next', 'Skip ' + icon('right'), 'btn secondary pull-skip'));
        this.sound.fx('press');
        this.advance = handOver;
      },
      replay,
    );
  }
  private impression() {
    if (!this.pass.press.printed) return;
    this.mode('impression', impression());
    const image = get<HTMLImageElement>(this.content, '.rag-paper img');
    image.src = school()?.src ?? '';
    this.advance = () => this.walk();
    this.sound.fx('paper');
  }
  private talk(i: number) {
    if (i === 2 && this.collecting && this.world.following.length === 3 && !this.world.fleet.home) {
      this.arriving = 'muster';
      return;
    }
    this.npc = i;
    this.world.focus = i;
    this.world.set('talk');
    this.world.snap = true;
    const seen = this.pass.met.has(i);
    const solved = this.pass.served.has(i);
    if (i === 2 && this.collecting && this.world.following.length === 3) {
      this.complete(i);
      return;
    }
    const sequence = solved ? ['after'] : seen ? ['hint'] : ['hello', 'memory', 'hint'];
    if (this.pass.scarf === 1) {
      if (i === 0) {
        this.pass.scarf = 2;
        this.pass.save();
        this.sound.fx('journal');
        const memory = ['scarf', 'ends', 'warm'];
        if (solved) return this.dialog(memory, 'after');
        sequence.splice(seen ? 0 : 2, 0, ...memory);
      } else {
        const line = new Map([
          [1, 'zest'],
          [6, 'rag'],
          [8, 'wool'],
        ]).get(i);
        if (line) sequence.splice(seen || solved ? 0 : 1, 0, line);
      }
    }
    this.dialog(sequence, solved ? 'after' : 'help');
  }
  private dialog(sequence: string[], result: 'after' | 'help' | 'reward') {
    const i = this.npc,
      n = cast[i];
    const key = sequence[0],
      last = sequence.length === 1;
    const resume = i === 2 && this.collecting;
    if (key === 'hint' && !this.pass.met.has(i)) {
      this.pass.met.add(i);
      this.pass.save();
    }
    const ns = lines[n.id][key][0];
    const choice = result === 'help' ? 'try' : i === 9 ? 'pick' : 'walk';
    const action =
      result === 'help'
        ? resume
          ? 'Find ducklings'
          : 'Help out'
        : i === 9
          ? 'Choose a future'
          : this.pass.ready
            ? 'Back to the bridge'
            : 'Back to town';
    const concise = (label: string, short: string) =>
      `<span class="long-answer">${label}</span><span class="short-answer">${short}</span>`;
    const call =
      choice === 'walk'
        ? concise(action, 'Back')
        : choice === 'pick'
          ? concise(action, 'Choose')
          : resume
            ? concise(action, 'Find them')
            : action;
    const repeat = request('voice', icon('sound'), 'replay-voice');
    const mail =
      i === 5 && last && this.pass.served.has(5)
        ? request('air', seal(8) + 'Fly with Marigold' + icon('arrow'), 'side-trip')
        : '';
    const options =
      (last && result === 'reward' ? request('gift:' + i, concise('Look closer', 'Inspect'), 'text-link') : '') +
      (result === 'help' ? request('later', 'Later', 'text-link') : '') +
      (last && result !== 'reward' ? request('hear', concise('My story', 'Story'), 'text-link') : '') +
      (result === 'after'
        ? request('try', concise(i === 5 ? 'New photos' : 'Play again', i === 5 ? 'Retake' : 'Replay'), 'text-link')
        : '');
    const badge = result === 'reward' ? 'Gift • ' + n.keepsake : n.job;
    this.mode(
      'talk',
      `<section class="speak-box" aria-labelledby="speaker" style="--tag:${n.colour}">
      <header>${seal(i)}<div><span class="mini">${badge}</span><h2 id="speaker">${n.name}</h2></div>${repeat}</header>
      <p aria-live="polite">${ns}</p>
      ${mail}
      <div class="answers"><span class="side-replies">${options}</span>${last ? primary(choice, call + ' ' + icon('right')) : next}</div>
    </section>`,
    );
    const repeatLine = get(this.content, '.replay-voice');
    repeatLine.setAttribute('aria-label', 'Repeat dialogue');
    repeatLine.setAttribute('title', 'Repeat this line');
    if (i === 5 && key === 'solved' && this.world.album.contact(2)) {
      const print = document.createElement('img');
      print.className = 'dave-proof';
      print.alt = 'Minnow with a ticket on his tail';
      print.src = this.world.album.contact(2);
      const card = get(this.content, '.speak-box');
      card.insertBefore(print, card.querySelector('p'));
    }
    this.speak(n.id, key, false);
    this.world.speaking = true;
    this.advance = last ? () => this.act(choice) : () => this.dialog(sequence.slice(1), result);
    this.content.dataset.auto = last ? 'no' : 'yes';
  }
  private play() {
    if (this.npc === 2) {
      if (!this.collecting) {
        if (this.pass.served.has(2)) this.world.fleet.reset(false);
        else this.world.following.length = 0;
      }
      this.collecting = true;
      this.walk();
      this.sound.fx('duck');
      this.notice('Walk close to the ducklings so they follow you.');
      return;
    }
    const id = this.npc;
    this.mode('game');
    const a = (this.workshop = new Workshop(
      id,
      this.world,
      this.sound,
      () => this.complete(id),
      () => this.later(),
      this.settings.reduced,
    ));
    this.content.append(a.node);
  }
  private later() {
    this.walk();
    this.speak('dawn', 'other');
  }
  private complete(i: number) {
    const unlocked = this.pass.ready;
    if (i === 5) this.world.album.develop();
    if (i === 2) this.collecting = this.world.gathering = false;
    const awarded = this.pass.complete(i);
    this.npc = i;
    this.world.focus = i;
    this.world.set('talk');
    this.world.snap = true;
    const welcome = () => {
      if (i === 2) this.world.fleet.beginCount();
      if (!awarded) return this.dialog(['solved', 'after'], 'after');
      this.sound.fx('stamp');
      this.world.sparkle(cast[i], 1.5);
      this.dialog(['solved', 'relic'], 'reward');
    };
    if (i === 2 && !this.world.fleet.formed) {
      // Let them file into frame before Kappa starts to count. No
      // modal over the action. A second tap can advance to the line.
      this.mode('talk');
      this.content.dataset.auto = 'fleet';
      this.advance = welcome;
    } else welcome();
    if (!awarded) return;
    if (!unlocked && this.pass.ready) this.notice('Dispatch unlocked   •   ' + this.pass.chapter!.destination, 4.89);
  }
  private browse(i: number) {
    this.driver.route = [];
    const n = this.pass.reader;
    if (i === 0) {
      if (!n) this.mark(1);
      if (n === 2) {
        this.mark(3);
        this.sound.fx('stamp');
        this.aside('ledger', 'returnBook', 'find:1', 'Visit Night Teas');
      } else if (n >= 3) {
        this.aside('ledger', 'returnBook', 'find:1', n === 3 ? 'Visit Night Teas' : 'Visit Marmalade');
      } else {
        this.sound.fx('paper');
        this.aside('ledger', 'card', 'find:2', 'Visit row ten');
      }
    } else if (i === 1) {
      if (n === 3) {
        this.mark(4);
        this.world.bus.reader.setSaucer();
        this.sound.fx('china');
        this.aside('serve', 'saucer', 'walk', 'Back to the aisle');
      } else if (n === 4) {
        this.sound.fx('purr');
        this.aside('tea', 'curled', 'read:0', 'Read again');
      } else {
        this.sound.fx('steam');
        this.aside('tea', 'tea', 'find:' + address(n), readerText[n]);
      }
    } else if (n === 2) {
      this.aside('cat', 'cat', 'find:0', 'Return the book');
    } else {
      this.sound.fx('purr');
      this.aside('cat', 'reader', 'read:0', 'Read aloud');
    }
  }
  private mark(reader: number) {
    if (reader <= this.pass.reader) return;
    this.pass.reader = reader;
    this.pass.save();
  }
  private read(i: number) {
    if (i === 0) {
      this.sound.fx('paper');
      this.aside('read', 'page', 'read:1', 'Turn the page');
    } else if (i === 1) {
      this.sound.fx('paper', 0.88);
      this.aside('read', 'page2', 'read:2', 'Close the book');
      this.world.bus.reader.turn();
    } else {
      this.mark(2);
      this.sound.fx('purr');
      const n = this.pass.reader;
      this.aside(
        n === 4 ? 'tea' : 'cat',
        'cat',
        n === 2 ? 'find:0' : 'walk',
        n === 2 ? 'Return the book' : 'Back to the aisle',
      );
    }
  }
  private showSchedule() {
    this.world.set('sheet');
    this.world.bus.timetable.show(this.pass);
    this.mode('sheet', scheduleDesk());
    get(this.content, '.run-slip header').append(this.tools);
    this.sound.fx('paper');
    this.describeSheet();
    this.advance = () => this.act(this.world.bus.timetable.back ? 'turn-sheet' : 'station:1');
  }
  private describeSheet() {
    scheduleText(get(this.content, '.run-slip'), this.world.bus.timetable);
  }
  private station(n: number) {
    const sheet = this.world.bus.timetable;
    if (sheet.back) return;
    const i = (n + stopKeys.length) % stopKeys.length;
    const punch = sheet.count;
    sheet.select(i);
    this.sound.hush();
    if (sheet.count > punch) this.sound.fx('stamp', 1.57 - 0.029 * i);
    this.speak('stops', stopKeys[i], false);
    this.describeSheet();
  }
  private aside(view: Look, cue: string, choice: string, action: string) {
    this.world.set('aside');
    this.world.bus.reader.set(view);
    this.mode('reader', libraryDesk(view, cue, choice, action, this.world.bus.reader));
    get(this.content, '.night-copy header').append(this.tools);
    this.pad = get(this.content, '[data-do="scratch"]');
    this.speak('nell', cue, false);
    this.advance = () => this.act(choice);
  }
  private cab() {
    const p = this.pass,
      w = this.world;
    this.driver.route = [];
    w.set('seat');
    if (!p.scarf) w.bus.sniff();
    this.mode('seat', seatTwelve(p));
    this.advance = () => (p.scarf ? this.walk() : this.act('take-scarf'));
    if (!p.scarf) {
      this.sound.fx('sniff');
      this.speak('nell', 'loose', false);
    } else this.sound.fx('journal');
  }
  private depart(stage = this.pass.stage) {
    const c = chapters[stage];
    if (!c || stage > this.pass.stage || (stage === this.pass.stage && !this.pass.ready)) return;
    this.trip = stage;
    this.mode(
      'depart',
      routeCard(this.pass, this.game.route, stage, this.settings.touch, this.parked, this.phase === 'seat'),
    );
    this.sound.fx('press');
    if (stage === this.pass.stage) this.world.terminus.punch(stage);
    if (stage === this.pass.stage) this.speak('nell', c.unlock, false);
    this.advance = () => this.act('road');
  }
  private drive(ride: boolean) {
    if (this.trip >= this.pass.stage && !this.pass.ready) return;
    this.sound.hush();
    this.sound.enter(false);
    this.root.hidden = true;
    this.input.clear();
    this.world.set('walk');
    this.world.snap = true;
    this.parked = false;
    this.onDrive(this.trip, ride);
  }
  arrive(hits: number, trip = this.pass.stage) {
    if (trip < this.pass.stage) {
      this.pass.improveTrip(trip, hits);
      this.enter();
      this.notice(chapters[trip].destination + '   •   ' + hits + ' of 3 amber lights');
      return;
    }
    if (!this.pass.arrive(hits)) return;
    this.enter(true);
  }
  private book(page: number) {
    this.world.set('walk');
    this.driver.route = [];
    this.mode('book', journal(this.pass, this.driver, page, this.game.profile, this.collecting));
    this.sound.fx('journal');
    if (page === 1 && this.pass.served.has(5)) {
      const album = this.world.album.prints;
      this.content.querySelectorAll<HTMLImageElement>('[data-print]').forEach((image, i) => {
        if (album[i]) {
          image.src = album[i];
          image.hidden = false;
        } else image.closest('button')!.disabled = true;
      });
    }
    if (page === 1) bindCollection(this.content);
    if (page === 4) {
      passProof(this.content, this.pass);
      this.sound.fx('paper');
    }
    if (page === 0) {
      if (this.collecting) this.content.querySelector('[data-do^="stand:"]')?.remove();
      bindPlan(this.content, this.pass, this.driver);
    }
  }
  private futures() {
    if (!this.pass.served.has(9)) return;
    const p = this.pass;
    this.world.set('walk');
    this.world.snap = true;
    this.mode('pick', chooseStop(p));
    if (p.all) this.speak('hermit', 'after', false);
  }
  private end(which: Ending) {
    if (!this.pass.ending(which)) return;
    this.storyEnd = which;
    this.index = 0;
    this.world.finale.setting = 'ending';
    this.world.set('outro');
    this.world.sparkle(cast[9], 2.413);
    this.endingLine();
    this.sound.fx('gate');
    this.sound.fx('press', 0.5);
  }
  private endingLine() {
    if (this.index === 3) {
      this.credits();
      return;
    }
    const which = this.storyEnd;
    this.mode('ending', reel(this.index, 3, request('credits', 'Skip', 'text-link') + next, which));
    this.world.shot = this.index;
    this.speak('dawn', [which, which + '2', 'thanks'][this.index]);
    if (this.index === 1) this.sound.fx(({ land: 'flap', roam: 'stamp', bridge: 'whale' } as const)[which]);
    else if (this.index === 2) this.sound.fx('punchCall');
    this.advance = () => {
      this.index++;
      this.endingLine();
    };
  }
  private stageCurtain(setting: 'credits' | 'photo') {
    const w = this.world;
    w.shot = 2.42;
    w.finale.setting = setting;
    w.snap = true;
    w.update(0, this.settings.reduced);
  }
  private credits() {
    const returning = this.phase === 'crew';
    this.mode('credits', curtainCall(this.pass, this.storyEnd));
    this.stageCurtain('credits');
    if (!returning) this.sound.fx('star');
  }
  private crew() {
    if (this.phase !== 'credits') return;
    this.mode('crew', souvenir());
    this.stageCurtain('photo');
    this.sound.fx('stamp');
  }
  printCrew(room?: Darkroom) {
    exposeCrew(this.content, this.canvas, this.storyEnd, this.pass, room);
  }
  // A simultaneous playfield. A second persistent bus or a second route
  // clock would drift from the outside world. Keep ticking the actual Trip
  // on guided controls while keyboard/touch steer Pip along the quay.
  luggage() {
    if (this.arcade && !this.paused) return this.act('arc-wheel');
    if (this.parked && this.phase === 'walk' && !this.paused) {
      this.unpark();
      return;
    }
    if (this.paused || this.game.mode !== 'drive') return;
    if (this.rounding) {
      this.returnToRoad();
      return;
    }
    if (this.game.freeDrive && !this.game.tour && this.game.course === 'city') {
      if (this.game.canWalk) this.enter(false, true);
      else this.hud.toast('Stop the bus to walk inside', 'info');
      return;
    }
    const trip = this.game.tour,
      w = this.world;
    if (!trip || !w || trip.opening || trip.packed || trip.remaining <= 65 || !trip.ride) return;
    const cargo = (this.cargo ??= new Luggage(w.scene));
    cargo.enter(trip);
    trip.patrol = true;
    this.hud.showDrive(false);
    this.root.hidden = false;
    this.driver.place(trip.stage);
    w.yaw = w.pitch = 0;
    w.snap = true;
    this.onFoot = 0;
    this.collecting = false;
    w.gathering = false;
    this.sound.enter(true);
    this.walk(true);
    this.sound.fx('gate');
    this.prize = this.cargoWarning = false;
    this.cargoVoice = 'teach';
    const mission = get(this.content, '.mission');
    mission.innerHTML = `<div class="mini">Lost property</div><h3>${cargo.title}</h3>
      <div class="ask cargo-progress" role="status"></div>
      <div class="slips">${request('pursue', 'Follow tracks', 'slip road')}</div>`;
    const learn = get(this.content, '.learn');
    learn.innerHTML = bindings.keysIn(
      '<kbd>WASD</kbd> Move    <kbd>Space</kbd> Fly    <kbd>E</kbd> Follow tracks',
      'walk',
    );
    const mirror = document.createElement('div');
    mirror.className = 'street-view';
    mirror.innerHTML = `<div class="road-feed"></div><div class="road-return">
      ${request('front', (this.settings.touch ? '' : bindings.cap('B', 'walk') + ' ') + 'Back to road', 'slip')} <span></span></div>`;
    this.content.append(mirror);
    this.movingView = get(mirror, '.road-feed');
    get(this.content, '.kit').hidden = true;
    get(this.content, '.points').innerHTML = request('pursue', '◆', 'tag cargo-pin');
    get(this.content, '.cargo-pin').setAttribute('aria-label', 'Follow suitcase');
    this.speak('bags', 'start' + trip.stage);
    this.cargoCount();
  }
  private followCase() {
    if (!this.rounding || !this.cargo || this.cargo.caught || this.cargo.moving) return;
    if (this.cargo.chasing) {
      this.cargo.cancel(this.world);
      this.bearing.stop();
      return;
    }
    this.cargo.chase(this.world);
    this.bearing.follow(this.cargo.target);
    this.sound.fx('step');
  }
  private cargoCount(newHat = false) {
    const c = this.cargo!;
    get(this.content, '.cargo-progress').textContent = c.caught
      ? newHat
        ? 'Three safe! A hat for row twelve.'
        : 'All three safely aboard!'
      : c.count + ' / 3    ·    Catch the cases';
    get(this.content, '[data-do="pursue"].road').hidden = c.caught;
    if (c.caught) {
      get(this.content, '.mission .slips').innerHTML = primary('front', 'Back to road');
      get(this.content, '.learn').hidden = true;
    }
  }
  // The same bus, with its position, damage and passengers untouched.
  private unpark(windowSeat = false,walking=false) {
    if (!this.parked) return;
    this.pause(false);
    if(this.arcade) {
      this.arcade.leave();
      this.phase='walk';
    }
    this.stereo = undefined;
    this.rideDrawer = undefined;
    this.parked = false;
    this.sound.hush();
    this.sound.enter(false);
    this.sound.reels?.air(false);
    this.input.clear();
    this.input.resetLook();
    this.game.mode = 'drive';
    this.root.hidden = true;
    this.content.innerHTML = '';
    this.world?.set('walk');
    this.hud.showDrive(true);
    if(walking)return;
    this.game.snapCamera();
    this.sound.fx('button');
    if (!windowSeat) this.hud.toast('Back at the wheel', 'info');
  }
  private returnToRoad() {
    if (!this.rounding) return;
    const trip = this.game.tour!;
    this.movingView = undefined;
    this.cargo?.exit();
    trip.patrol = false;
    this.sound.hush();
    this.sound.enter(false);
    this.root.hidden = true;
    this.content.innerHTML = '';
    this.phase = 'walk';
    this.world.set('walk');
    this.world.snap = true;
    this.input.clear();
    this.hud.showDrive(true);
    this.game.snapCamera();
    this.sound.fx('gate');
    if (trip.remaining > 45 && !trip.opening)
      this.hud.toast('Luggage returned  ·  ' + this.cargo!.count + ' / 3', 'info');
    trip.hint();
  }
  private round(dt: number) {
    const c = this.cargo!,
      trip = this.game.tour!,
      w = this.world;
    this.game.update(dt, { throttle: 0, brake: 0, steer: 0 });
    if (!this.rounding) return;
    if (trip.remaining < 18 || trip.opening) {
      this.returnToRoad();
      return;
    }
    const input = this.input.controls(),
      p = this.driver;
    const side = -input.steer + this.stick.right,
      fwd = input.throttle - input.reverse + this.stick.forward;
    if (side || fwd || !c.chasing) {
      this.bearing.stop();
      if (side || fwd) c.cancel(w);
    }
    this.bearing.update(p, this.input, dt, this.settings.reduced);
    w.yaw = this.input.lookX;
    w.pitch = this.input.lookY;
    p.update(dt, side, fwd, w.yaw, this.input.space || this.stick.fly);
    w.update(dt, this.settings.reduced);
    const caught = c.step(w, this.game.bus, dt, this.settings.reduced);
    const learn = get(this.content, '.learn');
    learn.hidden = this.timer > 6 || c.caught;
    if (caught) {
      this.sound.fx('stamp', 0.82 + c.count * 0.15);
      const wings = this.pass.wings;
      const newHat = this.pass.luggage[c.stage] < 3 && c.caught;
      this.pass.repack(c.stage, c.count);
      this.cargoCount(newHat);
      this.prize = !wings && this.pass.wings;
      if (c.caught) {
        trip.packed = true;
        this.sound.fx('arch');
      }
      this.cargoVoice = ['', 'one', 'two', 'done'][c.count] + c.stage;
    }
    const pin = get(this.content, '.cargo-pin');
    const marker = w.project(c.point, 2.78);
    pin.hidden =
      c.caught ||
      c.moving ||
      !marker.visible ||
      marker.x < 26 ||
      marker.x > innerWidth - 26 ||
      marker.y < 83 ||
      marker.y > innerHeight - 35;
    if (!pin.hidden)
      pin.style.transform = `translate(${Math.round(marker.x)}px,${Math.round(marker.y)}px) translate(-50%,-100%)`;
    if (!c.caught) {
      const b = get(this.content, '[data-do="pursue"].road'),
        label = c.chasing ? 'Stop following' : 'Follow tracks';
      if (b.textContent !== label) b.textContent = label;
    }
    const metres = Math.ceil(trip.remaining) + ' m';
    const readout = get(this.content, '.road-return span');
    if (readout.textContent !== metres) readout.textContent = metres;
    if (trip.remaining < 98 && !this.cargoWarning) {
      this.cargoWarning = true;
      if (!this.cargoVoice && !this.prize) this.cargoVoice = 'soon';
    }
    if (!this.remaining && !this.sound.speaking) {
      this.caption.hidden = true;
      if (this.cargoVoice) {
        this.speak('bags', this.cargoVoice);
        this.cargoVoice = '';
      } else if (this.prize) {
        this.prize = false;
        this.speak('bags', 'clean');
      }
    }
  }
  private post() {
    if (!this.pass.served.has(5)) return;
    this.mode('post', office(this.pass, this.settings.touch));
    this.speak('sky', 'rack');
    this.advance = () =>
      this.launch(
        Math.max(
          0,
          this.pass.mail.findIndex((n) => n < 0),
        ),
      );
  }
  private launch(i: number, assist = false) {
    if (!this.pass.served.has(5) || !Number.isInteger(i) || !letters[i]) return;
    const a = (this.air ??= new HighRoad());
    a.reset(i, assist);
    a.uniform(this.pass.wings, this.pass.postman, this.pass.pressCard);
    this.postHat = false;
    a.camera.aspect = innerWidth / Math.max(1, innerHeight);
    this.mode('air', cockpit(a.flight, this.settings.touch));
    this.dashboard = new Dashboard(this.content, a.flight);
    this.flightVoice = 0;
    this.bestDelivery = false;
    this.wingbeat = 0;
    this.sound.fx('sail');
    this.speak('sky', 'start' + i);
    a.update(0, this.settings.reduced);
  }
  private fly(dt: number) {
    const a = this.air!,
      f = a.flight;
    const ready = !this.remaining && (!this.sound.speaking || this.timer > this.length + 3);
    if (ready) this.caption.hidden = true;
    if (this.phase === 'reply') {
      if (ready && this.postHat && this.cue === 'done' + f.course) this.speak('bags', 'cape');
      else if (ready && f.score === 13 && this.cue !== 'sweep') this.speak('sky', 'sweep');
      f.end += dt;
      a.update(f.t + this.timer, this.settings.reduced);
      return;
    }
    const ui = this.dashboard!;
    const c = this.input.controls();
    const beforeLanding = f.end;
    const hit = f.step(dt, {
      right: -c.steer,
      up: c.throttle - c.reverse,
      boost: ui.boost || this.input.space,
      target: ui.aim,
    });
    if (hit) {
      if (hit === 'stamp' || hit === 'centre') {
        this.sound.fx(
          hit === 'centre' ? 'crystal' : 'lamp',
          Math.pow(2, [0, 2, 4, 7, 9, 12, 14][(f.chain - 1) % 7] / 12) * 0.74,
        );
        if (f.chain % 5 === 0) this.sound.fx('whale', 1.18);
      } else this.sound.fx(hit === 'edge' ? 'bump' : 'flap', 0.81);
    }
    if (!f.home && f.t >= this.wingbeat) {
      this.sound.fx('wind', 1 + f.boost * 0.87);
      this.wingbeat = f.t + 1.15;
    }
    if (this.flightVoice === 0 && ready) {
      this.flightVoice = 1;
      this.speak('sky', 'go');
    }
    if (this.flightVoice === 1 && f.s >= flightLength - 151) {
      this.flightVoice = 2;
      this.speak('sky', 'near');
    }
    const passed = (at: number) => beforeLanding < at && f.end >= at;
    if (passed(postTime.hook)) this.sound.fx('gear', 0.86);
    if (passed(postTime.land)) {
      this.sound.fx('stamp');
      this.sound.fx('star');
      const before = this.pass.postman;
      this.bestDelivery = this.pass.deliver(f.course, f.score, f.proof);
      this.postHat = !before && this.pass.postman;
    }
    if (f.home) {
      if (f.course === 0)
        postTime.taps.forEach((at, k) => {
          if (passed(at)) this.sound.fx('wood', k === 2 ? 0.69 : 1.08);
        });
      else if (passed(postTime.taps[0])) this.sound.fx(f.course === 1 ? 'lamp' : 'steam', 0.89);
    }
    if (f.home && !this.content.hidden) this.content.hidden = true;
    a.update(f.t, this.settings.reduced);
    ui.update(a.camera, a.capOnScreen);
    if (f.end >= postTime.reply) {
      this.mode('reply', reply(this.pass, f, this.bestDelivery));
      this.speak('sky', 'done' + f.course);
      this.advance = () => this.post();
    }
  }
  private lesson() {
    return this.settings.touch
      ? 'Tap a neighbour to walk over. Drag to look.'
      : bindings.keysIn(
          '<kbd>WASD</kbd> Walk   <kbd>Space</kbd> Fly   <kbd>E</kbd> Talk   <kbd>H</kbd> Greet   <kbd>J</kbd> Journal   ·   <kbd>Drag</kbd> Look',
          'walk',
        );
  }
  pause(on = true) {
    if (!this.active || this.beginning || on === this.paused) return;
    this.paused = on;
    if (this.phase === 'reader') this.world.bus.reader.leaf.cancel();
    this.input.clear();
    this.stick = { forward: 0, right: 0, fly: false };
    this.field?.release();
    this.dashboard?.release();
    this.content.inert = on;
    this.tools.inert = on;
    this.pausedBox.hidden = !on;
    this.sound.pause(on);
    if (on) {
      const location = this.rounding
        ? 'Lost property'
        : this.above
          ? 'Air mail'
          : this.parked
            ? this.arcade ? 'Lantern Arcade' : this.stereo ? 'Alderwick' : 'Parked'
            : title(this.pass.stage);
      this.pausedBox.innerHTML = rest(this.pass, location, this.parked, this.settings.muted, !!this.arcade);
      hangCover(this.pausedBox, this.arcade ? this.stereo?.frame() ?? null : undefined);
      this.pausedBox.scrollTop = 0;
      get(this.pausedBox, '[data-do="resume"]').focus({ preventScroll: true });
    } else {
      if(this.arcade)this.arcade.restoreGaze();
      else {
        this.input.lookX = this.world.yaw;
        this.input.lookY = this.world.pitch;
      }
      this.sound.fx('button');
    }
  }
  /** A save can be loaded on the platform or during a break, including
   * a parked walk. Discard any active puzzle before resuming at a landing. */
  resumeSave() {
    this.game.selected = this.game.profile.unlocked;
    if (this.active) this.quit();
    else this.game.showTitle();
    this.input.clear();
    this.syncPortrait();
    if (this.pass.boarded) this.enter();
  }
  reflectPreferences() {
    this.deck?.sync();
    const learn = this.content.querySelector('.learn');
    if (learn && this.phase === 'walk') learn.innerHTML = this.lesson();
    if (!this.active) return;
    const muted = this.settings.muted;
    const iconName = muted ? 'quiet' : 'sound';
    const m = this.tools.querySelector('.sound');
    if (m) {
      m.innerHTML = icon(iconName);
      m.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    }
    const button = this.content.querySelector('.puzzle-mute');
    if (button) button.innerHTML = icon(iconName);
    const silence = this.pausedBox.querySelector('[data-do="mutepause"]');
    if (silence) silence.innerHTML = icon(iconName) + '<span>' + (muted ? 'Unmute' : 'Mute') + '</span>';
    for (const b of this.content.querySelectorAll<HTMLElement>('[data-do^="option:"]')) {
      const key = b.dataset.do!.slice(7) as Setting;
      const value = b.querySelector('b');
      if (value) value.textContent = this.settings[key] ? 'On' : 'Off';
      b.setAttribute('aria-checked', String(this.settings[key]));
    }
  }
  private quit() {
    this.deck?.close();
    this.deck = undefined;
    this.leaveCounter();
    this.field?.close();
    this.field = undefined;
    if(this.world)requestStop(this.world);
    this.pause(false);
    this.input.clear();
    this.root.hidden = true;
    this.cargo?.exit();
    this.movingView = undefined;
    this.sound.hush();
    this.sound.enter(false);
    this.sound.reels?.air(false);
    this.parked = false;
    this.game.showTitle();
  }
  private act(code: string) {
    if (!this.active || this.beginning) return;
    const [doIt, value] = code.split(':'),
      i = Number(value);
    if (doIt === 'locker' && (this.paused || this.phase === 'book' || this.phase === 'page')) {
      this.hud.onLocker();
      return;
    }
    if (doIt === 'title') {
      this.arcade?.leave();
      this.quit();
      return;
    }
    if (doIt === 'arcade' && this.phase==='walk' && !this.paused && this.stereo) {
      this.input.clear();
      this.bearing.stop();
      this.driver.route=[];
      this.sound.hush();
      this.caption.hidden=true;
      const fromAisle = this.driver.z > 7.36 && !this.collecting;
      this.mode('arcade', '<p class="arc-lyric" hidden lang="en"></p>');
      if (fromAisle) {
        const back = get(this.content, '[data-do="market"]');
        back.title = 'Return to the aisle';
        back.setAttribute('aria-label', 'Return to the aisle');
        get(back, 'span').textContent = 'Long Aisle';
      }
      this.gallery??=new LanternArcade(this.input,this.sound,this.content);
      this.gallery.enter(this.stereo,this.settings.reduced);
      return;
    }
    if(doIt==='market' && this.arcade && !this.paused) {
      this.prepareInterior();
      this.walk();
      this.world.snap=true;
      this.world.update(0,this.settings.reduced);
      return;
    }
    if (doIt === 'arc-menu' && this.rideDrawer && !this.paused) return this.setRideMenu(!!this.rideDrawer.hidden);
    // A paused gallery still belongs to Line 13. Unfreeze the existing
    // walk before setting its destination, even after losing window focus.
    if (doIt === 'back-cab' && this.arcade && this.paused) this.pause(false);
    if (this.arcade && !this.paused && ['arc-seat','arc-wheel','arc-stop','back-cab'].includes(doIt)) {
      this.setRideMenu(false);
      return this.arcade.action(doIt === 'back-cab' ? 'arc-wheel' : doIt);
    }
    if (doIt === 'arc-seat' && this.rideDrawer && this.stereo && this.parked && !this.paused) {
      const ride = this.stereo;
      this.unpark(true);
      ride.windowSeat();
      return;
    }
    if (doIt === 'back-cab') {
      this.unpark();
      return;
    }
    if (this.arcade && !this.paused && ['prior-bay', 'next-bay', 'stroll'].includes(doIt)) {
      return this.arcade.action(doIt);
    }
    if (doIt === 'resume') {
      this.pause(false);
      return;
    }
    if (doIt === 'mute' || doIt === 'mutepause') {
      this.toggle('muted');
      this.reflectPreferences();
      if (!this.settings.muted && this.remaining > 0.42 && !this.hat?.listening)
        this.speak(this.role, this.cue, !this.caption.hidden);
      return;
    }
    if (this.paused) return;
    if (doIt === 'hat') return this.hat?.action(value ?? '');
    if (doIt === 'news') return this.editor?.action(value ?? '');
    if (doIt === 'tin') {
      this.toy?.act(value);
      return;
    }
    if (doIt === 'moss-story' && this.toy) {
      this.mossSays(['knees', 'fare', 'name', 'round', 'turn'], this.world.moss.tin.game.round);
      return;
    }
    if (doIt === 'layout') {
      this.stationer?.select(value);
      return;
    }
    if (doIt === 'camera') {
      this.field?.act(value);
      return;
    }
    if (doIt !== 'voice' && doIt !== 'scratch') this.sound.fx('button');
    switch (doIt) {
      case 'pause':
        this.pause();
        break;
      case 'rail':
        this.railway?.act(value);
        break;
      case 'platform':
        if(this.phase==='walk')this.reach(code);
        break;
      case 'stationery': {
        const shop = this.phase === 'window' && this.world.view === 'window';
        if (!shop && this.phase !== 'photos') return;
        this.mode('stationery', stationery(shop?'Counter':'Album'));
        this.stationer = new Stationer(this.content, this.world.prints, this.pass, e=>this.sound.fx(e),()=>{
          if (!shop) return this.photos();
          this.walk();
          this.reach('counter:12');
        });
        break;
      }
      case 'finder':
        this.shoot();
        break;
      case 'plant':
        if (this.pass.cutting) this.seek(atVisor, 'plant', 0.285);
        break;
      case 'water':
        this.water();
        break;
      case 'visor':
        if (this.pass.press.delivered && this.prints.at(self)) this.seek(atVisor, 'visor', 0.285);
        break;
      case 'photos':
        this.photos();
        break;
      case 'show-card':
        this.seePrint(i);
        break;
      case 'read-card':
        this.seePrint(i, true);
        break;
      case 'ask-clear':
        this.seePrint(i, false, true);
        break;
      case 'clear-card':
        this.world.prints.remove(i);
        this.photos();
        break;
      case 'export-card': {
        const shot = this.world.prints.at(i);
        if (shot) saveCard(shot.data, printName(this.world.prints, i));
        break;
      }
      case 'photo-walk':
        if (subject(i)) this.findPhoto(i);
        break;
      case 'meet-cards':
      case 'pose-again':
        this.toCounter(doIt);
        break;
      case 'show-prints':
        this.toCounter();
        break;
      case 'atelier':
        this.cardsAtShop();
        break;
      case 'proof-hint':
      case 'proof-undo':
      case 'print-now':
        this.proof?.action(code);
        break;
      case 'examine':
        if (this.phase === 'book') this.inspectSlip(i, true);
        break;
      case 'return-slip': {
        const slip = this.content.querySelector<HTMLElement>('.loose-fare');
        if (slip) {
          this.book(2);
          this.content.querySelector<HTMLElement>(`[data-do="examine:${slip.dataset.ticket}"]`)?.focus();
        }
        break;
      }
      case 'turn-slip':
        if (this.phase === 'page') {
          turnOver(this.content);
          this.sound.fx('paper', 1.05);
        }
        break;
      case 'hear-slip': {
        const sheet = this.content.querySelector<HTMLElement>('.loose-fare');
        const name = readings[Number(sheet?.dataset.ticket)];
        if (name) this.speak('scraps', name, false);
        break;
      }
      case 'book-tickets':
        this.book(2);
        break;
      case 'restore-art':
        this.typeset();
        break;
      case 'again-proof':
        this.typeset(true);
        break;
      case 'meet-printer':
        this.visitPrinter(true);
        break;
      case 'impression':
        this.impression();
        break;
      case 'save-proof': {
        if (!this.pass.press.printed) return;
        const image = school();
        if (!image?.naturalWidth) {
          this.notice('Wait for the ink to dry, then try again.');
          break;
        }
        const paper = document.createElement('canvas');
        paper.width = image.naturalWidth;
        paper.height = image.naturalHeight;
        const ctx = paper.getContext('2d');
        if (!ctx) break;
        ctx.drawImage(image, 0, 0);
        saveCard(printJpeg(paper, 0.96), 'The school run');
        break;
      }
      case 'front':
        this.returnToRoad();
        break;
      case 'pursue':
        this.followCase();
        break;
      case 'air':
        this.post();
        break;
      case 'flight':
        this.launch(i);
        break;
      case 'view':
        this.above?.switchView();
        break;
      case 'rush':
        this.dashboard?.burst();
        break;
      case 'pilot':
        if (this.dashboard) {
          this.dashboard.release();
          this.dashboard.f.assist = !this.dashboard.f.assist;
          this.sound.fx('gear');
          this.dashboard.update();
        }
        break;
      case 'fold':
        if (this.phase === 'walk') {
          this.rolled = !this.rolled;
          this.content.classList.toggle('rolled', this.rolled);
          for (const b of this.content.querySelectorAll('.fold-list')) {
            b.setAttribute('aria-expanded', String(!this.rolled));
            b.setAttribute('aria-label', this.rolled ? 'Show errands' : 'Fold errands');
          }
        }
        break;
      case 'on-foot':
        this.requestWalk();
        break;
      case 'skip':
        this.begin();
        break;
      case 'next':
        this.advance?.();
        break;
      case 'stand':
      case 'go':
      case 'note':
      case 'sheet':
      case 'hatbox':
      case 'gazette':
      case 'moss':
      case 'find':
      case 'seat':
      case 'printer':
      case 'quay':
      case 'press': {
        if (doIt === 'stand' && (this.phase !== 'book' || this.collecting)) break;
        const at = destination(this.pass, code);
        if (at) this.seek(at.place, code, at.reach);
        break;
      }
      case 'station': {
        if (this.phase !== 'sheet') break;
        const n = this.world.bus.timetable.picked;
        this.station(n === -1 ? Math.min(i, 0) : n + i);
        break;
      }
      case 'save-sheet':
        if (this.phase === 'sheet' && this.world.bus.timetable.back) {
          saveCard(this.world.bus.timetable.print(), 'Timetable and harbour');
          this.sound.fx('paper');
        }
        break;
      case 'turn-sheet': {
        if (this.phase !== 'sheet') break;
        const sheet = this.world.bus.timetable;
        sheet.back = !sheet.back;
        this.sound.hush();
        this.remaining = 0;
        this.sound.fx('paper');
        this.describeSheet();
        break;
      }
      case 'copy-book':
        if (this.phase === 'reader' && this.pass.reader === 4) {
          saveCard(chapbook(), 'The Night Reader - Foldout');
          this.sound.fx('paper', 0.95);
        }
        break;
      case 'scratch':
        if (this.phase === 'reader' && this.world.bus.reader.pet()) this.sound.fx('purr', 1.057);
        break;
      case 'zoom-book':
        if (this.phase === 'reader' && this.world.bus.reader.look === 'read') {
          const leaf = this.world.bus.reader.leaf,
            button = get(this.content, '[data-do="zoom-book"]');
          leaf.cancel();
          leaf.zoom = !leaf.zoom;
          button.setAttribute('aria-pressed', String(leaf.zoom));
          button.innerHTML = magnify(leaf.zoom);
          this.sound.fx('paper', 1.762);
        }
        break;
      case 'listen':
        if (this.phase === 'reader') this.speak(this.role, this.cue, false);
        break;
      case 'read':
        if (this.phase === 'reader') this.read(i);
        break;
      case 'take-scarf':
        if (this.phase === 'intro' && this.index === 2 && !this.pass.scarf) {
          this.pass.scarf = 1;
          this.pass.boarded = true;
          this.pass.save();
          this.content.querySelector('[data-do="take-scarf"]')?.remove();
          this.sound.fx('journal');
          this.notice('Green scarf tucked into your bag', 2.31);
        }
        if (this.phase === 'seat' && !this.pass.scarf) {
          this.pass.scarf = 1;
          this.pass.save();
          this.walk();
          this.sound.fx('journal');
          this.speak('nell', 'wool');
        }
        break;
      case 'back-seat':
        if (this.phase === 'depart') this.cab();
        break;
      case 'repeat':
        if (i < this.pass.stage) this.depart(i);
        break;
      case 'chick':
        if (this.collecting) this.seek(chicks[i], code, 0.83);
        break;
      case 'gather': {
        if (!this.collecting) break;
        const target = chicks.findIndex((_, i) => !this.world.following.includes(i));
        this.act(target === -1 ? 'go:2' : 'chick:' + target);
        break;
      }
      case 'gift': {
        const watch = i === nellId;
        if (watch ? !keeper(this.pass) || this.phase !== 'book' : !this.pass.served.has(i) || !cast[i]) return;
        if (this.phase === 'talk' && this.cue === 'relic' && i === this.npc) {
          this.exchange = { html: this.content.innerHTML, advance: this.advance, timer: this.timer };
          this.world.speaking = false;
          this.world.locals[i].body.lips.stop();
        } else if (this.exchange || !(this.phase === 'book' || this.phase === 'pocket')) return;
        const box = (this.box ??= new Drawer());
        this.mode('pocket', pocketPage(this.pass, i, watch || !!this.exchange));
        box.show(i, this.settings.reduced ? 0 : this.world.elapsed);
        box.bind(get<HTMLElement>(this.content, '.pocket-space'), this.settings.reduced, () => this.act('flip-gift'));
        showSide(this.content, box);
        this.sound.fx('journal', 0.97 + (i % 4) * 0.033);
        break;
      }
      case 'flip-gift': {
        const box = this.pocket;
        if (!box) return;
        box.setAngle(!box.reverse);
        showSide(this.content, box);
        this.sound.fx('journal', box.reverse ? 1.241 : 0.88);
        break;
      }
      case 'magnify': {
        if (!this.pocket) return;
        this.pocket.zoom();
        showSide(this.content, this.pocket);
        break;
      }
      case 'close-case': {
        const pocket = this.pocket;
        if (!pocket) return;
        if (this.exchange) {
          const { html, advance, timer } = this.exchange;
          this.mode('talk', html);
          this.timer = timer;
          this.advance = advance;
          this.content.dataset.auto = 'no';
          this.world.snap = true;
          get<HTMLElement>(this.content, '.answers .primary').focus();
          return;
        }
        this.book(pocket.index === nellId ? 4 : 1);
        get<HTMLElement>(this.content, `[data-do="gift:${pocket.index}"]`).focus();
        break;
      }
      case 'plate': {
        const src = this.world.album.prints[i];
        if (!src || !this.pass.served.has(5)) return;
        this.photo = i;
        this.mode('plate', fullPrint(i));
        get<HTMLImageElement>(this.content, '.lightbox img').src = src;
        this.sound.fx('journal');
        break;
      }
      case 'save-whale': {
        if (this.phase !== 'plate') break;
        const file = this.world.album.prints[this.photo];
        if (file) saveCard(file, whaleNames[this.photo]);
        break;
      }
      case 'put-away': {
        this.book(1);
        get<HTMLElement>(this.content, `[data-do="plate:${this.photo}"]`).focus();
        break;
      }
      case 'records':
        if (this.phase === 'book' && this.pass.records.length) {
          this.mode('records', gramophone());
          this.deck = new Gramophone(this.content, this.pass, this.sound, this.settings);
        }
        break;
      case 'record':
        if (this.deck) {
          if (value === 'leave') this.putRecordsAway();
          else this.deck.action(value);
        }
        break;
      case 'book':
        this.book(0);
        break;
      case 'leaf':
        if (this.phase === 'book') leaf(this.content, value);
        break;
      case 'keep-pass':
        if (this.phase === 'book' && this.content.querySelector('.night-record')) {
          saveCard(printJpeg(dayPass(punches(this.pass)), 0.96), 'Nell’s round');
          this.sound.fx('stamp');
        }
        break;
      case 'mooring': {
        if (this.phase !== 'book') break;
        const dock = this.world.terminus.boats[i];
        if (dock && this.pass.stage >= Math.ceil(i / 2))
          this.seek({x: i % 2 ? 4.26 : -4.26, z: dock.z + .45}, 'postboat:' + i, .35);
        break;
      }
      case 'tab':
        if (Number.isInteger(i) && i >= 0 && i <= 4) this.book(i);
        break;
      case 'option': {
        this.toggle(value as Setting);
        this.reflectPreferences();
        break;
      }
      case 'prologue':
        this.opening(true);
        break;
      case 'confirm':
        this.mode('page', restartSlip(this.pass, this.prints, this.album));
        get(this.content, '.return-slip .primary').focus({ preventScroll: true });
        break;
      case 'erase':
        void this.restart();
        break;
      case 'walk': {
        const last = this.phase === 'talk' && this.cue === 'relic';
        const landing = this.phase === 'reply' || this.phase === 'post';
        this.walk();
        if (landing) this.speak('sky', 'again');
        if (last && this.pass.ready) this.speak('dawn', 'whistle');
        break;
      }
      case 'later':
        this.later();
        break;
      case 'try':
        this.play();
        break;
      case 'hear':
        this.dialog(
          this.npc === 0 && this.pass.scarf === 2
            ? ['hello', 'memory', 'scarf', 'ends', 'warm', 'hint']
            : ['hello', 'memory', 'hint'],
          this.pass.served.has(this.npc) ? 'after' : 'help',
        );
        break;
      case 'voice':
        this.speak(this.role, this.cue, false);
        break;
      case 'outfit': {
        const p = this.pass;
        if (this.phase !== 'seat' || !p.scarf || !p.luggage.includes(3)) break;
        let hat = p.costume;
        do {
          hat = (hat + 1) % 4;
        } while (hat && p.luggage[hat - 1] !== 3);
        p.costume = hat;
        p.save();
        get(this.content, '.tailor').innerHTML = stitch(p);
        this.sound.fx('flap', 1.27);
        this.world.bus.buckle.cheer();
        break;
      }
      case 'punchCall': {
        if(this.phase==='window'){
          if(this.world.view==='launch'){
            const end=this.world.terminus;
            const i = end.packet;
            end.boats[i].skipper.signal(true);
            const read = this.pass.letters;
            this.pass.letters |= 1 << i;
            if (this.pass.letters!==read) this.pass.save();
            end.boats[i].skipper.hold(turnLetter(this.content,i,this.pass.letters));
            this.sound.fx('punchCall',1.07);
          }else if(this.world.street.counters.hello()){
            this.sound.fx('punchCall');
            turnTicket(this.content);
          }
          break;
        }
        if (this.phase === 'seat') {
          if (this.pass.scarf && this.world.bus.buckle.cheer()) this.sound.fx('punchCall', 1.125);
          else if (!this.pass.scarf) {
            this.world.bus.sniff();
            this.sound.fx('sniff');
          }
          return;
        }
        if (this.pass.scarf && distance(this.driver, rowTwelve) <= 1.793) this.world.bus.buckle.cheer();
        if (this.hat) return this.hat.action('punchCall');
        if (distance(this.driver, rowNine) <= 1.69) this.world.linnet.punchCall();
        if (distance(this.driver, rowFinch) < 3.04) this.world.finch.punchCall(this.world.elapsed);
        const launch = this.world.terminus.hail(this.driver);
        const i = this.world.street.punchCall(this.world);
        this.sound.fx('punchCall');
        if (launch && i < 0 && !this.settings.reduced && !this.input.dragging) {
          this.bearing.glance(launch.boat.position, 0.261);
        }
        if (i >= 0 && !this.settings.reduced && !this.input.dragging) {
          this.bearing.glance(cast[i], [0, 4, 5].includes(i) ? -0.117 : 0.061);
        }
        break;
      }
      case 'interact':
        this.reach(this.nearby);
        break;
      case 'cancel':
        this.bearing.stop();
        this.arriving = '';
        this.driver.route = [];
        break;
      case 'road':
      case 'ride':
        this.drive(doIt === 'ride');
        break;
      case 'pick':
        this.futures();
        break;
      case 'end':
        this.end(value as Ending);
        break;
      case 'crew':
        this.crew();
        break;
      case 'save-crew':
        saveCrew(this.content, this.storyEnd);
        break;
      case 'credits':
        this.credits();
        break;
    }
  }
  key(code: string) {
    if (this.beginning) return;
    if (code === 'Escape' && !this.paused && this.phase === 'page' && this.content.querySelector('.return-slip'))
      return this.book(3);
    if (code === 'KeyM') {
      this.act('mute');
      return;
    }
    if (code === 'KeyP' || (this.paused && ['Escape', 'Enter', 'Space'].includes(code))) {
      this.pause(!this.paused);
      return;
    }
    if (this.paused) return;
    if (this.rideDrawer && code === 'Escape') {
      if (!this.rideDrawer.hidden) return this.setRideMenu(false);
      if (this.arcade?.reading.close()||this.arcade?.standBack()) return;
      return this.act('arc-seat');
    }
    if (this.arcade) {
      if (code === 'KeyB' || code === 'KeyQ') return this.act(code === 'KeyB' ? 'arc-wheel' : 'arc-stop');
      if (code === 'Space') return this.arcade.action('stroll');
      if (code === 'KeyC') return this.arcade.action('centre');
      if (code === 'KeyZ') return this.arcade.inspect();
      if (code === 'KeyE') return this.arcade.useCabinet();
      return;
    }
    if (this.deck) {
      if (code === 'Escape' || code === 'KeyJ') this.putRecordsAway();
      return;
    }
    if (this.railway) return this.railway.key(code);
    if (this.stationer) {
      if(code==='Escape')this.stationer.close();
      else if(code==='KeyE'||code==='Space'||code==='Enter')this.stationer.select('flip');
      else if(code==='ArrowLeft')this.stationer.select('picture-prev');
      else if(code==='ArrowRight')this.stationer.select('picture-next');
      return;
    }
    if (this.field) {
      this.field.key(code);
      return;
    }
    if (this.phase === 'photos' && ['KeyJ', 'Escape'].includes(code)) {
      this.walk();
      return;
    }
    if (this.phase === 'picture') {
      if (code === 'Escape') {
        this.photos();
        return;
      }
      if (code === 'ArrowLeft' || code === 'ArrowRight') {
        const arrows = this.content.querySelectorAll<HTMLButtonElement>('.print-jump');
        arrows[code === 'ArrowLeft' ? 0 : 1]?.click();
        return;
      }
    }
    if (this.proof && code !== 'Escape') {
      this.proof.key(code);
      return;
    }
    if (this.pocket) {
      const box = this.pocket;
      if (code === 'ArrowLeft' || code === 'ArrowRight') {
        const control = this.content.querySelector<HTMLButtonElement>(
          code === 'ArrowLeft' ? '.prior-item' : '.next-item',
        );
        if (control) control.click();
        else box.turn(code === 'ArrowLeft' ? -0.415 : 0.415, 0);
      }
      if (code === 'KeyW' || code === 'ArrowUp') box.turn(0, -0.37);
      if (code === 'KeyS' || code === 'ArrowDown') box.turn(0, 0.37);
      if (code === 'KeyA' || code === 'KeyD') box.turn(code === 'KeyA' ? -0.37 : 0.37, 0);
      if (code === 'KeyF' || code === 'Space' || code === 'Enter') this.act('flip-gift');
      if (code === 'KeyZ') this.act('magnify');
      if (code === 'KeyJ' || code === 'Escape' || code === 'KeyE') this.act('close-case');
      return;
    }
    if (this.phase === 'page' && this.content.querySelector('.loose-fare')) {
      if (code === 'Escape' || code === 'KeyE' || code === 'Enter') this.advance?.();
      if (code === 'KeyJ') this.book(2);
      if (code === 'Space' || code === 'KeyF') this.act('turn-slip');
      return;
    }
    if (this.phase === 'plate') {
      if (code === 'ArrowLeft') this.act('plate:' + ((this.photo + 2) % 3));
      if (code === 'ArrowRight') this.act('plate:' + ((this.photo + 1) % 3));
      if (code === 'Escape' || code === 'KeyJ' || code === 'KeyE') this.act('put-away');
      return;
    }
    if (this.phase === 'crew') {
      if (code === 'Escape' || code === 'KeyE') this.act('credits');
      return;
    }
    if (this.phase === 'intro' && (code === 'KeyW' || code === 'ArrowUp')) {
      this.requestWalk();
      return;
    }
    if (this.phase === 'sheet') {
      if (['ArrowDown', 'ArrowRight'].includes(code)) this.act('station:1');
      if (['ArrowUp', 'ArrowLeft'].includes(code)) this.act('station:-1');
      if (code === 'KeyF') this.act('turn-sheet');
    }
    if (this.rounding) {
      if (code === 'Escape') this.pause();
      if (code === 'KeyE' || code === 'Enter') this.followCase();
      if (code === 'Space') {
        this.cargo?.cancel(this.world);
        this.driver.fly();
      }
      if (code === 'KeyC') this.input.resetLook();
      if (code === 'KeyH') this.act('punchCall');
      return;
    }
    if (code === 'Escape') {
      if (this.phase === 'depart' && this.content.querySelector('[data-do="back-seat"]')) this.cab();
      else if (this.phase === 'walk' || this.phase === 'intro' || this.phase === 'ending' || this.phase === 'air')
        this.pause();
      else if (this.phase === 'game') {
        if (!this.workshop?.finishing) this.later();
      } else this.walk();
      return;
    }
    if (this.editor) return this.editor.key(code);
    if (this.phase === 'reader') {
      const b = this.world.bus.reader;
      if (code === 'KeyF') return this.act('scratch');
      if (code === 'KeyZ') return this.act('zoom-book');
      if (b.look === 'read') {
        if (code === 'ArrowLeft' && b.leaf.second) return this.act('read:0');
        if (code === 'ArrowRight' && !b.leaf.second) return this.act('read:1');
      }
    }
    if ((this.phase === 'window' || this.phase === 'seat') && code === 'KeyH') return this.act('punchCall');
    if (this.hat && code === 'KeyH') return this.hat.action('punchCall');
    if (this.toy) {
      this.toy.key(code);
      return;
    }
    if (this.phase === 'game') {
      this.workshop?.shortcut(code);
      return;
    }
    if (this.phase === 'air') {
      if (code === 'KeyC') this.act('view');
      if (code === 'KeyG') this.act('pilot');
      if (code === 'KeyR') this.launch(this.air!.flight.course, this.air!.flight.assist);
      if (code === 'KeyJ') this.post();
      if (code === 'KeyH') this.sound.fx('whale');
      return;
    }
    if (this.phase === 'post' && /^Digit[123]$/.test(code)) this.launch(+code.slice(-1) - 1);
    if (code === 'KeyJ' && this.phase === 'walk') {
      this.book(0);
      return;
    }
    if (this.phase === 'book' && code === 'KeyJ') {
      this.walk();
      return;
    }
    if (this.phase === 'walk') {
      if (code === 'Space') {
        this.arriving = '';
        this.driver.fly();
      }
      if (code === 'KeyV') {
        this.shoot();
        return;
      }
      if (code === 'KeyC') {
        this.bearing.stop();
        this.input.resetLook();
      }
      if (code === 'KeyR') {
        this.bearing.stop();
        this.driver.place(this.pass.stage);
        this.arriving = '';
        this.input.resetLook();
        this.sound.fx('sail');
      }
      if (code === 'KeyH') this.act('punchCall');
      if (['KeyE', 'Enter'].includes(code)) {
        if (this.arriving) this.act('cancel');
        else if (this.nearby) this.reach(this.nearby);
        else this.notice('Walk closer, or choose a name on the map.');
      }
      return;
    }
    if (['KeyE', 'Enter', 'Space'].includes(code)) this.advance?.();
  }
  update(dt: number) {
    if (this.paused) return;
    const w = this.world;
    this.timer += dt;
    if (this.toastLife > 0 && (this.toastLife -= dt) <= 0) this.tip.hidden = true;
    if (this.remaining > 0) this.remaining = Math.max(0, this.remaining - dt);
    if(this.arcade){
      const step=this.arcade.update(dt,this.settings.reduced);
      const ride=this.stereo;
      if(step&&ride)this.input.throughAisle(()=>{
        this.unpark(true,true);
        ride.through(step);
      });
      return;
    }
    if(this.railway){
      this.railway.update(dt,this.settings.reduced);
      if(this.railway.ride.done){
        const delivered=this.railway.ride.paper;
        this.walk();
        if(delivered)this.notice(receipt(delivered,this.pass),4.46);
      }
      return;
    }
    if (this.field) {
      this.field.step(dt, this.input.controls(), this.settings.reduced);
      return;
    }
    if (this.pocket) {
      this.pocket.step(dt, this.settings.reduced);
      return;
    }
    if (this.workshop?.tray) {
      this.workshop.update(dt, this.input.controls());
      if (!this.workshop) w.update(0, this.settings.reduced);
      return;
    }
    if (this.rounding) {
      this.round(dt);
      return;
    }
    if (this.above) {
      this.fly(dt);
      return;
    }
    const progress = this.length ? clamp(1 - this.remaining / this.length, 0, 1) : 0;
    if (this.phase === 'intro') {
      w.shot = this.index + progress;
      if (!this.settings.reduced) {
        // Come out of first person without leaving a second Pip on the quay.
        // The visual step, the bag swing and the footfall use the same distance.
        if (w.shot >= 3.44) {
          const p = this.driver;
          const z = 9.98 - 5.98 * smooth(3.555, 4.217, w.shot);
          const x = aisleX(z) - 0.18 * smooth(8.9, 7.6, z) * (1 - smooth(7.41, 4, z));
          const d = Math.hypot(z - p.z, x - p.x);
          const distance = dt > 0 && d < dt * 7.5 ? d : 0;
          p.vx = distance ? (x - p.x) / dt : 0;
          p.vz = distance ? (z - p.z) / dt : 0;
          // When Nell introduces herself, listen to the voice behind you.
          // Plant the trailing foot and then turn back to the clock market.
          const listen = smooth(5.065, 5.421, w.shot) * (1 - smooth(5.95, 6.39, w.shot));
          const professor = smooth(6.377, 6.66, w.shot) * (1 - smooth(6.781, 7, w.shot));
          const turn = Math.atan2(aisleX(z + 0.2) - aisleX(z - 0.2), 0.4) + listen * 2.91 + professor * 1.24;
          if (Math.abs(turn - p.angle) < 0.15) p.pace(distance + 0.16 * Math.abs(turn - p.angle));
          p.angle = turn;
          p.x = x;
          p.z = z;
        }
        const crossed = (u: number) => this.timer - dt < u * this.length && this.timer >= u * this.length;
        if (this.index === 0) {
          if (crossed(0.184)) this.sound.fx('step', 0.9);
          if (crossed(0.267)) this.sound.fx('step', 0.94);
          if (crossed(0.361)) this.sound.fx('step', 0.96);
          if (crossed(0.442)) this.sound.fx('step', 1.06);
          if (crossed(0.46)) this.sound.play('ticket');
          if (crossed(0.528)) this.sound.fx('stamp');
          if (crossed(0.836)) this.sound.fx('step', 1.03);
        } else if (this.index === 1 && crossed(0.113)) this.sound.play('door');
      }
      const pickup = this.index === 2 ? this.content.querySelector<HTMLButtonElement>('[data-do="take-scarf"]') : null;
      if (pickup && !prefs.access.wait && progress > 0.922) pickup.remove();
    } else if (this.phase === 'ending') w.shot = this.index + Math.min(0.999, smooth(0, 1, progress));
    if (
      this.phase === 'reader' &&
      w.bus.reader.look === 'serve' &&
      this.cue === 'saucer' &&
      this.timer > 5.8 &&
      this.timer - dt <= 5.8
    )
      this.sound.fx('purr');
    if (this.phase === 'pull') {
      const crossed = (t: number) => this.timer >= t && this.timer - dt < t;
      if (crossed(strikeAt)) this.sound.fx('stamp', 0.89);
      if (crossed(deliverAt)) this.sound.fx('paper', 0.93);
      if (crossed(readAt)) this.sound.fx('press', 1.21);
      if (this.timer >= handledAt) this.advance?.();
    }
    if (this.phase === 'walk') this.onWalk(dt);
    if (!this.active) return;
    w.speaking = this.phase === 'talk' && (this.sound.speaking || this.remaining > 0.45);
    if (this.phase === 'talk' && w.focus >= 0) {
      w.residents[w.focus].body.lips.match(this.sound.reels);
      w.portrait.audio = this.sound.reels?.elapsed(this.role, this.cue);
    }
    if (this.phase === 'flower' && this.poured >= 0) this.tending(dt);
    this.toy?.step(dt);
    this.hat?.step(dt);
    w.update(dt, this.settings.reduced);
    if (this.pad) petButton(w.bus.reader, this.pad);
    this.toy?.project();
    if (this.phase === 'talk' && this.content.dataset.auto === 'fleet') {
      if (w.fleet.formed || this.timer > 1.6) this.advance?.();
      return;
    }
    if (this.phase === 'game') this.workshop?.update(dt, this.input.controls());
    else if (!this.remaining && (!this.sound.speaking || this.timer > this.length + 3)) {
      if (
        prefs.access.wait &&
        !(this.phase === 'intro' && this.walkRequested) &&
        (this.phase === 'intro' || this.phase === 'ending' || this.phase === 'talk')
      )
        return;
      this.caption.hidden = true;
      if (this.phase === 'reader' && this.cue === 'saucer') {
        this.speak('nell', 'curled', false);
        get(this.content, '.night-copy p').textContent = lines.nell.curled[0];
      }
      if (this.phase === 'post' && this.cue === 'rack') this.speak('sky', 'mount');
      if (
        this.phase === 'intro' ||
        this.phase === 'ending' ||
        (this.phase === 'talk' && this.content.dataset.auto === 'yes')
      )
        this.advance?.();
    }
  }
}
