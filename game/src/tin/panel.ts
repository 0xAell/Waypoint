import { Vector3 } from 'three';
import { bindings } from '../core/bindings';
import { icon } from '../ui/glyphs';
import { primary, request, two } from '../story/buttons';
import { seal } from '../story/seals';
import { lines } from '../story/lines';
import type { Interior } from '../inside/town';
import type { Sound } from '../core/audio';
import { forks, timetable, levers, hinge, pointsTo, turned, type Lever, type Stop, type Winding } from './routes';

const silhouettes = {
  Mill: 'M7 30l3-12m12 0 3 12H7m7-1v-6h4v6M6 7l20 14M23 4L9 24M6 7l2-3 6 4-2 3M23 4l3 2-4 6-3-2M9 24l-3-2 4-6 3 2M26 21l-2 3-6-4 2-3M5 30h22',
  Clock: 'M8 28h16M10 28V14a6 6 0 0 1 12 0v14M9 11l7-8 7 8m-7 2v4l3 2m-3 4a6 6 0 1 1 .01 0',
  Bakery: 'M8 24C4 24 2 22 2 19c0-5 7-11 14-11s14 6 14 11c0 3-2 5-6 5H8Zm2-14 3 5m2-7 3 5m3-4 3 5M3 20h26',
  Lighthouse: 'M9 29l3-15h8l3 15M9 14h14M12 14V8h8v6M9 8l7-5 7 5M2 10l6 1m16 0 6-1M12 19l9 3M11 23l10 3m-17 3h24',
  Wind: 'M5 5a5 5 0 0 0 2 9a5 5 0 1 0 7-7a5 5 0 0 0-9-2ZM14 14l14 14m-5-5 3-3m-6 0 4-4M8 8l3 3',
  Pin: 'M13 5l14 14m-15-4 8-3m-9 4 4 4m5-12-2 7M5 27l8-9m6-15 10 10-2 3L16 5ZM6 14l12 12',
  Spring: 'M6 9h17l-4-4m4 4-4 4M26 23H9l4-4m-4 4 4 4',
  Star: 'M16 3l4 8 9 2-7 6 1 10-7-5-7 5 1-10-7-6 9-2Z',
};
function mark(id: keyof typeof silhouettes) {
  return `<svg class="tin-stamp" viewBox="0 0 32 32" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.98" fill="none"><path d="${silhouettes[id]}"/></svg>`;
}

export function quote(cue: string, label: string, back = 'Later') {
  return `<section class="speak-box" aria-labelledby="speaker" style="--tag:#f9b478">
   <header>${seal(11)}<div><span class="mini">Row seven · Retired conductor</span><h2 id="speaker">Mrs Moss</h2></div>
   <button class="replay-voice" aria-label="Repeat dialogue" data-do="voice">${icon('sound')}</button></header>
   <p aria-live="polite">${lines.moss[cue][0]}</p>
   ${cue === 'plant' ? request('plant', icon('right') + '<span>See the cutting in the cab</span>', 'side-trip') : ''}
   <div class="answers"><span class="side-replies">${request('walk', back, 'text-link')}</span>${primary('next', label + ' ' + icon('right'))}</div>
  </section>`;
}

const names = ['Central', 'West', 'East'] as const;
const help = [
  'Turn the arrows to reach the lighthouse from Central.',
  'Plan all three stops. Arrows flip after the bus passes.',
  'Hold one arrow with the peg. The other two flip.',
  'Make up a route. Stop the bus when you like.',
];
const target = (
  stop: Stop,
  i: number,
  here?: Stop,
  tour = false,
) => `<li class="${here ? (here === stop ? 'visited' : 'missed') : ''}">
 <span>${tour ? '' : i + 1}</span>${mark(stop)}<b>${stop}</b>${here && here === stop && !tour ? icon('check') : ''}</li>`;

export function menu(g: Winding, rounds: number) {
  const stage = timetable[g.round];
  const replay = rounds >= 1;
  const tags = ['1', '2', '3', '∞'];
  const side = levers
    .map(
      (i) => `<button data-do="tin:${i}" class="set-fork">
    <span><kbd>${i + 1}</kbd>${names[i]}</span><b></b>
   </button>`,
    )
    .join('');
  return `<div class="tin-room">
    <div class="tin-space"></div>
    <div class="tin-title">
     <button type="button" data-do="walk">${icon('left')}<b>Back to the aisle</b></button>
     <button type="button" data-do="moss-story" aria-label="Hear Mrs Moss’s introduction" title="Hear Mrs Moss’s introduction">${seal(11)}<span>Half Fare</span></button>
     ${replay ? `<nav aria-label="Choose a route">${tags.map((tag, i) => `<button type="button" data-do="tin:r${i}" aria-label="${timetable[i].name}" title="${timetable[i].name}" ${g.round === i ? 'aria-current="step"' : ''} ${i > rounds ? 'disabled' : ''}>${tag}</button>`).join('')}</nav>` : ''}
    </div>
    <section class="tin-guide" aria-label="Route controls">
     <header><small>${g.free ? 'Make your own route' : 'Service ' + two(g.round + 1) + '   /   03'}</small>
     <h2>${stage.name}</h2>
     </header>
     <ol class="tin-stops" aria-label="Stops in order" aria-live="polite"></ol>
     <p class="tin-copy" role="status"></p>
     <div class="switches" role="group" aria-label="Set the arrows">${side}
       ${g.round >= 2 ? request('tin:peg', mark('Pin') + '<b></b>', 'tin-peg') : ''}
     </div>
     <footer>
       ${request('tin:hint', mark('Spring') + 'Hint', 'tin-tip')}
       ${request('tin:speed', '1×', 'tin-speed')}
       ${request('tin:go', mark('Wind') + 'Wind the key', 'tin-go')}
     </footer>
    </section>
    ${['0', '1', '2', 'go'].map((i) => `<button class="tin-hit" type="button" tabindex="-1" aria-hidden="true" data-do="tin:${i}"></button>`).join('')}
  </div>`;
}

const at = (x: number, z: number, y = 0.17) => new Vector3(x, y, z);
const marks = [...hinge.map(([x, z]) => at(x, z)), at(0, -1.924, 0.65)];
const projected = new Vector3();
const get = <T extends HTMLElement = HTMLElement>(host: Element, key: string) => host.querySelector<T>(key)!;

export class Controls {
  private g: Winding;
  private state = '';
  private view = '';
  private soundAt = 0;
  private place = '';
  private readonly board: HTMLElement;
  private readonly space: HTMLElement;
  private readonly hits: HTMLButtonElement[];
  constructor(
    content: HTMLElement,
    private w: Interior,
    private sound: Sound,
    private cue: (name: string) => void,
    private close: (round: number, complete: boolean) => void,
  ) {
    this.board = get(content, '.tin-room');
    this.space = get(content, '.tin-space');
    this.g = w.moss.tin.game;
    this.hits = Array.from(this.board.querySelectorAll('.tin-hit'));
    this.change();
    this.layout();
  }

  layout() {
    const { x, y, width, height } = this.space.getBoundingClientRect();
    this.screenHeight = innerHeight;
    this.screenWidth = innerWidth;
    const id = [x, y, width, height, innerWidth, innerHeight].join(':');
    if (id === this.view || !width || !height) return;
    this.view = id;
    this.w.moss.lens = {
      cx: (x + 0.5 * width) / innerWidth,
      cy: (y + 0.5 * height) / innerHeight,
      w: width / innerWidth,
      h: height / innerHeight,
    };
  }
  project() {
    if (!this.view || this.place === this.view) return;
    const { root } = this.w.moss.tin;
    root.updateWorldMatrix(true, false);
    const camera = this.w.camera;
    const scale = this.w.moss.lens.w * innerWidth;
    const size = Math.max(39, Math.min(scale * 0.111, this.w.moss.lens.h * innerHeight * 0.168));
    this.hits.forEach((b, i) => {
      projected.copy(marks[i]).applyMatrix4(root.matrixWorld).project(camera);
      const zone = i === 3 ? size * 1.23 : size;
      b.style.cssText = `left:${(0.5 + 0.5 * projected.x) * 100}%;top:${(0.5 - 0.5 * projected.y) * 100}%;width:${zone}px;height:${zone}px`;
    });
    this.place = this.view;
  }

  act(command: string) {
    const g = this.g;
    if (command === 'go') {
      if (g.done) return this.close(g.round, true);
      this.soundAt = 0.2;
      this.sound.hush();
      if (g.active) {
        g.rewind();
        this.sound.fx('switch', 0.762);
      } else {
        g.wind();
        this.sound.fx('gear', 1.382);
      }
    } else if (command === 'speed') {
      g.fast = !g.fast;
      this.sound.fx('button', g.fast ? 1.12 : 0.921);
    } else if (command === 'hint' && !g.locked) {
      g.assist = !g.assist;
      this.sound.fx('paper');
      if (g.assist && g.round === 2 && g.peg === 1) this.cue('twice');
    } else if (command === 'peg' && !g.locked && g.round >= 2) {
      g.pin();
      this.sound.fx('stamp', 1.513);
    } else if (/^[012]$/.test(command) && !g.locked) {
      g.turn(+command as Lever);
      this.sound.fx('switch', 1.062 + 0.126 * +command);
    } else if (/^r[0123]$/.test(command) && !g.active) {
      const n = +command.substring(1);
      if (n <= this.w.pass.halfFare - 1) return this.close(n, false);
    }
    this.change();
  }

  key(code: string) {
    if (/^Digit[123]$/.test(code)) this.act(String(+code.slice(-1) - 1));
    else if (['KeyE', 'Space', 'Enter'].includes(code)) this.act('go');
    else if (code === 'KeyF') this.act('peg');
    else if (code === 'KeyH') this.act('hint');
    else if (code === 'KeyR') this.act('speed');
  }
  step(dt: number) {
    const g = this.g;
    g.tick(dt, (event) => {
      if (event === 'visit') this.sound.fx(g.wrong ? 'held' : 'stamp', g.wrong ? 0.81 : 1.326);
      if (event === 'fork') this.sound.fx('switch', 1.42);
      if (event === 'miss' && g.misses === 1) this.cue('try');
      if (event === 'end') {
        this.sound.fx('journal');
        if (this.w.pass.halfFare < g.round + 2) {
          this.w.pass.halfFare = g.round + 2;
          this.w.pass.save();
        }
      }
    });
    if (g.active && !g.waiting && (this.soundAt -= dt) < 0) {
      this.soundAt = 0.549;
      this.sound.fx('roll', 1.49);
    }
    this.change();
    // The board and hierarchy are fixed between changes of size or text.
    // Avoid measuring a live DOM during every step of the simulation.
    if (this.screenWidth !== innerWidth || this.screenHeight !== innerHeight) this.layout();
  }
  private screenWidth = 0;
  private screenHeight = 0;

  private change() {
    const { g, board, hits } = this;
    const { active, done, display, peg, fast, round, visited, assist } = g;
    const changes = [active, done, display, peg, fast, round, visited.join(), assist].join('|');
    if (changes === this.state) return;
    this.state = changes;
    this.screenWidth = 0;
    board.dataset.ready = String(done);
    board.dataset.running = String(active);
    const copy = get(board, '.tin-copy');
    const stamps = get(board, '.tin-stops');
    const goal = g.free ? visited : g.target;
    const visit = visited.at(-1);
    const count = visited.length;
    const next = goal[count];
    const stops = goal.map((s, i) => target(s, i, visited[i], g.free)).join('');
    if (stamps.dataset.stops !== stops) {
      stamps.innerHTML = stops;
      stamps.dataset.stops = stops;
    }
    const service = next ? `Next stop, ${next}.` : 'Back to Central.';
    const current = g.free
      ? `Sunday service${visit ? ' · ' + visit : ''}`
      : g.wrong
        ? `Reached ${visit}. We needed ${goal[count - 1]}.`
        : count
          ? `${visit} ✓  ${service}`
          : service;
    let feedback = done
      ? 'All aboard. Mrs Moss has a story for you.'
      : active
        ? current
        : assist
          ? g.advice
          : g.event
            ? g.event + ' Arrows reset.'
            : help[round];
    if (assist && round === 2 && peg === 1) feedback = lines.moss.twice[0] + ' ' + feedback;
    else if (g.event && g.misses === 1 && !assist) feedback = g.event + ' ' + lines.moss.try[0];
    if (copy.textContent !== feedback) copy.textContent = feedback;
    copy.dataset.highlight = assist || done ? 'yes' : g.wrong ? 'miss' : 'no';
    for (const i of levers) {
      const b = get<HTMLButtonElement>(board, `.set-fork[data-do="tin:${i}"]`);
      b.disabled = hits[i].disabled = g.locked;
      const name = pointsTo(display, i);
      b.setAttribute(
        'aria-label',
        `${forks[i]} points to ${name}${peg === i ? ', pegged' : ''}. Turn to ${pointsTo(display ^ (1 << i), i)}.`,
      );
      b.classList.toggle('pinned', peg === i);
      const direction =
        i === 0
          ? turned(display, i)
            ? '↗'
            : '↖'
          : i === 1
            ? turned(display, i)
              ? '↖'
              : '←'
            : turned(display, i)
              ? '↗'
              : '→';
      const el = get(b, 'b');
      const html = `<i>${direction}</i>${name}`;
      if (el.dataset.setting !== name) {
        el.innerHTML = html;
        el.dataset.setting = name;
      }
      hits[i].title = `Turn ${forks[i]} · ${i + 1}`;
    }
    if (round >= 2) {
      const pin = get<HTMLButtonElement>(board, '.tin-peg');
      pin.disabled = g.locked;
      get(pin, 'b').textContent = peg === -1 ? 'Add a peg' : `Peg on ${forks[peg]}`;
      pin.setAttribute('aria-label', `Move the peg. ${peg === -1 ? 'Off' : forks[peg] + ' held'}`);
      bindings.title(pin, 'F', 'puzzle', pin.getAttribute('aria-label')!);
    }
    const start = get<HTMLButtonElement>(board, '.tin-go');
    const action = done
      ? icon('right') + 'Hear the story'
      : active
        ? icon('restart') + (g.free ? 'Stop' : 'Rewind')
        : mark('Wind') + 'Wind the key';
    if (start.dataset.action !== action) {
      start.innerHTML = action;
      start.dataset.action = action;
    }
    hits[3].title = start.title = (start.textContent || 'Play') + ' · ' + (bindings.pad ? 'Y' : bindings.name('E'));
    const hint = get<HTMLButtonElement>(board, '.tin-tip');
    hint.disabled = g.locked;
    hint.title = 'Show a hint' + (bindings.pad ? '' : ' · ' + bindings.name('H'));
    hint.setAttribute('aria-pressed', String(assist));
    const speed = get<HTMLButtonElement>(board, '.tin-speed');
    speed.setAttribute('aria-label', fast ? 'Use normal speed' : 'Run at double speed');
    speed.setAttribute('aria-pressed', String(fast));
    speed.title = 'Change speed' + (bindings.pad ? '' : ' · ' + bindings.name('R'));
    speed.textContent = fast ? '2×' : '1×';
    for (const b of board.querySelectorAll<HTMLButtonElement>('nav button'))
      b.disabled = active || Number(b.dataset.do!.slice(-1)) > this.w.pass.halfFare - 1;
  }
}
