import assert from 'node:assert/strict';
import { createServer } from 'vite';

// No DOM or GPU. Run the same SI-unit solver used in the browser.
const server = await createServer({
  configFile: false, logLevel: 'error', server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true }, appType: 'custom',
});
try {
  const { Colliders, contact, discContact } = await server.ssrLoadModule('/src/world/colliders.ts');
  const { resolve } = await server.ssrLoadModule('/src/world/impact.ts');
  const { BUS, BusPhysics } = await server.ssrLoadModule('/src/bus/physics.ts');
  const { Rng } = await server.ssrLoadModule('/src/core/math.ts');
  const near = (a, b, epsilon = 1e-6) => assert.ok(Math.abs(a - b) < epsilon, `${a} differs from ${b}`);
  const box = (x, z, hx, hz, yaw = 0) => ({ x, z, hx, hz, yaw });

  // These edge contacts were missed by the old row of circles.
  const outline = box(0, 0, 1.26, 5.64);
  const post = box(1.28, -5.64, .07, .05);
  assert.ok(contact(outline, post));
  assert.equal(contact(outline, box(1.34, -5.64, .07, .05)), null);
  assert.equal(contact(outline, { ...post, disabled: true }), null);
  const disc = discContact(0, 0, .27, outline);
  near(disc.depth, 1.53);
  near(disc.nx, 1);
  assert.equal(discContact(0, 0, .27, { ...outline, disabled: true }), null);
  assert.equal(discContact(3, 2, .1, outline), null);
  const body = (m, shape, vx, vz, spin = 0) => ({ ...shape, vx, vz, spin, mass: m, inertia: m * (shape.hx ** 2 + shape.hz ** 2) / 3 });
  const kinetic = b => .5 * (b.mass * (b.vx ** 2 + b.vz ** 2) + b.inertia * b.spin ** 2);
  const headOn = body(BUS.mass, outline, 0, -18);
  const target = body(1500, box(0, -7.7, .9, 2.1), 0, 0);
  const event = resolve(headOn, contact(headOn, target), target);
  assert.equal(event.surface, 'car');
  assert.ok(target.vz < -12 && headOn.vz > -18 && headOn.vz < 0);
  near(headOn.spin, 0);
  near(target.spin, 0);
  const rng = new Rng(101);
  let resolved = 0;
  for (let i = 0; i < 1600; i++) {
    const a = body(10900, box(0, 0, 1.26, 5.64, rng.range(-3, 3)), rng.range(-15, 15), rng.range(-15, 15), rng.range(-1, 1));
    const b = body(1540, box(rng.range(-6, 6), rng.range(-6, 6), .92, 2.1, rng.range(-3, 3)), rng.range(-12, 12), rng.range(-12, 12), rng.range(-2, 2));
    const ab = contact(a, b), ba = contact(b, a);
    assert.equal(!!ab, !!ba);
    if (!ab) continue;
    near(ab.depth, ba.depth);
    near(ab.nx, -ba.nx);
    near(ab.nz, -ba.nz);
    near(Math.hypot(ab.nx, ab.nz), 1);
    const px = a.vx * a.mass + b.vx * b.mass, pz = a.vz * a.mass + b.vz * b.mass;
    const energy = kinetic(a) + kinetic(b);
    if (resolve(a, ab, b)) resolved++;
    near(px, a.vx * a.mass + b.vx * b.mass);
    near(pz, a.vz * a.mass + b.vz * b.mass);
    assert.ok(kinetic(a) + kinetic(b) <= energy + 1e-6, 'Collision added energy');
    assert.equal(contact(a, b), null, 'Unresolved penetration');
  }
  assert.ok(resolved > 120);

  const route = {
    at: (s) => ({ x: 0, y: 0, z: -s, hw: 4.4, bay: 0, tx: 0, tz: -1 }),
    offset: (s, x) => ({ x, y: 0, z: -s, yaw: 0 }),
    project: (x, z) => ({ s: -z, lat: x, dist: Math.abs(x) }),
    onBridge: () => false,
  };
  const terrain = { ground: () => .02 };
  const idle = { throttle: 0, steer: 0, brake: 0 };
  const gas = { ...idle, throttle: 1 };
  const brake = { ...idle, brake: 1 };
  const bus = (col = new Colliders(), lane = 0) => {
    const b = new BusPhysics(route, terrain, col);
    b.place(0, lane);
    return b;
  };
  const run = (b, command, seconds, fps = 60) => {
    for (let i = 0; i < Math.round(seconds * fps); i++) b.update(1 / fps, command);
  };
  const stoppingDistance = (wetness, lane = 0) => {
    const b = bus(undefined, lane);
    b.v = 20;
    b.wetness = wetness;
    run(b, brake, 12);
    near(b.v, 0);
    return -b.z;
  };
  const dry = stoppingDistance(.08), wet = stoppingDistance(.64), gravel = stoppingDistance(.64, 6);
  assert.ok(dry > 24 && wet > dry + 2 && gravel > wet + 6);
  const unloaded = bus(), loaded = bus();
  loaded.passengers = 32;
  run(unloaded, gas, 4);
  run(loaded, gas, 4);
  assert.ok(unloaded.v > loaded.v + 1);
  const slower = bus();
  run(slower, gas, 4, 120);
  near(unloaded.v, slower.v, .05);
  near(unloaded.z, slower.z, .25);
  const backing = bus();
  run(backing, idle, .2);
  run(backing, { ...brake, reverse: 1 }, 2);
  assert.ok(backing.v < -1.5 && backing.v >= -2.9);
  const left = bus(), right = bus();
  left.v = right.v = 8;
  run(left, { ...gas, steer: .45 }, .65);
  run(right, { ...gas, steer: -.45 }, .65);
  assert.ok(left.spin > 0 && left.x < 0 && left.lean > 0);
  near(left.x, -right.x);
  near(left.yaw, -right.yaw);
  const bridge = new BusPhysics({ ...route, onBridge: () => true }, terrain, new Colliders());
  bridge.place(0, 3.1);
  bridge.side = 7;
  bridge.v = 19;
  let railHits = 0;
  for (let i = 0; i < 90; i++) {
    bridge.update(1 / 60, idle);
    railHits += bridge.hits.filter(h => h.surface === 'rail').length;
    for (const z of [-bridge.hz, bridge.hz]) for (const x of [-bridge.hx, bridge.hx])
      assert.ok(bridge.toWorld(x, 0, z).x <= 4.63, 'Bridge overhang breached rail');
  }
  assert.ok(railHits >= 1 && bridge.v > 0);
  const wall = new Colliders();
  const wallBody = box(0, -9, 5, .01);
  wall.add(wallBody);
  const fast = bus(wall);
  fast.v = 35;
  run(fast, idle, .5, 30);
  assert.ok(fast.z > -3.36 && fast.v < 0, 'Thin obstacle was tunneled through');
  const fences = new Colliders();
  const fence = { ...box(0, -6.17, 1.1, .1), surface: 'timber', breakable: { kind: 'barrier', work: 4800, mass: 43 } };
  fences.add(fence);
  const slowly = bus(fences);
  slowly.v = .7;
  run(slowly, idle, 2);
  assert.ok(!fence.disabled && slowly.z > -.5);
  const crash = bus(fences);
  crash.v = 13;
  let broken = 0;
  for (let n = 0; n < 120; n++) {
    crash.update(1 / 60, idle);
    broken += crash.hits.filter(h => h.broken).length;
  }
  assert.ok(fence.disabled && crash.z < -22);
  assert.equal(broken, 1);
  assert.equal(fences.near(0, -6.17, 2).size, 0);
  console.log(`${resolved} two-body impulses · OBB contact, separation, momentum and energy passed`);
  console.log(`72 km/h stop · dry ${dry.toFixed(1)} m · rain ${wet.toFixed(1)} m · shoulder ${gravel.toFixed(1)} m`);
  console.log('Weight, timestep, steering symmetry, reverse, guard rail, thin-wall and fracture tests passed');
} finally {
  await server.close();
}
