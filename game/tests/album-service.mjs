// An accelerated duty in a real browser. Physics and music use one 60 Hz
// clock. Only the paints are decimated. No warp to a stop or seek to an ending.
import assert from 'node:assert/strict';
import { studio } from '../scripts/album/studio.mjs';
import records from '../src/album/list.json' with { type: 'json' };
import sets from '../src/album/sets.json' with { type: 'json' };
const requests = process.argv.slice(2).map(Number);
// Pass catalogue numbers to test a specific mixtape in the same film view.
const mix = process.env.WAYPOINT_SEQUENCE === 'mix';
const book = process.env.WAYPOINT_WHOLE === '1' || mix;
if (mix && (!requests.length || new Set(requests).size !== requests.length)) {
  throw Error('Full-play counters need a mix with distinct songs.');
}
if (book && !mix) requests.splice(0, requests.length, ...sets.flatMap((s) => s.tracks));
if (!requests.length) requests.push(119, 117, 109);
if (!requests.every((n) => Number.isInteger(n) && records.some((t) => t.number === n)))
  throw Error('Pass records by number.');
const route = Number(process.env.WAYPOINT_ROUTE) || 0,
  mode = mix ? 'mix' : book ? 'all' : process.env.WAYPOINT_SEQUENCE || 'radio';
const fullCheck = process.env.WAYPOINT_CHECK_WORLD === '1';
await studio(1008, 574, async (page) => {
  const start = Date.now();
  const summary = await page.evaluate(
    async ({ requests, route, mode, book }) => {
      const { city: c, run, draw } = window.waypoint;
      const initial = await window.film.board({ record: requests[0], line: route, at: 8.5, seed: 4, sky: 2 });
      const p = c.night.conductor,
        d = c.duty,
        f = d.foot,
        seat = f.seated;
      let bag = 4187;
      p.queue.roll = () => (bag = (Math.imul(bag, 1664525) + 1013904223) >>> 0) / 4294967296;
      if (!p.keepPlaying(requests[0], mode)) throw Error('record failed to start');
      if (mode === 'mix') p.arrange(requests.slice(1), 18);
      if (book) c.night.command('film');
      else
        requests
          .slice(1)
          .reverse()
          .forEach((n) => p.putNext(n));
      window.circuit = {
        seat,
        prev: 0,
        frames: 0,
        max: 0,
        lastPosition: d.s,
        still: 0,
        steps: 0,
        largest: 0,
        moved: [],
        elapsed: 8.5,
        step() {
          const a = this;
          const cover = d.route.delta(a.lastPosition, d.s);
          a.lastPosition = d.s;
          a.largest = Math.max(a.largest, Math.abs(cover));
          if (d.bus.v < 0.2) a.still += 1 / 60;
          else a.still = 0;
          a.max = Math.max(a.still, a.max);
          if (
            a.still > 100 ||
            d.fleet.drift.size ||
            d.tows ||
            d.crashes ||
            !c.live ||
            d.red ||
            d.missed ||
            !Number.isFinite(cover) ||
            Math.abs(cover) > 1.0 ||
            seat !== f.seated ||
            !seat.visitor ||
            seat.taken ||
            d.relief.position !== 'aisle' ||
            !c.night.saloon.seated ||
            p.warning
          )
            throw Error(
              'duty ' +
                JSON.stringify({
                  ...a.stats(),
                  tail: a.still,
                  cover,
                  occupied: seat === f.seated,
                  seat: f.seated?.id,
                  street: d.relief.position,
                  state: d.status,
                  warning: p.warning,
                }),
            );
          a.frames++;
          a.elapsed += 1 / 60;
          if (a.frames % 870 === 0) {
            draw();
            a.steps++;
            if (!c.street.camera.matrixWorld.elements.every(Number.isFinite)) throw Error('nonfinite camera');
          }
        },
        stats() {
          const { x, z, speed, index, t, people, line, clock, id } = window.film.state();
          const r = (n) => Math.round(n * 100) / 100;
          return {
            route: line,
            record: id,
            track: r(t),
            at: r(clock),
            complete: p.sleeve.complete.length,
            index,
            laps: d.circuits,
            simulation: r(this.elapsed),
            km: r(d.running / 1000),
            looseCars: d.fleet.drift.size,
            maxWait: r(this.max),
            jump: r(this.largest),
            crashes: d.crashes,
            tows: d.tows,
            missed: d.missed,
            red: d.red,
            onboard: people,
            v: r(speed),
            x: r(x),
            z: r(z),
            paint: this.steps,
            guest: d.coach.extra?.id,
          };
        },
      };
      return initial;
    },
    { requests, route, mode, book },
  );
  console.log('Board', summary.line, summary.id, summary.name, 'on', summary.fps);
  let previous;
  for (let i = 0; i < requests.length; i++) {
    const n = requests[i];
    const head = await page.evaluate(
      async ({ i, n }) => {
        const { city: c, run, draw } = window.waypoint,
          tr = window.circuit,
          p = c.night.conductor;
        let wait = 0;
        if (i) {
          if (!p.inTown || p.nextRecord !== n) throw Error('Wrong city interlude');
          wait = p.eta;
          if (!(wait > 0)) throw Error('City bypassed');
          run(wait + 0.1, () => {
            tr.step();
            return p.waiting;
          });
          await p.ready;
          run(5, () => {
            tr.step();
            return p.performing;
          });
        }
        const f = p.frame;
        if (!f || f.number !== n || p.warning) throw Error('Bad handover ' + JSON.stringify(tr.stats()));
        draw();
        return { n, wait, preview: f.preview, duration: f.duration, start: f.time, world: f.destination };
      },
      { i, n },
    );
    if (mode === 'radio' && i) assert.ok(head.wait >= 90 && head.wait <= 175);
    if (i) assert.ok(head.start < 0.033);
    if (fullCheck)
      assert.ok(head.world && !/manhattan|unbuilt|in the city/i.test(head.world), 'Unprinted world ' + n);
    const item = await page.evaluate(({ n, duration, preview }) => {
      const { city: c, run, draw } = window.waypoint,
        tr = window.circuit,
        p = c.night.conductor;
      let highest = 0,
        final = p.frame.time,
        maxStep = 0,
        lowered = false,
        guest = false,
        contract = false;
      const count = new Set();
      let arrival = -1,
        hands = 0,
        macro = 0,
        atSeat = 0;
      const reel = c.night.saloon.film;
      run(duration + 0.1, () => {
        tr.step();
        const f = p.frame;
        if (!f) return true;
        if (
          f.number !== n ||
          p.paused ||
          !p.performing ||
          f.time < final - 0.00001 ||
          f.time > final + 1 / 60 + 0.001
        )
          throw Error('clock drift at ' + JSON.stringify(tr.stats()));
        maxStep = Math.max(maxStep, f.time - final);
        final = f.time;
        highest = Math.max(highest, f.blend);
        if (f.blend >= 0.91 && f.time > 15 && c.night.travelers?.companion) guest = true;
        if (highest > 0.99 && f.blend < 0.01) lowered = true;
        if (f.cue) count.add(f.cue);
        if (c.night.travelers.guest?.number === n && arrival < 0) arrival = Math.round(f.time * 10) / 10;
        if (reel.shotName === 'detail') hands++;
        if (p.currentShot?.detail && f.time >= p.currentShot.detail.start && f.time < p.currentShot.detail.end)
          macro++;
        if (c.night.saloon.looking === 'film') atSeat++;
        if (!contract && highest > 0.997) {
          contract = true;
          draw();
        }
        return false;
      });
      draw();
      if (
        !p.inTown ||
        p.sleeve.finished(n) === preview ||
        Math.abs(final - duration) > 0.019 ||
        !contract ||
        !lowered
      )
        throw Error(
          'record interrupted ' +
            JSON.stringify({ ...tr.stats(), highest, final, duration, preview, contract, lowered }),
        );
      return {
        ...tr.stats(),
        n,
        cues: count.size,
        peak: highest,
        drift: maxStep - 1 / 60,
        city: lowered,
        guest,
        arrival,
        hands,
        macro,
        atSeat,
      };
    }, head);
    if (book) {
      assert(!head.preview);
      assert.equal(item.complete, i + 1);
      assert(item.atSeat > head.duration * 55, 'Film mode lost on ' + n);
      assert(item.hands <= item.macro);
      if (mix && i > 0) assert.ok(Math.abs(head.wait - 18) < 0.04, 'mix lost its city break');
    }
    if (previous) assert.ok(item.simulation - previous.simulation > head.duration + head.wait - 0.15);
    previous = item;
    console.log(
      n,
      head.world,
      head.preview ? 'preview' : 'recording',
      'gap',
      head.wait,
      's ·',
      JSON.stringify(item),
      'in',
      Math.round((Date.now() - start) / 100) / 10,
      's',
    );
  }
  const turns = Number(process.env.WAYPOINT_TURNS) || 0;
  if (turns) assert.ok(previous.laps >= turns, 'required ' + turns + ' complete loops');
  const end = await page.evaluate(() => {
    const { city: c, run, draw } = window.waypoint,
      d = c.duty;
    c.night.conductor.home();
    c.night.command('wheel');
    // A return is an actual walk from the chosen seat, including the
    // turn past the last passenger and both hands settling on the wheel.
    const trip = run(9, () => d.relief.position === 'wheel');
    if (trip >= 9 || c.night.returnWalk.active) throw Error('Incomplete return to the driver');
    run(.25);
    draw();
    const result = { wheel: d.relief.position, reserved: d.model.seats.filter((s) => s.visitor).length };
    c.quit();
    run(0.4);
    draw();
    return { ...result, open: c.night.active };
  });
  assert.deepEqual(end, { wheel: 'wheel', reserved: 0, open: false });
  console.log('Finished', requests.length, 'records, clean return to the cab and timetable.');
});
