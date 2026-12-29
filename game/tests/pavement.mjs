import assert from 'node:assert/strict';

export async function pavement(server) {
  const { Walker, impressions, elbowRoom, bridgeRail, dry, crossings, obstacles } =
    await server.ssrLoadModule('/src/inside/quays.ts');
  const { cast, chicks, clippings, distance } = await server.ssrLoadModule('/src/story/route.ts');
  const { racks } = await server.ssrLoadModule('/src/inside/luggage.ts');
  const { Rng } = await server.ssrLoadModule('/src/core/math.ts');
  const { Bearing } = await server.ssrLoadModule('/src/inside/bearing.ts');
  const p = new Walker(() => {}),
    rng = new Rng(139);
  let trials = 0,
    steps = 0,
    nearest = 9;
  function test(goal, radius, talk, hz) {
    const start = [p.x, p.z];
    if (distance(p, goal) < talk) return;
    assert.ok(p.go(goal, radius), 'No way out at ' + start);
    for (let k = 0; k < 35 * hz && p.route.length; k++) {
      const x = p.x,
        z = p.z;
      p.update(1 / hz, 0, 0, 0, false);
      if (!dry(p.x, p.z, p.stage, 0, p.bridge, false)) assert.fail('Left pavement at ' + [p.x, p.z]);
      if (Math.hypot(x - p.x, z - p.z) > 4.09 / hz) assert.fail('Skipped a step at ' + [x, z]);
      for (const at of crossings) {
        const u = Math.abs(p.x),
          d = Math.abs(p.z - at) - bridgeRail.z;
        const a = Math.max(0, u - bridgeRail.b, bridgeRail.a - u);
        nearest = Math.min(nearest, Math.hypot(a, d));
      }
      for (let i = 0; i < cast.length; i++)
        if (distance(p, cast[i]) < elbowRoom[i] - 0.001) assert.fail('Bumped ' + cast[i].name);
      for (const o of obstacles) {
        if (Math.abs(o.z - p.z) > 2) continue;
        if (distance(p, o) < (o.r < 1 ? 0.949 : 1.57)) assert.fail('Hit furniture at ' + [p.x, p.z]);
      }
      steps++;
    }
    if (p.route.length || distance(p, goal) > talk)
      assert.fail('Stopped short ' + JSON.stringify({ start, goal, hz, stage: p.stage, at: [p.x, p.z] }));
    trials++;
  }
  for (const hz of [20, 30, 60, 120]) {
    p.stage = 3;
    for (const z of crossings)
      for (const s of [-1, 1]) {
        p.bridge = false;
        p.reset({ x: s * 4.77, z: z - 1.46 });
        test({ x: -s * 4.77, z: z + 1.21 }, 0.35, 0.84, hz);
      }
  }
  for (let i = 0; i < 172; i++) {
    p.stage = rng.int(0, 3);
    p.bridge = p.stage === 3 && i % 2 === 1;
    let x, z;
    do {
      x = rng.range(-12.58, 12.58);
      z = rng.range(p.boundary + 0.01, 7.35);
    } while (!dry(x, z, p.stage, 0, p.bridge, false));
    p.reset({ x, z });
    const pick = (all) => rng.pick(all.filter((n) => n.z >= p.boundary));
    const hz = rng.pick([20, 24, 30, 60, 90, 120]);
    if (i % 4 === 0) test(pick(cast), 1.39, 2.43, hz);
    if (i % 4 === 1) test(pick(chicks), 0.83, 1.559, hz);
    if (i % 4 === 2) test(pick(clippings), 0.63, 1.24, hz);
    if (i % 4 === 3) test(pick(racks.flat()), 0.38, 0.99, hz);
  }
  assert.ok(nearest >= 0.754 && trials >= 190 && steps > 12000);
  const marks = (x) => {
    const dots = [];
    impressions(
      { x, z: 0 },
      [
        { x: 5, z: 0 },
        { x: 5, z: 2.44 },
      ],
      11,
      (_, x, z) => dots.push([x, z].map((n) => +n.toFixed(4))),
    );
    return dots;
  };
  assert.deepEqual(
    marks(0.31),
    marks(0).filter(([x]) => x > 0.67),
  );
  const look = { lookX: 0.051, lookY: 0.065, dragging: false },
    guide = new Bearing();
  p.reset({ x: 0, z: 2 });
  p.go(cast[0], 1.39);
  guide.follow(cast[0]);
  guide.update(p, look, 1 / 60, true);
  const snap = { ...look };
  for (let k = 0; k < 50; k++) guide.update(p, look, 1 / 60, true);
  assert.deepEqual(look, snap, 'Reframed while reduced motion was on');
  guide.follow(cast[0]);
  look.dragging = true;
  guide.update(p, look, 1 / 60, false);
  look.dragging = false;
  look.lookX = -2;
  guide.update(p, look, 0.04, false);
  assert.equal(look.lookX, -2, 'View overrides manual look');
  console.log(trials + ' guided walks · ' + steps + ' steps · ' + nearest.toFixed(2) + ' m minimum rope clearance');
}
