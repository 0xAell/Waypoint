import { albumNumber, clockText } from '../album/directory';
import { Conductor } from '../album/director';
import { openCollection } from '../album/collection';
import { takeFirstSong, type FirstSong } from '../album/programme';
import { StereoFace } from '../album/stereo/face';
import { Stereo } from '../album/stereo/selector';
import { mark } from '../album/symbols';
import { worldFor } from '../album/worlds';
import { Faders, makeReturns, prefs } from '../core/preferences';
import { wordmark } from './lettering';
import { printAt, type FrameSet } from './plates';
import { byNumber } from './radio';
import { openingTrack } from './welcome';
import './listening.css';

type Platform = HTMLElement & { boardingContext?: AudioContext; firstSong?: FirstSong };
type Problem = (message: string) => void;

function mutedOnEntry() {
  try {
    return !!JSON.parse(localStorage.getItem('waypoint-profile-v1') || 'null')?.settings?.muted;
  } catch {
    return false;
  }
}

/** Leave the real station in place until Play. An early tap can precede
 * feature detection. Adopt its exact download and unlocked context. */
export function listeningSeat(platform: Platform, chosen: boolean, failed: Problem) {
  function enter() {
    if (platform.dataset.choice !== 'wp-play' || !platform.isConnected) return;
    const ticket = platform.firstSong;
    if (ticket) takeFirstSong(ticket);
    const audio = platform.boardingContext;
    platform.firstSong = undefined;
    platform.boardingContext = undefined;
    platform.remove();
    try {
      const context = audio ?? new AudioContext();
      if (context.state !== 'running') void context.resume().catch(() => {});
      openRadio(context, chosen);
    } catch (error) {
      console.error(error);
      failed('This browser could not start the jukebox. Enable sound or open Waypoint in another browser.');
    }
  }
  if (platform.dataset.choice) enter();
  else platform.addEventListener('click', enter);
}

function player(chosen: boolean) {
  const room = document.createElement('main');
  room.className = 'listening-seat';
  room.setAttribute('aria-label', 'Waypoint listening edition');
  room.innerHTML = `
    <div class="ls-window" aria-hidden="true"><img alt=""><img alt=""></div>
    <header>
      <div class="ls-name">${wordmark('listening')}</div>
      <div class="ls-controls">
        <button data-ls="controls" type="button" aria-expanded="false" aria-controls="ls-mixer" aria-label="Ride controls" title="Ride controls">
          ${mark('menu')}
        </button>
        <div id="ls-mixer" hidden>
          <div class="ls-time"><span></span><input type="range" min="0" max="1" value="0" step="0.1" aria-label="Song position" disabled><span></span></div>
          <div class="ls-transport">
            <button data-ls="play" type="button" aria-label="Pause">${mark('hold')}</button>
            <button data-ls="mute" type="button" aria-label="Mute">${mark('sound')}</button>
            <a href="./" data-ls="drive">${mark('wheel')} ${chosen ? 'Play in 3D' : 'Retry 3D'}</a>
          </div>
          <span class="ls-state" role="status"></span>
        </div>
      </div>
    </header>
    <div class="ls-desk">
      <div class="ls-story">
        <div class="ls-route"><span></span><b></b></div>
        <h1></h1>
        <p class="ls-artist"></p>
      </div>
      <button data-ls="open" type="button" aria-haspopup="dialog" aria-label="Jukebox" title="Choose a song">
        <span class="ls-deck"></span><span>Jukebox</span>
      </button>
    </div>
    <div class="ls-speech"><p aria-live="polite" aria-atomic="true"></p></div>`;
  document.getElementById('view')?.setAttribute('aria-hidden', 'true');
  document.body.append(room);
  return room;
}

function screening(room: HTMLElement) {
  const panes = [...room.querySelectorAll<HTMLImageElement>('.ls-window img')];
  let live = 1;
  let prior = '';
  return (number: number, progress: number) => {
    const hasGuest = !!byNumber.get(number)?.visitor;
    const set: FrameSet = progress > .86 || progress < .31 ? 'Views'
      : hasGuest && progress > .66 ? 'Keepsakes'
      : hasGuest && progress > .47 ? 'Visitors' : 'Street';
    const key = number + '-' + set;
    if (prior === key) return;
    prior = key;
    const next = 1 - live;
    const pane = panes[next];
    pane.onload = () => {
      if (prior !== key) return;
      panes[live].classList.remove('on');
      live = next;
      pane.classList.add('on');
    };
    pane.src = printAt(number, set);
  };
}

function openRadio(context: AudioContext, chosen: boolean) {
  const room = player(chosen);
  const show = screening(room);
  const find = <T extends HTMLElement = HTMLElement>(q: string) => room.querySelector<T>(q)!;
  const control = (name: string) => find<HTMLButtonElement>(`[data-ls="${name}"]`);
  const controls = control('controls');
  const mixerPanel = find('#ls-mixer');
  const controlsOpen = (open: boolean) => {
    mixerPanel.hidden = !open;
    controls.setAttribute('aria-expanded', String(open));
  };
  const play = control('play');
  const volume = control('mute');
  const captions = find('.ls-speech p');
  const status = find('.ls-state');
  const clock = find('.ls-time span');
  const bar = find<HTMLInputElement>('.ls-time input');
  const duration = find('.ls-time span:last-child');
  const drive = find<HTMLAnchorElement>('[data-ls=drive]');
  if (location.protocol === 'file:') drive.href = location.href.split(/[?#]/, 1)[0];

  // Use the same limiter, volume preferences, recorded performances, queue
  // and timed cues as the coach. No engine loops or 3D renderer are needed.
  let muted = mutedOnEntry();
  const returns = makeReturns(context, muted);
  const mixer = new Faders(context, returns.street, prefs.mix, returns.turntable);
  mixer.balance(prefs.ride, true);
  const library = openCollection();
  const conductor = new Conductor(library, {
    context, output: mixer.record, focus: active => mixer.recording(active),
    silent: () => muted || !prefs.mix.overall || !prefs.mix.music || !prefs.ride.song,
  }, worldFor);

  const wake = () => {
    if (context.state !== 'running') void context.resume().catch(() => {});
  };
  const mute = () => {
    muted = !muted;
    returns.mute(muted);
  };
  const face = new StereoFace();
  const deck = find('.ls-deck');
  deck.append(face.canvas);
  const stereo = new Stereo(library, conductor, face, {
    wake, mute, muted: () => muted, adjust: () => mixer.balance(prefs.ride),
    clear() {}, inside: () => true, shelf() {},
  });
  const transport = () => {
    const needsTap = conductor.blocked || conductor.outputStalled;
    wake();
    if (conductor.frame?.preview) stereo.choose(conductor.frame.number);
    else if (!needsTap) conductor.transport();
  };
  // Preview the target while scrubbing, then reposition the audio once.
  let seeking = false;
  let wasPlaying = false;
  bar.addEventListener('input', () => {
    if (!seeking) {
      wasPlaying = !conductor.paused;
      conductor.pause();
      seeking = true;
    }
  });
  const commitSeek = () => {
    if (!seeking) return;
    seeking = false;
    wake();
    conductor.seek(bar.valueAsNumber);
    if (wasPlaying) conductor.play();
  };
  bar.addEventListener('change', commitSeek);
  bar.addEventListener('blur', commitSeek);
  bar.addEventListener('pointercancel', commitSeek);
  room.addEventListener('click', event => {
    const target = (event.target as Element).closest('a, button');
    if (!(event.target as Element).closest('.ls-controls')) controlsOpen(false);
    if (!target) return;
    if (target.matches('a')) {
      conductor.pause();
      return;
    }
    const action = target.getAttribute('data-ls');
    if (action === 'controls') return controlsOpen(!!mixerPanel.hidden);
    if (action === 'play') return transport();
    wake();
    if (action === 'open') stereo.show();
    if (action === 'mute') mute();
  });
  window.addEventListener('keydown', event => {
    if (stereo.open || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === 'Space' && !(event.target as Element)?.closest?.('a, button, input')) {
      event.preventDefault();
      transport();
    }
    if (event.code === 'Escape' && !mixerPanel.hidden) {
      event.preventDefault();
      controlsOpen(false);
      controls.focus();
    }
  });
  window.addEventListener('pagehide', () => conductor.flush());

  let resume = false;
  let last = performance.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resume = !conductor.paused;
      conductor.pause();
      conductor.flush();
    } else {
      last = performance.now();
      if (resume) conductor.play();
      wake();
    }
  });

  let number = 0;
  let state = '';
  const steady = prefs.access.steady || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const write = (element: HTMLElement, line: string) => {
    if (element.textContent !== line) element.textContent = line;
  };
  function frame(now: number) {
    const dt = Math.min(.15, Math.max(0, (now - last) / 1000));
    last = now;
    if (!document.hidden) {
      conductor.update(dt, true);
      // The 3D coach visits Manhattan between songs. There is no road
      // soundtrack in this view, so start tuning the next record at once.
      if (conductor.rest > 0 && !conductor.paused) conductor.next();
    }
    const f = conductor.frame;
    const n = f?.number || conductor.departure || openingTrack;
    if (n !== number) {
      number = n;
      const place = byNumber.get(n)!;
      write(find('.ls-route span'), albumNumber(n));
      write(find('.ls-route b'), place.place);
      write(find('h1'), place.titleEn || place.title);
      write(find('.ls-artist'), place.artist);
    }
    show(n, f?.progress || 0);
    const retry = !!f?.preview;
    const needsTap = conductor.blocked || conductor.outputStalled;
    const paused = conductor.paused || conductor.canReplay || needsTap;
    const label = retry ? 'Retry recording' : paused ? 'Play' : 'Pause';
    const key = label + String(muted) + String(needsTap);
    if (state !== key) {
      state = key;
      // Reveal the real retry/unlock control only on an actual audio error.
      if (retry || needsTap) controlsOpen(true);
      play.setAttribute('aria-label', label);
      play.innerHTML = mark(paused || retry ? 'go' : 'hold');
      volume.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
      volume.innerHTML = mark(muted ? 'quiet' : 'sound');
    }
    write(status, retry ? 'Recording unavailable' : needsTap ? 'Tap Play for sound'
      : conductor.waiting ? 'Tuning in' : conductor.paused ? 'Paused'
      : !f ? 'Between stops' : f.timing === 'approximate' ? 'English · Approximate timing' : 'English captions');
    write(captions, retry ? 'The song could not load. Press Play to retry.' : f?.cue?.text || '');
    const length = f?.duration || library.length(n);
    const at = seeking ? bar.valueAsNumber : f?.time || 0;
    const elapsed = clockText(at);
    const total = clockText(length);
    const canSeek = !!f && !retry && !conductor.waiting && conductor.performing;
    if (bar.disabled === canSeek) bar.disabled = !canSeek;
    if (bar.max !== String(length)) bar.max = String(length);
    if (!seeking && Math.abs(bar.valueAsNumber - at) >= .1) bar.value = String(at);
    if (clock.textContent !== elapsed || duration.textContent !== total) {
      write(clock, elapsed);
      write(duration, total);
      bar.setAttribute('aria-valuetext', elapsed + ' of ' + total);
    }
    const fill = (length ? Math.min(100, 100 * at / length) : 0).toFixed(2) + '%';
    if (bar.style.getPropertyValue('--played') !== fill) bar.style.setProperty('--played', fill);
    face.paint(f, steady);
    if (stereo.open) stereo.update();
    else if (face.canvas.parentNode !== deck) deck.append(face.canvas);
    requestAnimationFrame(frame);
  }
  conductor.select(openingTrack, 'all');
  requestAnimationFrame(frame);
}
