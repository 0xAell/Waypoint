// Both exposures share one source frame and a single playhead. The picture
// never relies on synchronising two media elements or decoding twice.
(() => {
  'use strict';
  const get = (q) => document.querySelector(q);
  const stage = get('.player'),
    divider = get('.divider'),
    video = get('video');
  const canvas = get('canvas'),
    context = canvas.getContext('2d', { alpha: false });
  const play = get('.play'),
    speed = get('.speed'),
    expand = get('.expand'),
    scrub = get('.scrub');
  const clock = get('.clock'),
    status = get('.status');
  const controls = [...document.querySelectorAll('[data-split]')];
  const shots = [...document.querySelectorAll('[data-at]')];
  const words = [
    'Line 13M approaching along Fifth Avenue at night.',
    'The wheel, the driver’s gloves and the gauges behind the rim.',
    'Passengers in the lit saloon. A young man with headphones looks across the aisle.',
    'Rain on the windscreen as the coach leaves the avenue.',
    'Light travels over the roof of the departing coach.',
  ];
  video.volume = 0;
  video.muted = true;
  const fps = 60,
    frames = 1200;
  const stills = new Map();
  let selected = -1,
    still = null,
    first = true,
    current = 0,
    pending = null,
    requested = 0,
    tick = null,
    active = false,
    seeking = false,
    resume = false;
  const native =
    typeof video.requestVideoFrameCallback === 'function' && typeof video.cancelVideoFrameCallback === 'function';
  function paint() {
    const picture = still || (video.readyState >= 2 ? video : null);
    if (!picture) return;
    const w = canvas.width,
      h = canvas.height,
      x = Math.round((w * divider.valueAsNumber) / 100);
    // The lit coach is above the reference view in the source.
    if (x) context.drawImage(picture, 0, h, x, h, 0, 0, x, h);
    if (x < w) context.drawImage(picture, x, 0, w - x, h, x, 0, w - x, h);
  }
  function split(at) {
    divider.value = at;
    const left = divider.valueAsNumber;
    stage.style.setProperty('--split', left + '%');
    stage.classList.toggle('single', left === 0 || left === 100);
    divider.setAttribute(
      'aria-valuetext',
      left + ' percent cab lights only, ' + (100 - left) + ' percent with passing lamps',
    );
    for (const control of controls) {
      const pick = Number(control.dataset.split);
      control.setAttribute('aria-pressed', String(pick === 50 ? left > 0 && left < 100 : pick === left));
    }
    paint();
  }
  function label(i) {
    if (i === selected) return;
    selected = i;
    shots.forEach((el, j) =>
      j === i ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current'),
    );
    canvas.setAttribute('aria-label', words[i]);
  }
  function show(n, finish = false) {
    current = Math.max(0, Math.min(frames - 1, n));
    if (!seeking) scrub.value = current;
    const stamp = finish ? 20 : Math.floor(current / fps);
    clock.textContent = '0:' + String(stamp).padStart(2, '0');
    scrub.setAttribute('aria-valuetext', stamp + ' seconds of 20');
    scrub.style.setProperty('--progress', Math.round((1000 * current) / (frames - 1)) / 10 + '%');
    label(shots.findLastIndex((el) => Number(el.dataset.at) <= current));
  }
  function picture(i) {
    if (!stills.has(i)) {
      const image = new Image();
      image.src = shots[i].id + '.jpg';
      stills.set(
        i,
        image.decode().then(() => {
          if (image.naturalWidth !== canvas.width || image.naturalHeight !== 2 * canvas.height)
            throw new Error('Unpaired still');
          return image;
        }),
      );
    }
    return stills.get(i);
  }
  function hint(message = '') {
    status.hidden = !message;
    status.textContent = message;
  }
  function icon(control, title, id) {
    control.title = title;
    control.setAttribute('aria-label', title);
    control.querySelector('use').setAttribute('href', '#' + id);
  }
  function stopLoop() {
    if (tick === null) return;
    if (native) video.cancelVideoFrameCallback(tick);
    else cancelAnimationFrame(tick);
    tick = null;
  }
  function onFrame(now, data) {
    tick = null;
    if (!active) return;
    if (!video.seeking && pending === null && video.readyState >= 2) {
      still = null;
      show(Math.round((data?.mediaTime ?? video.currentTime) * fps));
      paint();
    }
    schedule();
  }
  function schedule() {
    if (tick !== null || !active) return;
    tick = native ? video.requestVideoFrameCallback(onFrame) : requestAnimationFrame(onFrame);
  }
  function pause() {
    active = false;
    stopLoop();
    video.pause();
    icon(play, 'Play', 'go');
  }
  function trouble() {
    pause();
    pending = null;
    hint('Playback is unavailable here. The five stills and the HD download are available below.');
  }
  function cue(n) {
    pending = n;
    if (!video.hasAttribute('src')) {
      video.preload = 'auto';
      video.src = 'lamps.mp4';
    }
    if (!video.readyState) return;
    pending = null;
    video.currentTime = (n + 0.25) / fps;
  }
  async function begin() {
    const tag = ++requested;
    const target = first || current === frames - 1 || video.ended ? 0 : current;
    first = false;
    hint();
    if (still || target === 0 || !video.hasAttribute('src')) cue(target);
    active = true;
    icon(play, 'Pause', 'stop');
    try {
      await video.play();
      if (tag === requested) schedule();
    } catch {
      if (tag === requested && active) trouble();
    }
  }
  async function hold(i, start = false) {
    const tag = ++requested;
    pause();
    pending = null;
    resume = seeking = false;
    first = start;
    hint();
    const mark = Number(shots[i].dataset.frame);
    show(start ? 0 : mark);
    try {
      const print = await picture(i);
      if (tag !== requested) return;
      still = print;
      paint();
    } catch {
      if (tag !== requested) return;
      hint('This still did not load. Press play to watch the film.');
    }
  }
  video.addEventListener('loadedmetadata', () => {
    if (
      video.videoWidth !== canvas.width ||
      video.videoHeight !== canvas.height * 2 ||
      Math.abs(video.duration - 20) > 0.08
    ) {
      trouble();
      return;
    }
    if (pending !== null) cue(pending);
  });
  video.addEventListener('seeked', () => {
    if ((still && !active && !seeking) || pending !== null || video.seeking) return;
    still = null;
    paint();
  });
  video.addEventListener('pause', () => {
    if (active && video.paused) pause();
  });
  video.addEventListener('ended', () => {
    if (!video.ended) return;
    pause();
    show(frames - 1, true);
  });
  video.addEventListener('error', trouble);
  play.addEventListener('click', () => (active ? pause() : begin()));
  shots.forEach((el, i) => el.addEventListener('click', () => hold(i)));
  divider.addEventListener('input', () => split(divider.valueAsNumber));
  controls.forEach((el) => el.addEventListener('click', () => split(Number(el.dataset.split))));
  function drag() {
    if (!seeking) {
      requested++;
      first = false;
      resume = active;
      seeking = true;
      still = null;
      pause();
    }
    const frame = scrub.valueAsNumber;
    show(frame);
    cue(frame);
  }
  function drop() {
    if (!seeking) return;
    seeking = false;
    if (resume) begin();
  }
  scrub.addEventListener('input', drag);
  scrub.addEventListener('change', drop);
  scrub.addEventListener('blur', drop);
  scrub.addEventListener('pointercancel', drop);
  speed.addEventListener('click', () => {
    const slow = speed.getAttribute('aria-pressed') !== 'true';
    video.playbackRate = slow ? 0.5 : 1;
    video.defaultPlaybackRate = video.playbackRate;
    speed.setAttribute('aria-pressed', String(slow));
    speed.textContent = slow ? '½×' : '1×';
  });
  const background = [...document.querySelectorAll('header,.title,aside,details,footer')];
  function large(on) {
    document.body.classList.toggle('large', on);
    background.forEach((el) => (el.inert = on));
    expand.setAttribute('aria-pressed', String(on));
    icon(expand, on ? 'Return to page' : 'Larger view', on ? 'shrink' : 'expand');
    expand.focus({ preventScroll: true });
  }
  expand.addEventListener('click', () => large(!document.body.classList.contains('large')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('large')) large(false);
    if (
      (e.code === 'Space' || e.key.toLowerCase() === 'k') &&
      (e.target === document.body || e.target === divider || e.target === scrub) &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.metaKey
    ) {
      e.preventDefault();
      if (!e.repeat) active ? pause() : begin();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  split(divider.valueAsNumber);
  const join = new URLSearchParams(location.search).get('view');
  const view = shots.findIndex((el) => el.id === join);
  hold(Math.max(0, view), view < 0);
})();
