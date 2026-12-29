// Small ensemble and close-ups in the moving coach. The actual song and
// above-seat displays run on the studio clock. Synthetic cue envelopes let
// the actors repeat the same short gestures for contact and eyeline review.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { studio } from '../scripts/album/studio.mjs';
const output = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (output) await mkdir(output, { recursive: true });
const actions = [
  ['Alma', 'screen', -0.944, 4, [0.025, 1.62, -0.19, -0.92, 1.55, 0.16, 46], [12.9, 13.35, 14.4, 16.37]],
  ['Ted', 'window', 0.944, 6, [0.6, 1.79, 1.3, 0.95, 1.745, 1.87, 38], [12.9, 14.6, 15.35, 16.2, 17.6, 19.37]],
  ['Wes', 'tap', -0.503, 6, [0.09, 0.69, 1.39, -0.39, 0.54, 1.57, 37], [12.9, 13.4, 13.7, 14.15]],
  ['Danny', 'nod', 0.944, 2, [0.44, 1.8, -1.91, 0.944, 1.65, -1.335, 46], [12.9, 13.37, 13.6, 13.96]],
];
await studio(
  1440,
  900,
  async (page) => {
    await page.evaluate(async () => {
      const { Company } = await import('/src/company/company.ts');
      const { tailor } = await import('/src/company/wardrobe.ts');
      const { dressFare } = await import('/src/passengers/distance.ts');
      const { bench, deck } = await import('/src/bus/saloon.ts');
      const { SeatPose } = await import('/src/bus/seatPose.ts');
      const { FIFTH, latitude, elevation } = await import('/src/manhattan/line.ts');
      const { cuePair } = await import('/src/album/clock.ts');
      await film.board({ record: 117, at: 10.8, seed: 4, line: 0, sky: 2 });
      const d = waypoint.city.duty;
      // Only used in this studio session. The synthetic cast replaces the
      // initial load on the stationary camera side, with the same skeletons.
      for (const q of d.coach.people) q.rider.fig.root.visible = false;
      if (d.coach.extra?.rider) d.coach.extra.rider.fig.root.visible = false;
      window.actor = ([name, kind, x, row, lens, marks]) => {
        const tickets = Array.from({ length: 42 }, (_, i) => ({ from: 0, to: 3, style: 2145 + i, paid: true }));
        const seat = { x, y: deck, z: bench[row], taken: true, vip: row > 0 && row < 5, narrow: false };
        const company = new Company(tickets, [seat]);
        const ticket = tickets.find((t) => company.person(t).name === name);
        if (!ticket) throw Error(name);
        const part = company.person(ticket);
        const { fig, performance } = tailor(part, true);
        dressFare(fig.root);
        fig.onboard = fig.focus = true;
        fig.sit = fig.sitTarget = 1;
        fig.seatSide = Math.sign(seat.x);
        fig.root.position.set(x, seat.y, seat.z);
        fig.seatPose = new SeatPose();
        company.seat({ ticket, rider: { fig, seat, state: 'seated' }, performance, exit: { x: 1.2, z: 0 } });
        d.model.cabin.add(fig.root);
        company.context.quiet = true;
        const bus = {
          v: kind === 'tap' || kind === 'nod' ? 0 : 8,
          gLong: 0,
          gLat: 0,
          yaw: 0,
          x: FIFTH,
          z: latitude(88),
          y: 0,
        };
        const cues = kind === 'screen' ? [{ start: 13, end: 16.6, text: 'Listening' }] : [];
        const out = [];
        const seen = new Set();
        let shot = 0;
        for (let i = 0; shot < marks.length; i++) {
          const now = 12 + i / 30;
          const dt = 1 / 30,
            t = (i + 1) * dt;
          const [cue, next] = cuePair(cues, now);
          company.context.song = {
            number: 117,
            time: now,
            duration: 240,
            blend: 1,
            paused: false,
            preview: false,
            cue,
            next,
            timing: 'timed',
            energy: bus.v ? 0.17 : 0.17 + 0.7 * Math.max(0, Math.min(1, (now - 13) * 3)),
          };
          bus.z -= bus.v * dt;
          bus.y = elevation(bus.z);
          company.step(bus, dt, t, false);
          fig.seatPose.follow(fig, seat, dt);
          fig.update(dt, t);
          const effect = company.responses[0].listening;
          if (effect) seen.add(effect.kind);
          if (now < marks[shot]) continue;
          const jpg = film.take({ space: 'cabin', lens, view: 0, iris: 0 }, 0, 'image/jpeg', 0.97);
          out.push({ time: now.toFixed(2), kind: effect?.kind, weight: effect?.weight?.toFixed(2), jpg });
          shot++;
        }
        company.clear();
        fig.root.removeFromParent();
        fig.dispose();
        return { seen: [...seen], out };
      };
    });
    for (const action of actions) {
      const { out, seen } = await page.evaluate((a) => actor(a), action);
      console.log(action[0], seen, out.map((s) => s.time + ' ' + (s.weight || '–')).join(' · '));
      for (const s of out)
        if (output) await writeFile(output + '/' + action[0] + '-' + s.time + '.jpg', Buffer.from(s.jpg, 'base64'));
      assert.ok(seen.includes(action[1]), action[0] + ' missing ' + action[1]);
    }
  },
  1,
  false,
);
