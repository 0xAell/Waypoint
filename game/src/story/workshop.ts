import type { Sound } from '../core/audio';
import type { Input } from '../core/input';
import type { Interior } from '../inside/town';
import { icon } from '../ui/glyphs';
import { cast, type Task } from './route';
import * as mech from './machines';
import { sorter } from '../workroom/sorter';
import { stew } from '../workroom/kitchen';
import { Tray, type Movement } from '../workroom/tray';
import { clocks } from '../workroom/tock';
import { mains } from '../workroom/reed';
import { stamps, mirrors } from '../workroom/ballroom';
import { signals, switchboard } from '../workroom/parade';
import '../workroom/studio.css';

const models: Partial<Record<Task, Movement>> = {
  echo: clocks,
  pipe: mains,
  arms: signals,
  bulbs: switchboard,
  ray: mirrors,
  souvenirs: stamps,
  roll: sorter,
  stew,
};

const guides: Record<Task, string> = {
  echo: 'Watch the three wooden keys. Play them in the same order.',
  pipe: 'Turn the pipes. Carry water from the tank to the bakery.',
  flock: 'Gather three ducklings along the canal.',
  arms: 'Stop the moving needle inside the striped brass band.',
  bulbs: 'Light every lamp. Each switch flips the lamps beside, above and below it.',
  whales: 'Point at a whale and take its picture. Find all three.',
  stew: 'Pick the ingredients in order. Leave the boots on the belt.',
  ray: 'Turn the mirrors to send moonlight into the pink crystal.',
  roll: 'Tilt the tray. Roll the pumpkin to the cup and avoid the holes.',
  souvenirs: 'Set the three souvenirs in the order you brought them back.',
};
const keys = [0.76, 1, 1.497];
const route = ['Clock', 'Lamp', 'Ticket'];
import { whaleNames as names } from './album';
import { Rangefinder, cameraBody } from './wildlife';
const el = <T extends Element = HTMLElement>(node: Element, selector: string) => node.querySelector<T>(selector)!;
export class Workshop {
  task: Task;
  readonly tray?: Tray;
  node = document.createElement('section');
  private field: HTMLElement;
  private state: HTMLElement;
  private tips: HTMLElement;
  private hintIndex = -1;
  private t = 0;
  private stop = 0;
  private again = 0;
  private count = 0;
  private entered: number[] = [];
  private marked = -1;
  private playAt = 0.51;
  private lamps = mech.dark;
  private joints = [...mech.grain];
  private light = [...mech.mirrors];
  private ball = new mech.Marble();
  private laneTime = 0;
  private tick = 0;
  private tracking = -1;
  readonly viewfinder?: Rangefinder;
  private cameraX = 0;
  private cameraY = 0;
  private pointer = -1;
  private slow = false;
  get finishing() {
    return this.stop > 0;
  }
  private lit = false;
  constructor(
    readonly id: number,
    private world: Interior,
    private sound: Sound,
    private won: () => void,
    leave: () => void,
    reduced: boolean,
  ) {
    const n = cast[id];
    this.task = n.task;
    const lens = n.task === 'whales',
      timing = ['arms', 'stew'].includes(n.task);
    this.slow = timing && reduced;
    this.node.className = 'machine ' + n.task;
    this.node.innerHTML = lens
      ? cameraBody(n.title, this.sound.muted)
      : `<section class="device">
      <header><span class="mini">${String(id + 1).padStart(2, '0')} / ${n.name}</span>
        <button class="round puzzle-mute" data-do="mute" aria-label="Toggle sound">${icon(this.sound.muted ? 'quiet' : 'sound')}</button><h2>${n.title}</h2><button class="round quit" aria-label="Back to town">${icon('exit')}</button></header>
      <p class="instructions">${guides[n.task]}</p>
      <div class="bench"></div>
      <p class="result" role="status"></p>
      <footer>
        <button class="text-link reset">${icon('restart')} Reset</button>
        <button class="btn secondary tip">Hint</button>
        ${n.task === 'echo' ? '<button class="btn primary replay">Play pattern</button>' : ''}
        ${timing ? `<button class="btn secondary gear">${this.slow ? 'Full speed' : 'Slow down'}</button>` : ''}
        ${n.task === 'arms' ? '<button class="btn primary freeze">Stop arm</button>' : ''}
      </footer>
      <p class="advice" role="status"></p>
    </section>`;
    this.field = el(this.node, lens ? '.lens-plate' : '.bench');
    const model = models[n.task];
    if (model) {
      this.node.classList.add('on-table');
      this.tray = new Tray(this.field, reduced, model);
    }
    this.state = el(this.node, lens ? '.lens-counter' : '.result');
    this.tips = el(this.node, lens ? '.lens-tip' : '.advice');
    el(this.node, '.quit').onclick = leave;
    el(this.node, '.reset').onclick = () => this.reset();
    el(this.node, '.tip').onclick = () => this.hint();
    if (timing)
      el(this.node, '.gear').onclick = (e) => {
        this.slow = !this.slow;
        (e.currentTarget as HTMLElement).textContent = this.slow ? 'Full speed' : 'Slow down';
        this.sound.fx('switch');
      };
    if (n.task === 'echo')
      el(this.node, '.replay').onclick = () => {
        if (!this.stop) this.replay();
      };
    if (n.task === 'arms') el(this.node, '.freeze').onclick = () => this.press(this.count);
    if (lens) {
      world.set('lens');
      this.viewfinder = new Rangefinder(this.node, this.world.album, (i) => this.follow(i));
      this.cameraX = innerWidth / 2;
      this.cameraY = innerHeight / 2;
      el(this.node, '.shutter').onclick = () => this.shoot();
      this.node.addEventListener('pointermove', (e) => {
        // Keep the lock when travelling from a name to the shutter.
        if (this.stop || this.tracking !== -1 || !this.trackingPointer(e)) return;
        this.point(e.clientX, e.clientY);
      });
      this.node.addEventListener('pointerdown', (e) => {
        if (this.stop || !this.trackingPointer(e) || e.button !== 0) return;
        this.point(e.clientX, e.clientY);
        this.shoot();
      });
    }
    this.field.addEventListener('click', (e) => {
      const button = (e.target as Element).closest('[data-pad]');
      if (button) this.press(Number(button.getAttribute('data-pad')));
    });
    this.field.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        const button = (e.target as Element).closest('[data-pad]');
        if (!button) return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) this.press(Number(button.getAttribute('data-pad')));
      }
    });
    if (n.task === 'roll') {
      const tilt = (e: PointerEvent) => {
        const r = this.tray!.at(e.clientX, e.clientY);
        this.ball.target = { x: Math.max(42, Math.min(r.x, 638)), z: Math.max(33, Math.min(291, r.y)) };
      };
      this.field.onpointerdown = (e) => {
        if (e.button !== 0 || this.pointer !== -1) return;
        this.pointer = e.pointerId;
        this.field.setPointerCapture(this.pointer);
        tilt(e);
      };
      this.field.onpointermove = (e) => {
        if (this.pointer === e.pointerId) tilt(e);
      };
      this.field.onlostpointercapture = () => {
        this.pointer = -1;
      };
    }
    this.reset();
  }
  private trackingPointer(e: PointerEvent) {
    return !(e.target as Element).closest('button, header, footer');
  }
  private follow(n: number) {
    if (this.stop || !this.viewfinder || n < 0 || n >= names.length) return;
    this.tracking = n;
    this.sound.fx('switch', 1 + n * 0.051);
    this.tips.textContent = '';
    this.lens();
  }
  private point(x: number, y: number) {
    this.cameraX = x;
    this.cameraY = y;
    this.tracking = -1;
    this.lens();
  }
  private reset() {
    if (this.stop) return;
    this.lit = false;
    this.t = this.tick = this.laneTime = this.again = this.count = 0;
    this.entered = [];
    this.marked = this.hintIndex = -1;
    this.light = [...mech.mirrors];
    this.joints = [...mech.grain];
    this.lamps = mech.dark;
    this.tips.textContent = '';
    this.state.textContent = '';
    this.sound.fx('gear', 0.83);
    this.ball.place();
    this.ball.falls = 0;
    if (this.task === 'whales') {
      this.world.album.start();
      this.tracking = -1;
      this.cameraX = innerWidth * 0.5;
      this.cameraY = innerHeight * 0.5;
      this.viewfinder?.reset();
    }
    if (this.task === 'echo') this.replay();
    this.draw();
  }
  private replay() {
    this.t = 0;
    this.playAt = 0.586;
    this.marked = -1;
    this.again = 0;
    this.entered = [];
    this.state.textContent = `Phrase ${this.count + 1}/3   ·   Watch and listen`;
    this.draw();
  }
  private win() {
    this.state.textContent = this.viewfinder ? '03 / 03' : 'Complete  •  ' + cast[this.id].keepsake;
    this.stop = this.task === 'pipe' ? 1.18 : 0.92;
    this.tips.textContent = '';
    this.sound.play('good');
    this.sync(0);
    this.node.classList.add('win');
    this.node.querySelectorAll('button').forEach((b) => {
      b.disabled = true;
    });
  }
  private hint() {
    if (this.stop) return;
    this.sound.fx('journal');
    const msg = (text: string, mark = -1) => {
      this.hintIndex = mark;
      this.tips.textContent = text;
      this.highlight();
    };
    switch (this.task) {
      case 'echo':
        msg('From the left, play ' + mech.tune[this.count].map((i) => ['I', 'II', 'III'][i]).join('  →  '));
        break;
      case 'pipe': {
        const path = [5, 0, 1, 2, 7, 8, 13, 14, 9],
          i = path.find((j) => this.joints[j] !== mech.delivery[j])!;
        msg(
          'Turn the marked joint until its openings face ' +
            ['up', 'right', 'down', 'left'].filter((_, j) => mech.delivery[i] & (1 << j)).join(' and ') +
            '.',
          i,
        );
        break;
      }
      case 'arms':
        msg('The needle turns greenish gold in the band. Select Slow down for a wider timing window.');
        break;
      case 'bulbs':
        msg('Press the highlighted switch once, then check your next hint.', mech.nextBulb(this.lamps));
        break;
      case 'whales': {
        for (let n = 1; n <= names.length; n++) {
          const i = (this.tracking + n) % names.length;
          if (!this.entered.includes(i)) {
            this.follow(i);
            break;
          }
        }
        break;
      }
      case 'stew': {
        const n = mech.recipe[this.count];
        msg('Pick the ' + mech.produce[n] + ' from the moving belt.', mech.plates.indexOf(n));
        break;
      }
      case 'ray': {
        const i = [4, 0, 1, 6, 7, 3].find((i) => mech.ballroom[i] !== this.light[i])!;
        msg('Rotate the marked mirror once to bend the beam towards the crystal.', i);
        break;
      }
      case 'roll':
        msg('Follow the dotted line. Ease off early to slow the pumpkin.', 0);
        break;
      case 'souvenirs':
        msg('First came the clock. Next came the lamp. The ticket was last.', this.entered.length);
        break;
    }
  }
  private highlight() {
    this.tray?.hint(this.hintIndex);
    this.sync(0);
  }
  private draw() {
    switch (this.task) {
      case 'echo':
        break;
      case 'pipe':
        const joints = mech.flow(this.joints).wet.size;
        this.state.textContent = joints + (joints === 1 ? ' joint flowing' : ' joints flowing');
        break;
      case 'bulbs':
        this.state.textContent = `${this.lamps.toString(2).split('1').length - 1} / 9 lamps lit`;
        break;
      case 'arms':
        this.state.textContent = `${this.count}/3 signals locked`;
        break;
      case 'ray':
        const lit = mech.trace(this.light).lit.size;
        this.state.textContent = lit + (lit === 1 ? ' mirror in the light' : ' mirrors in the light');
        break;
      case 'stew':
        if (this.count < mech.recipe.length)
          this.state.textContent = `${this.count}/5   ·   Catch the ${mech.produce[mech.recipe[this.count]]}`;
        break;
      case 'roll':
        this.state.textContent = 'Use arrow keys or touch the board';
        break;
      case 'souvenirs':
        this.state.textContent = this.entered.map((i) => route[i]).join('   →   ') || 'Which came first?';
        break;
    }
    this.highlight();
  }
  press(i: number) {
    if (this.stop || this.again > 0 || !Number.isInteger(i) || i < 0) return;
    if (this.task === 'echo' && this.playAt >= 0) return;
    if (this.task === 'arms' && this.count !== i) return;
    this.tips.textContent = '';
    this.hintIndex = -1;
    let done = false;
    switch (this.task) {
      case 'echo': {
        if (i > 2) return;
        const linger = this.count === 2 && this.entered.length === 2 && i === 2;
        this.sound.fx(linger ? 'held' : 'wood', keys[i]);
        this.marked = i;
        this.tick = linger ? 0.58 : 0.226;
        const phrase = mech.tune[this.count];
        if (i !== phrase[this.entered.length]) {
          this.state.textContent = 'Nearly. Listen for the first knock again.';
          this.sound.fx('bump');
          this.again = 0.93;
        } else {
          this.entered.push(i);
          if (this.entered.length === phrase.length) {
            done = this.count === 2;
            if (!done) {
              this.state.textContent =
                this.count === 0 ? 'That’s it. Listen for the next phrase.' : 'That’s it. One more phrase…';
              this.again = 1.13;
            }
          }
        }
        break;
      }
      case 'pipe':
        if (i >= 15) return;
        this.joints[i] = mech.spin(this.joints[i]);
        this.sound.fx('gear', 1 + i * 0.01);
        done = mech.flow(this.joints).done;
        if (done) this.sound.fx('water');
        break;
      case 'arms':
        if (mech.inBand(this.t, this.count)) {
          this.sound.fx('wood', keys[this.count]);
          this.count++;
          done = this.count === 3;
        } else {
          this.sound.fx('bump');
          this.tips.textContent = 'Try again on the return swing.';
        }
        break;
      case 'bulbs':
        if (i >= 9) return;
        this.lamps = mech.cross(this.lamps, i);
        this.sound.fx('lamp', 0.68 + 0.09 * i);
        done = this.lamps === mech.allOn;
        break;
      case 'ray':
        if (i >= this.light.length) return;
        this.light[i] ^= 1;
        this.sound.fx('glass', 0.8 + 0.075 * i);
        done = mech.trace(this.light).done;
        break;
      case 'stew': {
        if (i >= mech.plates.length) return;
        if (mech.plates[i] === mech.recipe[this.count]) {
          this.count++;
          done = this.count === 5;
          this.sound.fx('soup', 1 + 0.06 * this.count);
          if (done) this.sound.fx('steam');
        } else {
          this.sound.fx('bump');
          this.tips.textContent =
            mech.plates[i] === 4 ? 'The boot goes back on the foot.' : 'Check the gold ring on the recipe.';
        }
        break;
      }
      case 'souvenirs':
        if (i > 2) return;
        if (this.entered.length === i) {
          this.entered.push(i);
          this.sound.fx((['clock', 'lamp', 'press'] as const)[i]);
          done = this.entered.length === 3;
        } else {
          this.entered = [];
          this.sound.fx('bump');
          this.tips.textContent = 'Back to the first stop. Try the order on your map.';
        }
        break;
    }
    this.draw();
    if (done) this.win();
  }
  /** The camera looks into the actual town, using each animated whale's
   * world transform. A whale too close to the edge won't count. */
  private lens() {
    this.marked = -1;
    const points = this.world.whales.map((_, i) => this.world.sight(i));
    if (this.tracking >= 0) {
      this.cameraX = points[this.tracking].x;
      this.cameraY = points[this.tracking].y;
    }
    const x = this.cameraX,
      y = this.cameraY;
    let best = Infinity;
    const width = Math.max(100, Math.min(283, innerWidth * 0.23, innerHeight * 0.39));
    points.forEach((p, i) => {
      const d =
        this.tracking === i
          ? -1
          : Math.hypot(
              (x - (p.left + p.right) * 0.5) / Math.max(40, (p.right - p.left) * 0.623),
              (y - (p.top + p.bottom) * 0.5) / Math.max(32, (p.bottom - p.top) * 0.65),
            );
      if (d < 1 && d < best && p.visible && (this.tracking < 0 || i === this.tracking)) {
        best = d;
        this.marked = i;
      }
    });
    this.viewfinder?.frame(this.marked, this.entered, this.tracking, points, { x, y, width, height: width * 0.625 });
  }
  private shoot() {
    if (this.stop) return;
    this.lens();
    const id = this.marked,
      old = this.entered.includes(id);
    if (id < 0 || (old && this.tracking !== id)) {
      this.sound.fx('switch');
      this.viewfinder?.notice(id < 0 ? 'Aim for a whale.' : 'Pick the name to retake.');
      return;
    }
    this.world.requestPhoto(id);
    this.sound.play('shutter');
    if (!old) this.entered.push(id);
    this.viewfinder?.notice(names[id] + (old ? ' retaken' : ' captured'));
    this.tracking = -1;
    this.lens();
    if (this.entered.length === 3) this.win();
  }
  shortcut(code: string) {
    if (this.stop) return;
    if (code === 'KeyR') {
      this.reset();
      return;
    }
    if (code === 'KeyH') {
      this.hint();
      return;
    }
    if (this.task === 'whales' && ['KeyE', 'Enter', 'Space'].includes(code)) this.shoot();
    if (this.task === 'arms' && ['KeyE', 'Enter', 'Space'].includes(code)) this.press(this.count);
    if (/^Digit[1-9]$/.test(code)) {
      const n = Number(code.slice(-1)) - 1;
      if (this.task === 'souvenirs') this.press([1, 2, 0][n] ?? -1);
      else if (this.task === 'whales') this.follow(n);
      else this.press(n);
    }
  }
  private sync(dt: number) {
    this.tray?.advance(
      {
        t: this.t,
        mark: this.marked,
        count: this.count,
        entered: this.entered,
        hint: this.hintIndex,
        again: this.again,
        playing: this.task === 'echo' && this.playAt >= 0,
        lamps: this.lamps,
        joints: this.joints,
        light: this.light,
        ball: this.ball,
        lane: this.laneTime,
        won: this.stop > 0,
      },
      dt,
    );
  }
  update(dt: number, control: ReturnType<Input['controls']>) {
    if (this.stop > 0 && this.stop <= dt) {
      this.stop = 0;
      this.won();
      return;
    }
    this.tickFrame(dt, control);
    this.sync(dt);
  }
  private tickFrame(dt: number, control: ReturnType<Input['controls']>) {
    if (this.stop > 0) {
      this.stop -= dt;

      return;
    }
    this.t += dt * (this.slow ? 0.45 : 1);
    this.tick -= dt;
    const right = -control.steer,
      down = control.reverse - control.throttle;
    switch (this.task) {
      case 'echo': {
        if (this.again > 0) {
          this.again -= dt;
          if (this.again <= 0) {
            if (this.entered.length === mech.tune[this.count].length) this.count++;
            this.replay();
          }
          return;
        }
        if (this.playAt >= 0) {
          const f = (this.t - this.playAt) / 0.735,
            k = Math.floor(f),
            phrase = mech.tune[this.count];
          if (k >= phrase.length) {
            this.playAt = this.marked = -1;
            this.draw();
            this.state.textContent = 'Your turn   ·   Play the keys in order';
          } else {
            const last = this.count === 2 && k === 2;
            const weight = this.count === 2 ? (last ? 0.85 : 0.378) : 0.571;
            const next = k >= 0 && f - k < weight ? phrase[k] : -1;
            if (next !== this.marked) {
              this.marked = next;
              this.draw();
              if (next >= 0) this.sound.fx(last ? 'held' : 'wood', keys[next]);
            }
          }
        } else if (this.marked >= 0 && this.tick < 0) {
          this.marked = -1;
          this.draw();
        }
        break;
      }
      case 'arms':
        if (this.tick <= 0) {
          this.tick = 1 / 60;
          const index = this.count;
          const hit = mech.inBand(this.t, index);
          if (hit && !this.lit) this.sound.fx('switch', 0.72 + index * 0.128);
          this.lit = hit;
        }
        break;
      case 'stew':
        if (this.tray?.press === -1 && !this.field.querySelector('.inset-key:focus-visible'))
          this.laneTime += dt * (this.slow ? 0.45 : 1);
        break;
      case 'whales':
        this.viewfinder?.update(dt);
        if (right || down)
          this.point(
            Math.min(innerWidth, Math.max(0, this.cameraX + right * dt * 400)),
            Math.min(innerHeight, Math.max(0, this.cameraY + down * dt * 400)),
          );
        this.lens();
        break;
      case 'roll': {
        const event = this.ball.step(dt, right, down);
        const m = this.ball;
        if (event === 'lost') {
          this.sound.play('drop');
          this.state.textContent = `Out of the drain   ·   Attempt ${m.falls + 1}`;
        } else if (event === 'cup') {
          this.sound.fx('press');
          this.win();
        } else if (event !== 'wait') this.sound.fx(event);
        break;
      }
    }
  }
}
