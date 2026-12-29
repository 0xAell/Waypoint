import { bindings, type Context } from '../core/bindings';
import type { Profile } from '../core/profile';
import { icon } from '../ui/glyphs';
import type { Passage } from './route';
import { request } from './buttons';

const switches = [
  ['voices', 'Character voices'],
  ['radio', 'Music'],
  ['muted', 'Mute all'],
  ['reduced', 'Reduced motion'],
  ['touch', 'Touch controls'],
  ['eco', 'Economy graphics'],
] as const;

const walking = [
  ['WASD', 'Walk'],
  ['Drag', 'Look around'],
  ['Space', 'Fly'],
  ['E', 'Talk or use'],
  ['C', 'Face the station'],
  ['H', 'Greet'],
  ['R', 'Last landing'],
  ['J', 'Journal'],
] as const;
const games = [
  ['Enter', 'Choose'],
  ['H', 'Hint'],
  ['R', 'Reset'],
] as const;
const photos = [
  ['V', 'Turn round'],
  ['Q', 'Pose'],
  ['Space', 'Shutter'],
  ['J', 'Album'],
] as const;
const menu = [
  ['Esc', 'Back'],
  ['P', 'Pause'],
] as const;

function keyBox(keys: readonly (readonly [string, string])[], deck: Context) {
  return `<dl class="little-keys">${keys.map(([key, name]) => `<div><dt>${name}</dt><dd>${bindings.cap(key, deck)}</dd></div>`).join('')}</dl>`;
}

function line(name: string) {
  return `<h3 class="index-heading">${name}</h3>`;
}

function guide(camera: boolean) {
  return `<div class="little-guide">
    ${line('On foot')}
    <p>Pick a face on the route card or a name on the map. Pip will walk there.</p>
    ${keyBox(walking, 'walk')}
    <p class="by-key">Tap ${bindings.cap('Space', 'walk')} again for a second leap. Hold to glide. Greet a friend you’ve helped.</p>
    <p class="by-touch">Drag on the left stick to walk. Drag anywhere else to look. Tap Fly twice for a second leap. Hold to glide.</p>
    ${line('Puzzles')}
    ${keyBox(games, 'puzzle')}
    <p class="by-touch">Tap a piece to choose it. Use Hint for a clue, or Reset to start the puzzle again.</p>
    ${
      camera
        ? `${line('Dave’s spare lens')}
      <p class="by-key">Open the camera with ${bindings.cap('V', 'walk')}. Aim with ${bindings.cap('Move', 'lens')} and zoom with ${bindings.cap('Minus', 'lens')} or ${bindings.cap('Equal', 'lens')}.</p>
      <p class="by-touch">Tap the camera to take a picture. Drag to aim and pinch to zoom.</p>
      ${keyBox(photos, 'lens')}
      ${request('photos', icon('camera') + 'Open album' + icon('right'), 'counter-link')}`
        : ''
    }
    <div class="by-key">${line('Menus') + keyBox(menu, 'menu')}</div>
  </div>`;
}

function opener(action: string, art: Parameters<typeof icon>[0], title: string, subtitle: string) {
  return request(
    action,
    icon(art) + `<span><strong>${title}</strong><small>${subtitle}</small></span>` + icon('right'),
    'counter-open',
  );
}

export function counter(p: Passage, profile: Profile) {
  const toggles = switches
    .map(([key, name]) => {
      const on = profile.settings[key];
      return `<button type="button" class="counter-switch" role="switch" data-do="option:${key}" aria-checked="${on}" aria-label="${name}">
      ${name}<b>${on ? 'On' : 'Off'}</b><i aria-hidden="true"></i>
    </button>`;
    })
    .join('');
  return `<div class="office">
    <div class="counter-dials">
      ${opener('controls', 'gamepad', 'Controls', 'Keys, gamepad and sensitivity')}
      ${opener('options', 'adjust', 'Settings', 'Reading, gameplay and sound')}
    </div>
    <div class="toggle-sheet">
      ${line('Quick switches')}
      <div>${toggles}</div>
      ${line('Your story')}
      <p>${p.safe ? 'Visits, gifts and completed drives are saved here. You’ll return to your last landing.' : 'Progress lasts until you close this tab. Export a copy in Saved games before you leave.'}</p>
      ${request('locker', icon('case') + 'Saved games' + icon('right'), 'counter-link')}
      <div class="counter-actions">${request('prologue', 'Replay opening', 'counter-replay') + request('confirm', 'Restart story', 'text-link')}</div>
    </div>
    ${guide(p.served.has(5))}
    <div class="counter-credit">
      ${line('Credits')}
      <p><b>Waypoint</b> by Ael. Aboard Line 13. Built in Three.js. Voices, canal sounds and the Alderwick chamber score made with OpenAI Sound. Illustrations of the school run, tea break and daybreak made with OpenAI ImageGen.</p>
      <p>Type set in Fraunces, Atkinson Hyperlegible Next, Barlow Condensed and Overpass Mono.</p>
    </div>
  </div>`;
}
