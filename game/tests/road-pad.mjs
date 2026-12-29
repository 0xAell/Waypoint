import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// An instrumented test of manual control with both driver aids off.
// The program moves only the pad inputs and requests service at the curb.
// Never set a bus pose, override a collision, or take a route shortcut.
await shift(async (p) => {
  for (const [line, sky, seed] of [
    [0, 1, 7],
    [1, 0, 23],
  ]) {
    const trip = await p.evaluate(
      ([line, sky, seed, works]) => {
        // Simulated pad inputs sampled at 10 Hz. No commands to game controllers.
        let stopping;
        function decide(d) {
          const { bus: b, route: r, s } = d,
            v = b.v;
          const clip = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
          const call = r.delta(s, d.stop.s);
          // Mark the last 25m in the curb lane, carry clearance through each turn.
          const look = 4.7 + Math.min(7, v * 0.67);
          const pos = s + look - 3;
          const next = r.at(pos);
          const corner = Math.abs(next.curve) > 0.015 || Math.abs(r.at(pos + 5).curve) > 0.015;
          const dock = clip((31 - call) / 21);
          // Aim through the temporary lane. Ease into a half-cosine
          // line independently of the game's pursuit and speed curves.
          const site = d.works ? r.delta(d.works.mid, s) : Infinity;
          const transition = clip((75 - Math.abs(site + look - 3)) / 53);
          const avoid = 1.22 * (1 - Math.cos(transition * Math.PI));
          const aim = r.offset(pos, next.hw - (corner ? 2.65 : 2.13 - 0.59 * dock) - avoid);
          const dx = aim.x - b.x + b.fx * 3,
            dz = aim.z - b.z + b.fz * 3;
          const lateral = dx * b.fz - dz * b.fx;
          const wheel = Math.atan2(12.56 * lateral, dx * dx + dz * dz) - 0.074 * b.spin;
          const full = 0.66 - 0.603 * clip(Math.abs(v) * 0.04) ** 0.55;
          const steer = clip(Math.round((wheel / full) * 255) / 255, -1, 1);
          // Only visible traffic and the stop line. Don't take the instructor's
          // target speed, amber decision or pedal demand as inputs.
          const { color, distance, signal: head } = d.guidance;
          if (stopping !== head || color === 'green') stopping = null;
          if (color === 'amber' && distance > (v * v) / 4.68 + 0.27 * v + 1.46) stopping = head;
          const yellow = stopping === head;
          const signal = (yellow || color === 'red') && distance < call;
          const ahead = signal ? distance - 3.15 : call - 0.64;
          const wet = b.wetness > 0.6;
          let target = Math.min(
            wet ? 9.45 : 10.41,
            Math.sqrt(6.16 ** 2 + 2.18 * Math.max(0, Math.abs(site) - 82)),
            Math.sqrt(Math.max(0, ahead - Math.max(0, v * 0.41 + 0.21)) * (wet ? 2.45 : 2.72)),
            Math.max(0, ahead * 1.1),
          );
          for (let i = 0; i < 47; i += 4) {
            const k = Math.abs(r.at(s + i).curve);
            if (k > 0.008) target = Math.min(target, Math.sqrt(1.79 / k + 2.55 * Math.max(i - 8, 0)));
          }
          // Read the physical taxi and its lamp in the lane, never
          // its destination, fare timer or the instructor's gap model.
          for (const cab of d.fleet.bodies()) {
            if (cab.kind !== 'taxi' || Math.cos(cab.yaw - b.yaw) < 0.87) continue;
            const dx = cab.x - b.x,
              dz = cab.z - b.z;
            const m = dx * b.fx + dz * b.fz;
            if (m <= 0 || m > 55 || Math.abs(dx * b.fz - dz * b.fx) > (cab.indicating === 1 ? 4.1 : 2.91)) continue;
            const part = r.project(cab.x, cab.z);
            if (avoid > 0.05 && part.lat < r.at(part.s).hw - 4.44 - avoid) continue;
            if (part.lat < r.at(part.s).hw - (cab.indicating === 1 ? 5.7 : 4.38)) continue;
            const v0 = cab.indicating === -1 ? Math.min(9, cab.v) : 0;
            const space = Math.max(0, m - 13.7);
            target = Math.min(target, Math.sqrt(v0 * v0 + 2.53 * space), v0 + 0.67 * space);
          }
          const speed = target - v;
          let forward = clip(0.129 + speed * 0.577),
            back = clip(-speed * 0.958);
          if (back) forward = 0;
          if (ahead < 0.26 || target < 0.06) {
            forward = 0;
            back = signal ? 0.49 : 0.4;
          }
          return { steer, forward, back };
        }
        const { city: c, input, run, draw } = waypoint;
        input.clear();
        c.start(line, sky, seed, undefined, false, works ? 'works' : 'local');
        c.steering = c.training = false;
        const d = c.duty,
          b = d.bus;
        const stops = [];
        let failure = '';
        for (let i = 0; i <= d.stages; i++) {
          let tick = 0;
          if (i)
            run(230, () => {
              if (d.index !== i || (d.gap.can && Math.abs(b.v) < 0.05)) return true;
              if (!(tick++ % 6)) Object.assign(input.stick, decide(d));
            });
          if (!d.gap.can || d.index !== i || !d.active) {
            failure = JSON.stringify([i, d.index, d.status, d.time, d.gap, b.v, d.flash, d.guidance.remaining]);
            break;
          }
          if (i === 1 || i === d.stages) draw();
          input.clear();
          stops.push([i, d.gap.exact, +d.gap.f.toFixed(2), +d.gap.q.toFixed(2), +d.gap.longitudinal.toFixed(2)]);
          c.act('doors');
          run(88, () => d.parked && !d.holdUntil);
          c.act('doors');
          run(6, () => !d.active || d.status === 'approach');
        }
        const q = d.score();
        return {
          failure,
          code: q.code,
          calls: q.calls,
          seats: q.aboard,
          off: d.coach.exits,
          scheduled: d.boardings.length,
          timely: q.onTime,
          exact: q.exact,
          points: q.points,
          rough: q.rough,
          red: q.red,
          speed: q.speeding,
          crash: q.crashes,
          miss: q.missed,
          tow: q.tows,
          markers: d.crew?.markers.filter((p) => p.fallen).length ?? 0,
          assists: q.detail.reduce((bits, x) => bits | x.meter.assists, 0),
          stops,
        };
      },
      [line, sky, seed, process.argv.includes('--works')],
    );
    console.log(JSON.stringify(trip));
    assert.equal(trip.failure, '');
    assert.equal(trip.seats, trip.scheduled);
    assert.equal(trip.off, trip.seats);
    assert.equal(trip.markers, 0);
    assert.equal(trip.assists + trip.red + trip.speed + trip.crash + trip.miss + trip.tow + trip.rough, 0);
    assert(trip.exact >= trip.calls - 2);
  }
});
