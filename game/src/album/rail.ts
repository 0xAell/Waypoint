import { cutaway } from '../waypoint/onboard';
import { readLight, still } from './reading';
import { Songbook, lyrics } from './songbook';
import { Readout } from './readout';
import { Listening, listening } from './listening';
import { RecordRemote } from './remote';
import { btn, mark } from './symbols';
import { clockText, albumNumber } from './directory';
import type { Conductor } from './director';
import type { AlbumSaloon } from './saloon';
import type { Library } from './library';
import type { Duty } from '../manhattan/duty';

const dashboard = `
${btn('menu', 'Ride controls', 'menu', '', 'nr-menu')}
<section id="ride-controls" aria-label="Ride controls" class="nr-drawer" hidden>
 <div class="nr-strip">
   <div class="nr-info"><strong></strong><b></b><small></small></div>
   ${btn('retry', 'Try this recording again', 'restart', '', 'nr-retry')}
   ${btn('play', 'Pause song', 'hold')}
   ${btn('mute', 'Mute sound', 'sound')}
 </div>
 <div class="nr-view">
   ${btn('turn', 'Look down the rear aisle', 'turn', 'Rear aisle')}
   ${btn('arcade', 'Step into Lantern Arcade', 'steps', 'Walk on')}
   ${btn('switch', 'Sit by a window', 'seat', 'Window seat')}
   ${btn('wheel', 'Take the wheel · B', 'wheel', 'Drive')}
   ${btn('exit', 'Request or cancel a stop · Q', 'doors', 'Get off')}
   ${btn('desk', 'Driver panel', 'adjust', 'Cab')}
   ${btn('board-step', 'Walk back to the front door and board', 'steps', 'Back to bus')}
   ${btn('guide', 'Street guide · Z', 'map', 'Guide')}
 </div>
 <nav class="nr-tabs" aria-label="More ride controls">
   ${btn('look', 'Seats and views', 'pane', 'Views')}
   ${btn('scope', 'Lyrics and sound', 'lines', 'Lyrics')}
   ${btn('tools', 'Ride options', 'adjust', 'Options')}
 </nav>
 <div class="nr-angles" hidden>
   ${btn('camera', 'Change view', 'camera', 'View')}
   ${btn('slow', 'Parking brake', 'hold', 'Park')}
   ${btn('doors', 'Operate doors when stopped · E', 'doors', 'Doors')}
   ${btn('bags', 'Leave the wheel to Mr. March · B', 'steps', 'Stand up')}
   ${btn('horn', 'Horn', 'sound', 'Horn')}
   ${btn('assist', 'Toggle steering assistance', 'wheel', 'Steering')}
   ${btn('course', 'Toggle pedal coach', 'adjust', 'Pedal coach')}
   ${btn('auto', 'Follow the ride', 'loop', 'Auto')}
   ${btn('film', 'Watch from outside', 'film', 'Film')}
   ${btn('screen', 'Look at the television', 'lines', 'TV')}
   ${btn('window', 'Look out of the window', 'pane', 'Window')}
   ${btn('guest', 'Look at your seatmate', 'friend', 'Guest')}
   ${btn('free', 'Look around freely', 'expand', 'Free')}
   ${btn('lighter', 'Opposite window seat', 'seat', 'Other side')}
   ${btn('stand', 'Stand up in the aisle', 'stand', 'Stand up')}
   ${btn('rear', 'Walk to the jukebox · Y', 'steps', 'Walk to back')}
 </div>
 <div class="nr-tools" hidden>
   ${btn('pause', 'Pause the ride · Esc', 'hold', 'Pause ride')}
   ${btn('options', 'Game settings', 'adjust', 'Settings')}
   ${btn('shutter', 'Take a photo', 'camera', 'Photo')}
   ${btn('passport', 'View your stamps', 'ticket', 'Passport')}
   ${btn('timetable', 'View timetable', 'map', 'Timetable')}
   ${btn('keys', 'Keyboard and gamepad', 'gamepad', 'Controls')}
   ${btn('scenery', 'Keep listening on the city route', 'route', 'City route')}
   ${btn('hud', 'Toggle navigation and dashboard overlays', 'adjust', 'Instruments')}
   ${btn('leave', 'Stop the record and return to the city', 'hold', 'End record')}
   ${cutaway}
 </div>
 <div class="nr-listen" hidden>
 <div class="nr-extra">
  <b></b>
  <input type="range" min="0" max="1" step=".05" aria-label="Recording position">
  <span></span>
  ${btn('levels', 'Balance music and street sound', 'headphones')}
 </div>
 <div class="nr-extra">
  ${btn('lines', 'Toggle extra English subtitles', 'lines', 'Lyrics')}
  ${btn('later', 'Show subtitles 0.25 s later', 'left')}
  <span class="nr-offset"></span>
  ${btn('earlier', 'Show subtitles 0.25 s earlier', 'right')}
  ${btn('reset', 'Reset subtitle timing', 'restart')}
 </div>
 <div class="nr-extra">
  ${btn('follow', 'Highlight timed phrases on the screens', 'glow', 'Follow')}
 </div>
 ${lyrics}
 ${listening}
 </div>
</section>
<div class="nr-return" hidden>
  <span>Last stop</span>
  ${btn('stay', 'Log this shift and keep riding the same bus', 'loop', 'Keep riding')}
  ${btn('signoff', 'Close the doors and review the completed shift', 'check', 'End shift')}
</div>
<div class="nr-copy" role="status" lang="en" hidden></div>
<div class="nr-warning" role="status"></div>`;
export class AlbumRail {
  readonly node = document.createElement('div');
  private map = new Map<string, HTMLElement>();
  private controller = new AbortController();
  readonly remote = new RecordRemote(this.node, this.controller.signal);
  private active = '';
  private timer = 0;
  private seenMove = 0;
  private welcomed?: string;
  private extra = false;
  private levels: Listening;
  private book: Songbook;
  private dim = false;
  private hold = false;
  private drag = false;
  instruments = false;
  private overlay: 'off' | 'on' | 'auto' = 'off';
  get extraLyrics() { return this.overlay !== 'off'; }
  private readonly readout = new Readout();
  private mode = '';
  private lastWarn = '';
  private until = 0;
  private duty: Duty;
  private lib: Library;
  private player: Conductor;
  private seat: AlbumSaloon;
  private call: (key: string) => void;
  private get<T extends HTMLElement = HTMLElement>(selector: string) {
    if (!this.map.has(selector)) this.map.set(selector, this.node.querySelector<HTMLElement>(selector)!);
    return this.map.get(selector)! as T;
  }
  private b(k: string) {
    return this.get<HTMLButtonElement>('[data-night="' + k + '"]');
  }
  constructor(
    duty: Duty,
    lib: Library,
    player: Conductor,
    seat: AlbumSaloon,
    call: (k: string) => void,
    adjust: () => void,
  ) {
    this.duty = duty;
    this.lib = lib;
    this.player = player;
    this.seat = seat;
    this.call = call;
    this.node.className = 'night-rail';
    this.node.innerHTML = dashboard;
    this.levels = new Listening(this.node, adjust);
    this.book = new Songbook(this.node, player);
    document.body.append(this.node);
    this.node.addEventListener('click', (e) => {
      const el = (e.target as Element).closest<HTMLButtonElement>('button');
      if (!el) return;
      if (this.book.activate(el)) return;
      el.blur();
      this.act(el.dataset.night!);
    });
    const slider = this.get<HTMLInputElement>('input');
    slider.oninput = () => {
      if (!this.drag) {
        this.hold = player.paused;
        this.drag = true;
        player.pause();
      }
      this.get('.nr-extra b').textContent = clockText(+slider.value);
    };
    slider.onchange = slider.onblur = () => this.finishDrag();
    slider.onkeydown = (event) => event.stopPropagation();
    for (const type of ['pointerdown', 'pointermove', 'keydown', 'focusin', 'resize'])
      window.addEventListener(type, () => this.wake(), { signal: this.controller.signal, passive: true });
    this.node.hidden = true;
    this.b('menu').setAttribute('aria-controls','ride-controls');
    for (const key of ['menu','look','tools','scope']) this.b(key).setAttribute('aria-expanded','false');
    this.b('retry').hidden=true;
    window.addEventListener('pointerdown',(e)=>{
      if (this.expanded && !this.node.contains(e.target as Node)) this.stow();
    },{signal:this.controller.signal});
    this.wake();
  }
  private finishDrag() {
    if (!this.drag) return;
    this.drag = false;
    this.player.seek(+this.get<HTMLInputElement>('input').value);
    if (!this.hold) this.player.play();
  }
  private wake() {
    this.seenMove = performance.now();
    if (this.dim) {
      this.node.classList.remove('nr-dim');
      document.body.classList.remove('listening');
      this.dim = false;
    }
  }
  say(text: string) {
    this.lastWarn = text;
    this.until = performance.now() + 4800;
    this.get('.nr-warning').textContent = text;
    this.wake();
  }
  private position() {
    const f = this.player.frame;
    const slider = this.get<HTMLInputElement>('input');
    slider.max = String(f?.duration ?? 1);
    slider.value = String(f?.time ?? 0);
    this.get('.nr-extra b').textContent = clockText(f?.time ?? 0);
  }
  private open(on: boolean) {
    if (!on) this.finishDrag();
    else this.position();
    this.book.close();
    this.levels.open(false);
    this.extra = on;
    if (on) this.book.update(this.seat.seated, false);
    this.get('.nr-listen').hidden = !on;
    this.b('scope').setAttribute('aria-expanded', String(on));
  }
  get expanded() {
    return !this.get('.nr-drawer').hidden;
  }
  stow() {
    if (!this.expanded) return;
    this.section('');
    this.get('.nr-drawer').hidden = true;
    this.b('menu').setAttribute('aria-expanded','false');
    this.wake();
  }
  private section(key: string) {
    this.open(key === 'scope');
    for (const [id,selector] of [['look','.nr-angles'], ['tools','.nr-tools']]) {
      this.get(selector).hidden = key !== id;
      this.b(id).setAttribute('aria-expanded', String(key === id));
    }
  }
  private act(key: string) {
    const player = this.player;
    const n = player.current;
    this.wake();
    this.timer = 0;
    if (key === 'menu') {
      if (this.expanded) return this.stow();
      this.call('controls');
      this.get('.nr-drawer').hidden = false;
      this.get('.nr-drawer').scrollTop = 0;
      this.b('menu').setAttribute('aria-expanded', 'true');
      return;
    }
    if (['look','tools','scope'].includes(key)) {
      this.section(this.b(key).getAttribute('aria-expanded') === 'true' ? '' : key);
      return;
    }
    switch (key) {
      case 'promenade':this.call('arcade');break;
      case 'stay':
        if (this.duty.stayAboard()) this.get('.nr-return').hidden = true;
        break;
      case 'signoff':
        if (this.duty.canStay) this.call('signoff');
        break;
      case 'play':
        player.transport();
        break;
      case 'mute':
        this.call(key);
        break;
      case 'book':
        this.finishDrag();
        this.book.open();
        break;
      case 'levels':
      case 'levelsDone':
        this.finishDrag();
        this.levels.open(key === 'levels');
        break;
      case 'neutral':
        this.levels.reset();
        break;
      case 'lines':
        this.overlay = this.overlay === 'off' ? 'on' : this.overlay === 'on' ? 'auto' : 'off';
        break;
      case 'hud':
        this.instruments = !this.instruments;
        break;
      case 'follow':
        this.seat.follow = !this.seat.follow;
        break;
      case 'earlier':
      case 'later':
      case 'reset':
        if (n)
          player.sleeve.adjust(
            n,
            key === 'reset' ? 0 : player.sleeve.offset(n) + (key === 'earlier' ? 0.25 : -0.25),
          );
        break;
      case 'leave':
        this.stow();
        player.home();
        break;
      default:
        this.stow();
        this.call(key);
    }
  }
  hide() {
    this.stow();
    if (this.dim) this.wake();
    this.node.hidden = true;
  }
  step(dt: number, visible: boolean, clean: boolean, quiet: boolean, muted: boolean) {
    const n = this.node,
      d = this.duty,
      p = this.player,
      s = this.seat;
    const seated = s.seated;
    const outside = d.foot.walk.active;
    if (!visible || clean) {
      this.hide();
      return;
    }
    this.node.hidden = false;
    // Captions share their frame with the physical screens after a seek,
    // even while less time-sensitive control updates are throttled.
    const f = p.frame;
    const playing = p.performing && f;
    if (this.extra) {
      if (this.book.shown && (!playing || !seated)) this.open(false);
      else this.book.update(seated, s.follow && !quiet);
    }
    const atCabinet=!!d.foot.aisleGuide?.atCabinet;
    const foyer=s.cabinets.stereo.showing || atCabinet;
    n.toggleAttribute('data-at-rear',s.cabinets.stereo.ready || atCabinet);
    if(n.hasAttribute('data-foyer')!==foyer){
      n.toggleAttribute('data-foyer',foyer);
      const back=this.b('turn');
      back.querySelector('span')!.textContent=foyer?'Window seat':'Rear aisle';
      back.title=foyer?'Return to the window seat':'See the rear jukebox and Lantern Arcade';
      back.setAttribute('aria-label',back.title);
      this.wake();
    }
    const copy = this.get('.nr-copy');
    const subtitles = this.overlay === 'on' || (this.overlay === 'auto' && (!seated || foyer || s.outside));
    const text = playing && subtitles && !this.extra ? (f.cue?.text ?? '') : '';
    this.readout.paint(copy, text, text && f && !quiet && s.follow ? readLight(f.cue, f.time) : still);
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 0.047;
    const turn = this.get('.nr-return');
    const offered = d.canStay && !this.expanded;
    if (offered && turn.hidden) this.wake();
    turn.hidden = !offered;
    const invite = s.invitation;
    const company = s.settledNeighbor?.name ?? invite?.name;
    if (company !== this.welcomed) {
      // Leave the film uninterrupted. In the normal seat view, uncover
      // the guest's name once when they meet us or a paired seat frees up.
      if (company && seated && s.looking !== 'film') this.wake();
      this.welcomed = company;
    }
    const now = performance.now();
    const dim =
      this.seenMove + 2600 < now &&
      !this.expanded &&
      !this.node.matches(':focus-within') &&
      !document.activeElement?.closest('#manhattan .ms-utility') &&
      !quiet;
    if (this.dim !== dim) {
      n.classList.toggle('nr-dim', dim);
      document.body.classList.toggle('listening', dim);
      this.dim = dim;
    }
    const role = outside ? 'street' : seated ? 'seat' : d.relief.operating ? 'foot' : 'drive';
    n.toggleAttribute('data-on-steps', d.foot.crossingStep);
    if (this.mode !== role) {
      this.mode = role;
      this.stow();
      this.wake();
      n.dataset.role = role;
    }
    const status = f?.number ?? p.nextRecord;
    const key = [
      p.revision,
      p.outputStalled,
      status,
      Number(seated),
      !!d.relief.exitRequested,
      muted,
      foyer,
      d.circulate,
      p.paused,
      p.waiting,
      p.performing,
      p.eta,
      s.looking,
      quiet,
      s.neighbor?.name,
      invite?.name,
      p.sleeve.offset(p.current),
      p.sleeve.saved,
      this.overlay,
      this.instruments,
      d.voyage.sceneryChoice.cityOnly,
      s.follow,
      role,
    ].join('-');
    if (this.active !== key) {
      this.active = key;
      const stopped = 'Waiting for sound. Check your output or mute to keep watching.';
      const message = p.outputStalled
        ? stopped
        : p.warning || (!p.sleeve.saved ? 'Progress stays in this tab. Save it under Local files.' : '');
      if (message && this.lastWarn !== message) this.say(message);
      if (!message) {
        if (this.lastWarn === stopped) this.until = 0;
        this.lastWarn = '';
      }
      const title = f ? this.lib.track(f.number).titleEn : status ? this.lib.track(status).titleEn : '';
      this.get('.nr-info strong').textContent = title || 'Waypoint';
      const audio = this.b('mute');
      audio.title = muted ? 'Unmute sound' : 'Mute sound';
      audio.setAttribute('aria-label', audio.title);
      audio.innerHTML = mark(muted ? 'quiet' : 'sound');
      this.b('turn').hidden = outside || !!d.relief.exitRequested;
      this.b('arcade').hidden = !foyer;
      this.b('wheel').hidden = outside || role === 'drive' || !!d.relief.exitRequested;
      this.b('camera').hidden = outside || seated;
      this.b('exit').hidden = outside;
      this.b('guide').hidden = this.b('board-step').hidden = !outside;
      this.b('look').hidden = outside;
      this.b('scenery').hidden = outside;
      const city=d.voyage.sceneryChoice.cityOnly;
      const scene=this.b('scenery');
      scene.setAttribute('aria-pressed',String(city));
      scene.title=city?'See the record landscapes again':'Keep listening in the city';
      scene.setAttribute('aria-label',scene.title);
      scene.querySelector('span')!.textContent=city?'Record tour':'City route';
      const hud=this.b('hud');
      hud.setAttribute('aria-pressed',String(this.instruments));
      hud.querySelector('span')!.textContent=this.instruments?'Hide guide':'Show guide';
      for (const id of ['desk','doors','bags','slow','horn','assist','course']) this.b(id).hidden = role !== 'drive';
      for (const id of ['auto','screen','window','free','stand']) this.b(id).hidden = !seated;
      this.b('rear').hidden = outside || role === 'drive' || foyer;
      const look = this.b('look');
      const name = role === 'drive' ? 'Driving' : seated ? 'Views' : 'Aisle';
      look.querySelector('span')!.textContent = name;
      look.title = seated ? 'Seats and views' : name + ' controls';
      look.setAttribute('aria-label', look.title);
      this.b('exit').querySelector('span')!.textContent = d.relief.exitRequested ? 'Cancel stop' : 'Get off';
      for (const id of ['options','keys','passport']) this.b(id).hidden = !d.circulate;
      this.get('.nr-info b').textContent = f
        ? f.destination
        : status
          ? 'Next · ' + this.lib.track(status).titleEn
          : 'Songs Between Stops';
      this.get('.nr-info small').textContent = f
        ? f.preview
          ? 'Scenic ride'
          : albumNumber(f.number)
        : status
          ? p.eta
            ? p.eta + 's'
            : 'Boarding'
          : 'City service';
      n.style.setProperty('--accent', f?.accent ?? '#f6d286');
      const invitation = invite ? 'Join ' + invite.name + ' by the window' : '';
      const seatButton = this.b('switch');
      seatButton.hidden = outside || seated || !!d.relief.exitRequested;
      seatButton.title = invitation || 'Sit by a window while Mr. March drives';
      seatButton.setAttribute('aria-label', seatButton.title);
      seatButton.querySelector('span')!.textContent = invite ? 'Join ' + invite.name.split(' ')[0] : 'Sit down';
      seatButton.classList.toggle('nr-invite', !!invite);
      const replay = p.canReplay;
      this.b('play').disabled = !replay && !p.performing && !p.waiting && !p.rest;
      this.b('play').innerHTML = mark(replay ? 'restart' : p.paused ? 'go' : 'hold');
      const label = replay
        ? 'Replay ' + this.lib.track(p.current).titleEn
        : p.performing
          ? p.paused
            ? 'Resume song'
            : 'Pause song'
          : p.paused
            ? 'Resume countdown'
            : 'Hold next song';
      this.b('play').setAttribute('aria-label', label);
      this.b('play').title = label;
      this.b('follow').hidden = quiet;
      this.b('follow').setAttribute('aria-pressed', String(s.follow));
      this.b('lighter').hidden = !seated;
      this.b('leave').disabled = !p.performing && !p.waiting && !p.rest;
      const lines = this.b('lines');
      const setting = this.overlay === 'auto' ? 'Auto' : this.overlay === 'on' ? 'On' : 'Off';
      lines.setAttribute('aria-pressed', setting === 'Auto' ? 'mixed' : String(setting === 'On'));
      lines.querySelector('span')!.textContent = 'Subtitles · ' + setting;
      lines.title = setting === 'Auto' ? 'Show English subtitles away from the TV'
        : setting === 'Off' ? 'English lyrics on the TV and dashboard only' : 'Show English subtitles everywhere';
      lines.setAttribute('aria-label', lines.title);
      const guest = this.b('guest');
      guest.hidden = !seated || (!s.neighbor && !invite);
      guest.classList.toggle('nr-invite', !!invite);
      if (invite) {
        guest.title = invitation;
        guest.setAttribute('aria-label', invitation);
        guest.removeAttribute('aria-pressed');
        guest.innerHTML = mark('friend') + '<span></span>';
        guest.querySelector('span')!.textContent = invite.name.split(' ')[0];
      } else if (s.neighbor) {
        const focus = s.looking === 'guest';
        guest.title = focus ? 'Look at what ' + s.neighbor.name + ' is holding' : 'Look at ' + s.neighbor.name;
        guest.setAttribute('aria-label', guest.title);
        guest.setAttribute('aria-pressed', String(focus || s.looking === 'detail'));
        guest.innerHTML = mark(focus ? 'detail' : 'friend') + '<span></span>';
        guest.querySelector('span')!.textContent = focus ? 'Closer' : s.neighbor.name.split(' ')[0].slice(0, 7);
      }
      this.b('film').hidden = quiet || !seated;
      for (const k of ['auto', 'film', 'screen', 'window', 'free'])
        this.b(k).setAttribute('aria-pressed', String(s.looking === k));
      for (const k of ['earlier', 'later', 'reset']) this.b(k).disabled = !p.performing;
      const shift = p.sleeve.offset(p.current);
      this.get('.nr-offset').textContent = (shift > 0 ? '+' : '') + shift.toFixed(2) + 's';
      this.get<HTMLInputElement>('input').disabled = !p.performing;
      this.get('.nr-extra span').textContent = clockText(f?.duration ?? 0);
    }
    this.b('retry').hidden=!f?.preview||!this.lib.has(f.number);
    if (f?.preview) n.classList.add('nr-preview');
    else n.classList.remove('nr-preview');
    if (this.extra && !this.drag) this.position();
    if (playing && !f.preview)
      this.get('.nr-info small').textContent = clockText(f.time) + ' / ' + clockText(f.duration);
    n.style.setProperty('--played', String(f?.progress ?? 0));
    this.get('.nr-warning').hidden = !p.outputStalled && now > this.until;
  }
  dispose() {
    this.wake();
    this.book.dispose();
    this.controller.abort();
    this.node.remove();
  }
}
