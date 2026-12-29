import assert from 'node:assert/strict';

export async function draught(server) {
  const { Flight, STEP, waypoint, distance, ceiling, range } = await server.ssrLoadModule('/src/air/courier.ts');
  const f = new Flight();
  let stamps = 0,
    tests = 0,
    captures = 0;
  for (let course = 0; course < 3; course++)
    for (const dt of [1 / 120, 1 / 60, 1 / 30, 1 / 20]) {
      for (const boost of [false, true]) {
        f.reset(course, true);
        let biggest = 0;
        for (let i = 0; i < 70 / dt && !f.home; i++) {
          const hit = f.step(dt, { right: 0, up: 0, boost });
          if (hit) {
            stamps++;
            assert.equal(hit, 'centre', JSON.stringify({ course, dt, boost, i, hit }));
          }
          const k = Math.floor(f.s / STEP) + Math.round((f.s % STEP) / STEP) - 1;
          for (const line of f.wake.lines[k] ?? []) biggest = Math.max(biggest, Math.abs(line.slide));
        }
        assert.equal(f.score, 13);
        assert.equal(f.combo, 13);
        assert(biggest < 0.01, 'Glide pilot cut across a tether by ' + biggest);
        assert(Math.abs(f.s - distance) < 0.031 && Math.hypot(f.x, f.y) < 0.15);
        f.step(dt, { right: 1, up: -1, boost: true });
        assert(f.end > 0);
        assert.equal(f.marks.length, 13);
      }
      const g = waypoint(course, 0);
      for (const side of [1, -1]) {
        for (const [x, y, goal] of [
          [g.radius, 0, 'edge'],
          [g.radius + 1, 0, 'edge'],
          [g.radius - 1, 0, 'edge'],
          [g.radius - 2.31, 0, 'stamp'],
          [0, g.radius - 1, 'stamp'],
          [0, g.radius + 1, 'miss'],
          [g.radius + 4.63, 0, 'miss'],
          [g.radius, 9, 'miss'],
        ]) {
          const delta = x * side;
          f.reset(course, false);
          assert(f.wake.lines.flat().every((l) => l.slide === 0 && !l.passage && !l.buffeted));
          f.x = g.x + delta;
          f.y = g.y + y;
          f.s = STEP - 14;
          f.speed = 24;
          const sx = f.x;
          let hit;
          let slide = 0;
          while (!hit && f.s < STEP + 2) {
            hit = f.step(dt, { up: 0, right: 0, boost: false, target: { x: sx, y: g.y + y } });
            slide = Math.max(slide, ...f.wake.lines[0].map((l) => Math.abs(l.slide)));
          }
          tests++;
          assert.equal(hit, goal, JSON.stringify({ course, dt, delta, y, x: f.x, dy: f.y - g.y, goal, hit, slide }));
          if (hit === 'edge') {
            assert(slide > 1.9);
            assert(f.speed < 22.78);
            assert(f.vx !== 0);
            captures++;
          }
        }
      }
      f.reset(course, false);
      for (let i = 0; i < 58 / dt; i++) {
        const side = Math.sign(Math.sin(i * dt * 1.31));
        f.step(dt, { right: side, up: 1, boost: (i * dt) % 2 < 1.3 });
        assert(Math.abs(f.x) <= range && Math.abs(f.y) <= ceiling && Number.isFinite(f.pitch));
      }
      assert.equal(f.marks.length, 13);
    }
  console.log(
    'Air currents · ' +
      stamps +
      ' centre passes, ' +
      tests +
      ' swept crossings, ' +
      captures +
      ' soft impacts at 20–120 Hz',
  );
}
