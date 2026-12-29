// No media request until the viewer chooses a stop or the play button.
// Native controls and the direct download still work without scripting.
const movie = document.querySelector('video');
const play = document.querySelector('#play');
const rail = document.querySelector('#showtimes');
const stops = Array.from(rail.querySelectorAll('button'));
const failure = document.querySelector('#fallback');
const connection = document.querySelector('#connection');
// Some native players ignore the track's default attribute. Mirror the
// native setting, including a choice made before the first frame arrives.
const cc = document.querySelector('#cc');
const track = movie.querySelector('track').track;
let beforePlay;
function reflect() {
  const visible = track.mode === 'showing';
  cc.setAttribute('aria-pressed', String(visible));
  cc.querySelector('span').textContent = visible ? 'On' : 'Off';
}
if (track) {
  cc.hidden = false;
  reflect();
  movie.textTracks.addEventListener('change', reflect);
  cc.addEventListener('click', () => {
    const next = track.mode === 'showing' ? 'disabled' : 'showing';
    if (!movie.readyState) beforePlay = next;
    track.mode = next;
    reflect();
  });
  movie.addEventListener('loadedmetadata', () => {
    if (beforePlay) track.mode = beforePlay;
    beforePlay = undefined;
    reflect();
  });
}
// The cab film can be studied at half speed. Keep chapter changes and
// restarts at the viewer's chosen rate, including native speed changes.
const slow = document.querySelector('#slow');
if (slow) {
  const rate = () => slow.setAttribute('aria-pressed', String(movie.playbackRate === 0.5));
  slow.hidden = false;
  slow.addEventListener('click', () => {
    movie.defaultPlaybackRate = movie.playbackRate = movie.playbackRate === 0.5 ? 1 : 0.5;
    rate();
  });
  movie.addEventListener('ratechange', rate);
}
let token = 0;
let active;
function locate() {
  const here = stops.findLast((stop) => Number(stop.dataset.time) <= movie.currentTime + 0.012) || stops[0];
  if (here === active) return;
  active?.removeAttribute('aria-current');
  here.setAttribute('aria-current', 'step');
  active = here;
  if (connection && here.dataset.line) {
    connection.href = '../#' + here.dataset.line;
    connection.textContent = here.dataset.ticket;
  }
}
function start(at) {
  const n = ++token;
  failure.hidden = true;
  movie.controls = true;
  if (at !== undefined) {
    if (movie.readyState) movie.currentTime = at;
    else
      movie.addEventListener(
        'loadedmetadata',
        () => {
          if (token === n) movie.currentTime = at;
        },
        { once: true },
      );
  }
  if (play === document.activeElement) movie.focus({ preventScroll: true });
  movie.play().catch((error) => {
    if (token !== n || error.name === 'AbortError') return;
    play.hidden = true;
    failure.hidden = false;
  });
}
play.addEventListener('click', () => start());
movie.addEventListener('play', () => {
  movie.controls = true;
  play.hidden = true;
  failure.hidden = true;
});
movie.addEventListener('error', () => {
  movie.controls = true;
  play.hidden = true;
  failure.hidden = false;
});
movie.addEventListener('timeupdate', locate);
movie.addEventListener('seeking', locate);
movie.addEventListener('ended', () => {
  play.hidden = false;
});
for (const stop of stops) stop.addEventListener('click', () => start(Number(stop.dataset.time)));
rail.hidden = false;
if (!movie.error && movie.paused) movie.controls = false;
play.hidden = !!movie.error;
locate();
