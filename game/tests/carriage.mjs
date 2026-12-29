import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { quietPage } from './quiet.mjs';
import { axles } from './carriage-axles.mjs';
import { backing, cabinet, controls, pedals, ticketTurn, wingGrip } from './carriage-cab.mjs';
import { glazing, impacts } from './carriage-impact.mjs';
import { crossSlope, handholds, headroom, shelves } from './carriage-saloon.mjs';
import { footwell } from './carriage-footwell.mjs';
import { passingRoom } from './carriage-pairs.mjs';
import { markings } from './carriage-stop.mjs';

function doorGear() {
  const { game: g, THREE: T } = window.waypoint;
  const m = g.model;
  const cylinders = m.body.getObjectByName('Door cylinders');
  const pistons = m.body.getObjectByName('Door pistons');
  const guides = m.body.getObjectByName('Door guides');
  const crosshead = m.body.getObjectByName('Door crosshead');
  const yoke = new T.Matrix4();
  const sleeve = new T.Matrix4(), ram = new T.Matrix4(), leaf = new T.Matrix4();
  const pin = new T.Vector3(), rod = new T.Vector3(), housing = new T.Vector3(), p = new T.Vector3();
  let minStep = 1, aperture = 2, seal = 1, overlap = 1, error = 0, plug = 1, capture = 1;
  const previous = new Float64Array(4);
  for (let step = 0; step <= 96; step++) {
    m.moveDoors(step / 96);
    for (const [i, { pivot, carrier, dir, rail }] of m.leaves.entries()) {
      const panel = pivot.getObjectByName('Moving door panel');
      const vertices = panel.geometry.attributes.position;
      pivot.updateMatrix();
      carrier.updateMatrix();
      panel.updateMatrix();
      leaf.multiplyMatrices(pivot.matrix, carrier.matrix).multiply(panel.matrix);
      const centre = i < 2 ? -4.45 : 0;
      let gap = 2;
      for (let n = 0; n < vertices.count; n++) {
        p.fromBufferAttribute(vertices, n).applyMatrix4(leaf);
        if (p.y < 2.47) gap = Math.min(gap, dir * (centre - p.z));
        if (p.x > .89) minStep = Math.min(minStep, p.y - .448);
        if (rail && Math.abs(p.z) > .683) plug = Math.min(plug, p.x - 1.272);
      }
      seal = Math.min(seal, gap);
      if (!step && gap > .0001) throw Error('Light through closed doors ' + gap);
      if (step === 96) aperture = Math.min(aperture, 2 * gap);
      if (rail) {
        // Retraction of the two-stage header and engagement of the
        // rollers in the channel on the inside of the kickplates.
        const roller = .621 + dir * carrier.position.z;
        capture = Math.min(capture, roller - .012 - .009, .646 - roller - .009);
        error = Math.max(error, Math.abs(rail.position.x - crosshead.position.x),
          Math.abs(carrier.position.x - crosshead.position.x), Math.abs(rail.position.z * 2 - carrier.position.z));
        if (step === 96 && gap < .588) throw Error('Centre opening ' + gap);
        continue;
      }
      cylinders.getMatrixAt(i, sleeve);
      pistons.getMatrixAt(i, ram);
      rod.setFromMatrixPosition(ram);
      housing.setFromMatrixPosition(sleeve);
      const length = rod.distanceTo(housing);
      pin.set(-.095, 2.601, dir * .052).applyMatrix4(pivot.matrix);
      error = Math.max(error, pin.distanceTo(rod), p.set(0, 0, length).applyMatrix4(sleeve).distanceTo(pin));
      guides.getMatrixAt(i, yoke);
      const slider = p.set(0, 2.503, dir * .272).applyMatrix4(carrier.matrix).applyMatrix4(pivot.matrix);
      const runner = pin.set(0, 2.503, dir * .272).applyMatrix4(pivot.matrix);
      error = Math.max(error, slider.distanceTo(housing.setFromMatrixPosition(yoke)), Math.abs(slider.z - runner.z));
      if (runner.x > slider.x + .00001 || runner.x < slider.x - .27201) throw Error('Yoke travel');
      if (length < previous[i] - .000001) throw Error('Piston over centre');
      previous[i] = length;
      overlap = Math.min(overlap, .364 + .3595 - length);
    }
  }
  m.moveDoors(m.doors);
  if (minStep < .003 || aperture < .92 || seal < -.00001 || overlap < .023 || error > .00001 ||
      plug < .025 || capture < .005)
    throw Error('Door gear ' + JSON.stringify({ minStep, aperture, seal, overlap, error, plug, capture }));
  return { apertureMm: Math.floor(aperture * 1000), stepMm: Math.round(minStep * 1000),
    bodyClearanceMm: Math.floor(plug * 1000), rollerMarginMm: Math.round(capture * 1000),
    strokeOverlapMm: Math.floor(overlap * 1000), pinErrorMm: Math.ceil(error * 1e6) / 1000 };
}

function interlock() {
  const { game: g, run } = window.waypoint;
  const hold = [];
  for (const taps of [1, 2, 5]) {
    // Restart during the previous closing stroke and retry the button.
    // A queued close must be cancellable while the last rider turns.
    g.start(1, false);
    run(.38);
    const last = g.riders.at(-1);
    for (let i = 0; i < taps; i++) g.toggleDoors();
    if (!!g.queued !== !!(taps % 2)) throw Error('Entry retry');
    run(12, () => !g.queue.length && !g.boarding && last.state === 'boarding');
    const p = last.fig.root.position;
    if (g.arrivals !== 1 || g.settled() || !g.bus.locked || g.model.doorTarget !== 1 ||
      p.x < .92 || g.leg !== 0) throw Error('Lost interlock ' + JSON.stringify({ taps, p, leg: g.leg }));
    if (g.queued) g.toggleDoors();
    if (g.queued || g.leg) throw Error('Could not cancel during last step');
    g.toggleDoors();
    const elapsed = run(1, () => {
      if (p.z < -3.7 && (g.model.doors < .99 || g.model.doorTarget !== 1 || !g.bus.locked))
        throw Error('Swept through last rider at ' + p.z);
      return g.leg === 1;
    });
    if (elapsed < .36 || elapsed > .79 || g.leg !== 1 || g.queued || g.model.doorTarget || g.bus.locked)
      throw Error('Door release ' + JSON.stringify({ elapsed, p, leg: g.leg }));
    hold.push(Math.round(1000 * elapsed));
    run(.14);
  }
  g.start(1, true);
  run(.5);
  return { holdMs: hold };
}

async function panelling() {
  const { roofEye } = await import('/src/bus/cockpit.ts');
  const { BUS } = await import('/src/bus/physics.ts');
  const { game: g, THREE: T } = window.waypoint;
  const m = g.model;
  m.moveDoors(0);
  m.setDriverView(true);
  m.root.updateMatrixWorld(true);
  const solids = [], lining = m.body.getObjectByName('Saloon and wheel housings');
  m.body.traverseVisible(o => { if (o.isMesh && !o.userData.glass && !o.material.transparent) solids.push(o); });
  const eye = m.body.localToWorld(new T.Vector3(roofEye.x, roofEye.y, roofEye.z));
  const ray = new T.Raycaster(), to = new T.Vector3(), from = new T.Vector3();
  let pane = 0, sealed = 0;
  for (const y of [1.42, 1.6, 1.84, 2.06]) for (const z of [-5.31, -5.25, -5.19]) {
    m.body.localToWorld(to.set(1.225, y, z)).sub(eye);
    ray.far = to.length() + .09;
    ray.set(eye, to.normalize());
    const hit = ray.intersectObjects(solids, false)[0];
    if (hit) throw Error('Quarter-light blocked ' + JSON.stringify({ y, z,
      object: hit.object.name || hit.object.parent.name, local: m.body.worldToLocal(hit.point) }));
    pane++;
  }
  // The corners between each curved wheel well and the kick plate
  // should stay closed from inside too, even when the doors are open.
  for (const z of [BUS.front, BUS.rear]) for (const side of [-1, 1]) for (const d of [-1, 1]) {
    for (const [y, a] of [[.52, .64], [.78, .62], [.91, .593], [1.026, .526], [1.103, .445]]) {
      m.body.localToWorld(from.set(side * 1.073, y, z + d * a));
      m.body.localToWorld(to.set(side * 1.24, y, z + d * a)).sub(from);
      ray.far = to.length();
      ray.set(from, to.normalize());
      if (!ray.intersectObject(lining, false).length) throw Error('Light through wheel shoulder '
        + JSON.stringify({ side, y, z, d, a }));
      sealed++;
    }
  }
  m.moveDoors(m.doors);
  return { pane, sealed };
}

async function boarding() {
  const { roofEye } = await import('/src/bus/cockpit.ts');
  const { FRONT_DOOR } = await import('/src/bus/model.ts');
  const { game: g, THREE: T, run } = window.waypoint;
  const m = g.model;
  g.start(1, false);
  run(4, () => m.doors > .99);
  if (m.doors < .99) throw Error('Entry door closed');
  m.setDriverView(true);
  m.root.updateMatrixWorld(true);

  // Only the service mirror sees the reflected saloon. A reversing
  // driver should see ordinary daylight through every window.
  const windows = m.body.getObjectByName('Passenger mirror sidelights'), { mirrorCam } = g;
  if (g.aimMirror() || !mirrorCam.layers.test(windows.layers) || g.camera.layers.test(windows.layers) ||
      mirrorCam.position.distanceTo(new T.Vector3(.08, 2.34, -4.3)) > .001) throw Error('Passenger mirror aim');
  const initialV = g.bus.v;
  g.bus.v = -1;
  if (!g.aimMirror() || mirrorCam.layers.test(windows.layers)) throw Error('Reverse mirror obstruction');
  g.bus.v = initialV;
  g.aimMirror();
  m.mirrorLight(1, 0);
  const dark = windows.material.color.g;
  m.mirrorLight(1, 1);
  const litWindow = windows.material.color.g;
  m.mirrorLight(0, 1);
  if (!(litWindow > dark && windows.material.color.g > litWindow)) throw Error('Cabin lighting');
  m.mirrorLight(g.sky.night, m.cabinK);
  window.waypoint.draw();

  // Sightlines from the actual driving position to both edges of the
  // clear opening. Include the dashboard, handrails and open door leaves.
  const booth = m.body.getObjectByName('Driver partition');
  const solids = [];
  for (const root of [booth, m.controls.root, m.body.getObjectByName('Saloon and wheel housings'),
    ...m.leaves.map(l => l.pivot)]) {
    root.traverseVisible(o => { if (o.isMesh && !o.userData.glass) solids.push(o); });
  }
  const eye = m.body.localToWorld(new T.Vector3(roofEye.x, roofEye.y, roofEye.z));
  const ray = new T.Raycaster(), to = new T.Vector3();
  let lines = 0;
  for (const x of [1.125, 1.69, 2.04]) for (let i = -7; i <= 7; i++) for (let j = 0; j < 10; j++) {
    const y = .486 + j * .16, z = FRONT_DOOR.z + i * .05;
    m.body.localToWorld(to.set(x, y, z)).sub(eye);
    ray.far = to.length();
    ray.set(eye, to.normalize());
    const hit = ray.intersectObjects(solids, false)[0];
    if (hit) throw Error('Obstructed entry ' + JSON.stringify({ x, y, z,
      object: hit.object.name || hit.object.parent.name, local: m.body.worldToLocal(hit.point) }));
    lines++;
  }

  const key = booth.getObjectByName('Register key'), light = booth.getObjectByName('Register pilot light');
  let presses = 0, depth = 0, lit = 0, down = false;
  run(10, () => {
    const active = key.position.y < -.005;
    if (active && !down) presses++;
    down = active;
    depth = Math.max(depth, -key.position.y * key.parent.scale.y);
    lit = Math.max(lit, light.material.color.r);
  });
  if (!presses || presses !== m.cabin.children.length || depth < .014 || lit < 3 ||
      key.position.y !== 0 || light.material.color.r !== 1) {
    throw Error('Register response ' + JSON.stringify({ presses, depth, lit, riders: m.cabin.children.length }));
  }
  const exiting = new T.Object3D();
  for (const x of [.51, .73, .985, 1.2, 1.4]) {
    exiting.position.set(x, .42, FRONT_DOOR.z);
    m.partition.update(1 / 30, [exiting], FRONT_DOOR.z, 1);
    if (key.position.y !== 0) throw Error('Register charged on exit');
  }
  g.start(1, true);
  run(.5);
  return { lines, presses, travelMm: +(1000 * depth).toFixed(1) };
}

async function footsteps() {
  const { Rider } = await import('/src/passengers/rider.ts');
  const { SPECIALS } = await import('/src/passengers/rules.ts');
  const { Rng } = await import('/src/core/math.ts');
  const { berth } = await import('/src/bus/steering.ts');
  const { game: g, THREE: T } = window.waypoint;
  const { bus: b, model: m, route } = g;
  const rng = new Rng(6234);
  const point = new T.Vector3(), mat = new T.Matrix4();
  const mark = 'Rider contact shadows';
  const outside = () => g.scene.children.find(o => o.name === mark);
  const inside = () => m.body.getObjectByName(mark);
  let minimum = 1, maximum = -1, frames = 0, people = 0, samples = 0;
  let hem = 1, ferrule = 1;
  const taken = m.seats.map(s => s.taken);
  for (const stop of route.stops) {
    const r = new Rider(null, 1, rng);
    try {
      const p = route.at(stop);
      const q = route.offset(stop, p.hw + p.bay + 1);
      r.standAt(g.scene, q.x, q.y + .17, q.z, q.yaw, route);
      if (!outside()?.visible || Math.abs(r.fig.root.position.y - q.y - .17) > .023)
        throw Error('Station contact at ' + stop);
    } finally { r.dispose(); }
  }
  // Check both from a normal berth and stopped half a metre out, where
  // the rider has to step from road level. Sample the two actual boot
  // meshes, including toe and heel roll, in the frame of the sprung body.
  const stop = route.stops[0], y = g.stopsProps.wait[0].y;
  for (const offset of [0, -.5]) {
    b.place(stop - 2.2, berth(route, stop) + offset);
    b.locked = true;
    m.doors = m.doorTarget = 1;
    m.sync(b, 1 / 60, 1);
    m.root.updateMatrixWorld(true);
    const local = m.cabin.matrixWorld.clone().invert();
    const kerb = y - m.cabin.matrixWorld.elements[13];
    const doors = m.leaves.map(({ carrier }) => {
      const panel = carrier.getObjectByName('Moving door panel');
      panel.geometry.computeBoundingBox();
      return {
        bounds: panel.geometry.boundingBox.clone().applyMatrix4(panel.matrix).expandByScalar(.002),
        inverse: carrier.matrixWorld.clone().invert().multiply(m.cabin.matrixWorld),
      };
    });
    for (const def of [...SPECIALS, null]) {
      const r = new Rider(def, 4, rng);
      const fig = r.fig, root = fig.root;
      // The second pass forces the bay directly behind the centre
      // doors. Reserve the aisle for larger figures and staff users.
      if (offset) for (const s of m.seats) s.taken = s.z !== 1.232 || s.x !== (def ? .503 : .944);
      const start = b.toWorld(2.09, 0, -4.45);
      r.standAt(g.scene, start.x, y, start.z, b.yaw + Math.PI / 2, route);
      const mesh = fig.meshes.find(s => s.skeleton.bones.includes(fig.legs[0].shoe));
      const { skinIndex, position } = mesh.geometry.attributes;
      const soles = fig.legs.map(({ shoe }) => {
        const indices = [], id = mesh.skeleton.bones.indexOf(shoe);
        for (let i = 0; i < position.count; i++) if (skinIndex.getX(i) === id) indices.push(i);
        if (indices.length < 20) throw Error('Missing shoe ' + fig.role);
        return { shoe, indices };
      });
      const hemPoints = [], sticks = [];
      if (fig.extras.staff) {
        const { bones } = mesh.skeleton;
        for (let i = 0; i < skinIndex.count; i++) {
          const joint = bones[skinIndex.getX(i)];
          if (joint === fig.extras.lap && position.getY(i) < -.732) hemPoints.push(i);
          if (joint === fig.extras.staff && position.getY(i) < -.747) sticks.push(i);
        }
      }
      // Sparse rigid samples include fingers, coat edges, the camera
      // and the full lengths of walking sticks and brushes.
      const envelope = fig.meshes.flatMap(part => {
        const { position, skinIndex, skinWeight } = part.geometry.attributes;
        const bones = part.skeleton.bones.map(bone => ({ bone, position, points: [] }));
        for (let i = 0; i < position.count; i += 7)
          if (skinWeight.getX(i) > .999) bones[skinIndex.getX(i)].points.push(i);
        return bones.filter(o => o.points.length);
      });
      let ticks = 0;
      const advance = () => {
        if (++ticks > 1350) throw Error('Stuck ' + fig.role);
        r.update(1 / 60, ticks / 60, 0, 0);
        if (root.parent !== m.cabin || root.position.x < .16) return;
        root.updateMatrixWorld(true);
        if (ticks % 3 === 0) for (const { bone, position, points } of envelope) {
          mat.multiplyMatrices(local, bone.matrixWorld);
          for (const i of points) {
            point.fromBufferAttribute(position, i).applyMatrix4(mat);
            if (point.x < .81 || point.x > 1.5 || Math.abs(point.z) > 5.12) continue;
            const door = point.z < -2.2 ? (point.z < -4.45 ? 0 : 1) : Number(point.z >= 0) + 2;
            const { bounds, inverse } = doors[door];
            if (bounds.containsPoint(point.applyMatrix4(inverse))) throw Error('Rider against panel ' +
              JSON.stringify({ door, role: fig.role, at: root.position, point }));
            samples++;
          }
        }
        if (!fig.footing || root.position.x < .57) return;
        if (sticks.length) {
          // Evaluate both sides of the weighted cloth, not only its
          // primary joint. The marker on the step stands 27 mm proud.
          mat.multiplyMatrices(local, mesh.matrixWorld);
          const support = (i) => {
            mesh.applyBoneTransform(i, point.fromBufferAttribute(position, i)).applyMatrix4(mat);
            const x = point.x;
            const floor = x < .892 ? .42 : x < 1.249 ? .447 : x < 1.6 - offset ? kerb - .15 : kerb;
            return point.y - floor;
          };
          for (const i of hemPoints) hem = Math.min(hem, support(i));
          for (const i of sticks) ferrule = Math.min(ferrule, support(i));
          if (Math.min(hem, ferrule) < -.008)
            throw Error('Stair clipping ' + JSON.stringify({ role: fig.role, hem, ferrule, at: root.position }));
        }
        let lowest = Infinity;
        for (const { shoe, indices } of soles) {
          mat.multiplyMatrices(local, shoe.matrixWorld);
          for (const i of indices) {
            point.fromBufferAttribute(position, i).applyMatrix4(mat);
            const x = point.x;
            const floor = x < .892 ? .42 : x < 1.156 ? .447 : x < 1.249 ? .448 :
              x < 1.6 - offset ? kerb - .15 : kerb;
            lowest = Math.min(lowest, point.y - floor);
          }
        }
        if (lowest < -.008 || lowest > .045) throw Error('Boot contact ' +
          JSON.stringify({ role: fig.role, offset, lowest, at: root.position }));
        minimum = Math.min(minimum, lowest);
        maximum = Math.max(maximum, lowest);
        frames++;
      };
      try {
        r.board(m, () => {}, () => {});
        while (fig.sit < .997) advance();
        if (outside().visible || !inside().visible) throw Error('Foot shadow did not board');
        r.leave(m, g.scene, b, y, () => {});
        while (r.state === 'leaving') advance();
        if (inside().visible || !outside().visible) throw Error('Foot shadow did not leave');
        people++;
      } finally {
        r.dispose();
        m.seats.forEach((s, i) => (s.taken = taken[i]));
      }
      if (inside().visible || outside().visible) throw Error('Orphaned foot shadow');
    }
  }
  g.start(1, true);
  waypoint.run(.5);
  if (frames < 1200 || samples < 250000) throw Error('Passenger coverage ' + [frames, samples]);
  if (hem > .075 || ferrule > .055) throw Error('Missing hem or walking stick');
  return { people, frames, samples, supportMm: [minimum, maximum].map(d => +(1000 * d).toFixed(1)),
    hemMm: +(hem * 1000).toFixed(1), ferruleMm: +(ferrule * 1000).toFixed(1) };
}

function weather() {
  const { game: g, THREE: T, renderer } = window.waypoint;
  const w = g.model.windshield;
  const water = w.glass;
  const motor = water.material.uniforms.motor.value;
  w.speed = 0;
  w.update(0, false, false);
  const park = w.left.rotation.z;
  let nearest = 1, contact = 0, reach = 0;
  for (let i = 0; i <= 480; i++) {
    w.update(i / 240, true, false);
    reach = Math.max(reach, w.left.rotation.z);
    if (w.left.rotation.z !== -w.right.rotation.z) throw Error('Wiper symmetry');
    for (const arm of [w.left, w.right]) {
      arm.updateMatrix();
      const position = arm.geometry.attributes.position;
      const p = new T.Vector3();
      for (let j = 0; j < position.count; j++) {
        p.fromBufferAttribute(position, j).applyMatrix4(arm.matrix);
        if (p.z > water.position.z + 1e-6) throw Error('Wiper penetration');
        if (Math.abs(p.z - water.position.z) > 1e-6) continue;
        const corner = Math.hypot(Math.max(0, Math.abs(p.x) - .92), Math.max(0, Math.abs(p.y - 1.81) - .35));
        nearest = Math.min(nearest, .187 - corner, Math.abs(p.x) - .0275);
        contact++;
      }
    }
  }
  if (nearest < .003 || contact < 481 * 8 || reach - park < 1.41) throw Error('Blade travel ' +
    JSON.stringify({ nearest, reach, contact }));
  // Render the real water layer alone against black and compare the
  // cleared middle of the driver's pane just before and after the sweep.
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-1.12, 1.12, .55, -.55, .1, 2);
  scene.background = new T.Color(0);
  camera.position.z = 1;
  const beads = water.clone();
  beads.position.set(0, 0, 0);
  scene.add(beads);
  const target = new T.WebGLRenderTarget(1120, 550);
  const old = renderer.getRenderTarget();
  const measure = (phase) => {
    w.update(0, true, false);
    w.update(phase, true, false);
    water.material.uniforms.seconds.value = 2;
    const pixels = new Uint8Array(210 * 150 * 4);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 135, 101, 210, 150, pixels);
    return pixels.reduce((s, p, i) => i % 4 === 3 ? s : s + p, 0);
  };
  let before, after;
  try {
    before = measure(.19);
    after = measure(.519);
  } finally {
    renderer.setRenderTarget(old);
    target.dispose();
  }
  if (!(before > 500 && after < before * .64)) throw Error('Water did not clear ' + JSON.stringify({ before, after }));
  w.update(.61, false, false);
  if (water.visible || w.window.visible || w.left.rotation.z === park) throw Error('Dry return stroke');
  w.update(2, false, false);
  if (w.left.rotation.z !== park) throw Error('Blades failed to park');
  const stationary = motor.y * (1 + motor.z);
  w.speed = 86;
  for (let i = 1; i < 250; i++) w.update(2 + i / 60, true, false);
  const moving = motor.y * (1 + motor.z);
  if (!(moving < stationary * .84)) throw Error('Sweep rate');
  w.update(7, true, true);
  w.update(8, true, true);
  if (!water.visible || water.material.uniforms.seconds.value !== 0 || w.left.rotation.z !== park)
    throw Error('Reduced motion');
  w.speed = 0;
  w.update(0, false, false);
  return { sealGapMm: +(nearest * 1000).toFixed(1), contact, cleared: Math.round(100 * (1 - after / before)) + '%' };
}

function postcard() {
  const { game: g, THREE: T, renderer, input } = window.waypoint;
  const m = g.model;
  const holder = m.body.getObjectByName('Visor postcard');
  const print = m.body.getObjectByName('Souvenir print');
  if (holder.visible || print.material.map) throw Error('Card shown before gift');
  const preview = (colour) => {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 200;
    const pen = canvas.getContext('2d');
    pen.fillStyle = colour;
    pen.fillRect(0, 0, 320, 200);
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  const red = preview('#ff260c'), blue = preview('#1124ff');
  let disposed = 0;
  for (const t of [red, blue]) t.addEventListener('dispose', () => disposed++);
  g.view = 'cab';
  g.camSnap = true;
  input.lookX = input.lookY = 0;
  const gl = renderer.getContext();
  const sample = (t) => {
    m.setPostcard(t);
    waypoint.draw();
    if (!holder.visible || print.material.map !== t) throw Error('Gift missing');
    const p = print.localToWorld(new T.Vector3()).project(g.camera);
    const pixel = new Uint8Array(4);
    gl.readPixels(Math.floor((p.x + 1) * .5 * gl.drawingBufferWidth),
      Math.floor((p.y + 1) * .5 * gl.drawingBufferHeight), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    return pixel;
  };
  const warm = sample(red), cool = sample(blue);
  if (cool[2] <= warm[2] + 40 || warm[0] <= cool[0] + 40) throw Error('Preview did not change');
  const mirror = waypoint.hud.mirror.getBoundingClientRect();
  const box = new T.Box3().setFromBufferAttribute(print.geometry.attributes.position);
  const size = box.getSize(new T.Vector3());
  if (Math.abs(size.x / size.y - 1.6) > 1e-4) throw Error('Cropped print');
  let gap = Infinity;
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) {
    const at = print.localToWorld(new T.Vector3(x, y, 0)).project(g.camera);
    if (at.y < .5 || at.y >= 1 || at.x >= 1) throw Error('Visor obstructs the road');
    gap = Math.min(gap, (at.x + 1) * .5 * innerWidth - mirror.right);
  }
  if (gap < 0) throw Error('Visor hidden by rear view ' + gap);
  m.setPostcard(null);
  if (disposed || holder.visible || print.material.map || print.material.emissiveMap) throw Error('Gift ownership');
  red.dispose();
  blue.dispose();
  return { sizeMm: [Math.round(size.x * 1000), Math.round(size.y * 1000)], gapPx: Math.floor(gap) };
}

function roadsideMirror() {
  const { game: g, THREE: T, renderer, input } = window.waypoint;
  const { model: m } = g;
  const wing = m.finish.wing;
  g.view = 'cab';
  g.camSnap = true;
  input.lookX = .68;
  waypoint.draw();
  const { camera, glass, target } = wing;
  if (!glass.visible || !target || glass.material.map !== target.texture || !m.root.visible ||
    renderer.getRenderTarget() !== null) throw Error('Wing mirror capture');
  // Project two points in the passing lane through the same camera as
  // the reflection. The distant point belongs in the upper glass and
  // the nearest strip of tarmac in the wider convex glass.
  const project = (x, y, z) => m.body.localToWorld(new T.Vector3(x, y, z))
    .project(camera).multiplyScalar(.5).addScalar(.5);
  const road = project(-2.9, .11, -1.11), lane = project(-4.1, .7, 9);
  if (road.y < .027 || road.y > .496 || road.x < .024 || road.x > .962 ||
      lane.y < .418 || lane.y > .968 || lane.x < .023 || lane.x > .539) throw Error('Wing sightline');
  const uv = glass.geometry.attributes.uv;
  const p = glass.geometry.attributes.position;
  let dot = 0;
  for (let i = 0; i < p.count; i++) dot += (p.getX(i) + 1.588) * (uv.getX(i) - .5);
  if (dot >= 0) throw Error('Wing mirror handedness');
  input.lookX = -1.3;
  waypoint.draw();
  if (glass.visible) throw Error('Mirror rendered off screen');
  input.lookX = .62;
  g.options.eco = true;
  waypoint.draw();
  if (glass.visible) throw Error('Low detail reflection');
  g.options.eco = false;
  input.lookX = 0;
  g.view = 'wheel';
  waypoint.draw();
  if (glass.visible) throw Error('Driver mirror active outside the cab');
  return { width: target.width, height: target.height };
}

async function coachwork() {
  const { pack } = await import('/src/bus/packing.ts');
  const { STOPS } = await import('/src/world/route.ts');
  const { bus, model: m } = window.waypoint.game;
  const mesh = (name) => m.root.getObjectByName(name);
  const count = { faces: 0, vertices: 0 };
  for (const name of ['Coach panels and fittings', 'Saloon and wheel housings', 'Pressed timber chair frames',
    'Steering radial', 'Twin radial', 'Marker lenses']) {
    const geometry = mesh(name).geometry;
    const source = geometry.toNonIndexed();
    const deduplicated = pack(source.clone());
    const roundTrip = deduplicated.toNonIndexed();
    count.faces += source.attributes.position.count / 3;
    count.vertices += geometry.attributes.position.count;
    for (const [key, { array }] of Object.entries(source.attributes)) {
      const restored = roundTrip.attributes[key]?.array;
      if (restored?.length !== array.length ||
          array.some((v, i) => !Number.isFinite(v) || restored[i] !== v)) throw Error(name + ' altered ' + key);
    }
  }
  const tail = () => mesh('Tail and brake lenses').material.color.r;
  const reverse = () => mesh('Reverse lenses').material.color.b;
  const drive = (v, brake, locked) => {
    Object.assign(bus, { v, brake, locked });
    m.sync(bus, 1 / 60, 1);
  };
  drive(2, 0, false);
  const steady = tail(), unlit = reverse();
  drive(1, .65, false);
  if (!(tail() > steady && reverse() === unlit)) throw Error('Brake lenses');
  drive(0, 0, true);
  if (!(tail() > steady && reverse() === unlit)) throw Error('Stopping at the kerb');
  drive(-1.7, 0, false);
  if (!(tail() === steady && reverse() > unlit)) throw Error('Backing lamps');
  const g = m.blindCanvas.getContext('2d');
  for (const text of [...STOPS.map(s => s.name), 'Out of service', 'Test run']) {
    m.setBlind(text);
    const { width, height } = g.canvas;
    const pixels = g.getImageData(250, 0, width - 250, height).data;
    let ink = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] < 192) continue;
      const x = (i / 4) % (width - 250), y = i / 4 / (width - 250);
      if (x < 10 || x > width - 261 || y < 9 || y > height - 9) throw Error('Clipped blind ' + text);
      ink++;
    }
    if (ink < 5000) throw Error('Unreadable blind ' + text);
  }
  return count;
}

// Inspect the production mesh, including the chair instances. A full-length
// floorboard can pass straight through a wheel with all its vertices clear,
// so also sample across the triangles spanning each axle station.
async function runningGear() {
  const { BUS } = await import('/src/bus/physics.ts');
  const { rollRadius } = await import('/src/bus/runningGear.ts');
  const { game, THREE: T } = window.waypoint;
  const { bus, model: m } = game;
  const deck = m.body.getObjectByName('Saloon and wheel housings');
  const shade = m.root.getObjectByName('Chassis shade');
  const sample = m.wheels.map(() => []);
  const matrix = new T.Matrix4();
  const at = new T.Vector3();
  const point = new T.Vector3();
  const triangle = new T.Triangle();
  for (const obj of [deck, m.body.children.find((mesh) => mesh.geometry === m.damage.skin),
    ...m.body.children.filter((mesh) => mesh.isInstancedMesh)]) {
    const { index, attributes: { position } } = obj.geometry;
    for (let instance = 0; instance < (obj.isInstancedMesh ? obj.count : 1); instance++) {
      matrix.identity();
      if (obj.isInstancedMesh) obj.getMatrixAt(instance, matrix);
      const read = (v, n) => v.fromBufferAttribute(position, index ? index.getX(n) : n).applyMatrix4(matrix);
      for (let n = 0; n < (index?.count ?? position.count); n += 3) {
        const a = read(triangle.a, n), b = read(triangle.b, n + 1), c = read(triangle.c, n + 2);
        if (Math.min(a.y, b.y, c.y) > 1.15) continue;
        for (let i = 0; i < m.wheels.length; i++) {
          const { x, z } = m.wheels[i].steer.position;
          const side = Math.sign(x);
          if (Math.max(side * a.x, side * b.x, side * c.x) < .53 ||
              Math.min(a.z, b.z, c.z) > z + .66 || Math.max(a.z, b.z, c.z) < z - .66) continue;
          const collect = (p) => {
            if (Math.abs(p.z - z) < .66 && side * p.x > .53 && p.y < 1.15) sample[i].push(p.clone());
          };
          for (const p of [a, b, c]) collect(p);
          for (const [p, q] of [[a, b], [b, c], [c, a]]) {
            if (p.distanceToSquared(q) < .003) continue;
            collect(point.lerpVectors(p, q, .5));
            if ((p.z - z) * (q.z - z) < 0) collect(point.lerpVectors(p, q, (z - p.z) / (q.z - p.z)));
          }
          collect(triangle.closestPointToPoint(at.set(x, rollRadius, z), point));
        }
      }
    }
  }

  const limits = [[.389, .126], [.438, .111], [.464, .09], [.479, .068], [.487, .055]];
  const cuts = limits.slice(1).map(([r, x], i) => {
    const dx = limits[i][1] - x, dr = r - limits[i][0], h = Math.hypot(dx, dr);
    return [dx / h, dr / h, (dx * r + dr * x) / h];
  });
  let nearest = 1, obstacle, cases = 0, maxTravelError = 0;
  const poses = [
    [0, 0, 0, 0],
    [0, -.07, -.13, 0], [0, .07, -.13, 0], [.15, 0, .13, 0],
    [-.15, -.07, .052, .052], [.15, .07, .015, .052],
    [.15, .07, -.08, -.103], [-.15, -.07, .04, -.103],
    [0, 0, -.13, .16], [0, 0, .13, -.16],
  ];
  for (const [lean, dive, heave, travel] of poses) for (const steering of [-.66, -.28, 0, .28, .66]) {
    Object.assign(bus, { steer: steering, v: 0, lean, dive, heave, side: 0, spin: 0 });
    bus.travel.set([travel, -travel, -travel, travel]);
    m.sync(bus, 1 / 60, 1);
    m.root.updateMatrixWorld(true);
    for (const [i, { steer }] of m.wheels.entries()) {
      const { x, y, z } = steer.position;
      const row = i < 2 ? 1 : 3, col = i % 2 ? 3 : 1;
      const p = shade.geometry.getAttribute('position'), uv = shade.geometry.getAttribute('uv');
      const id = row * 5 + col;
      maxTravelError = Math.max(maxTravelError, Math.abs(y - rollRadius - bus.travel[i]),
        Math.abs(p.getZ(id) - bus.travel[i]), Math.abs((uv.getX(id) - .5) * 4.5 - x),
        Math.abs((.5 - uv.getY(id)) * 13.7 - z));
      matrix.copy(steer.matrixWorld).invert().multiply(m.body.matrixWorld);
      for (const s of sample[i]) {
        at.copy(s).applyMatrix4(matrix);
        const axial = at.x * Math.sign(x);
        const width = i < 2 ? Math.abs(axial) : Math.min(Math.abs(axial), Math.abs(axial + .266) / .975);
        const radius = Math.hypot(at.y, at.z);
        let gap = Math.max(width - .126, radius - .487);
        if (gap >= nearest) continue;
        for (const [r, w, d] of cuts) gap = Math.max(gap, r * radius + w * width - d);
        if (gap < nearest) {
          nearest = gap;
          obstacle = { i, lean, dive, heave, travel, steering, body: s.toArray(), tyre: at.toArray() };
        }
      }
      cases++;
    }
  }
  if (nearest < .003) throw Error('Tread clearance ' + JSON.stringify({ nearest, obstacle }));
  const step = 1 / 60;
  Object.assign(bus, { steer: .41, v: 5.77, spin: .424, side: -.321 });
  const before = m.wheels.map((w) => w.spin.rotation.x);
  m.sync(bus, step, 1);
  for (const [i, { steer, spin }] of m.wheels.entries()) {
    const { x, z } = steer.position, yaw = steer.rotation.y;
    const distance = (before[i] - spin.rotation.x) * rollRadius;
    const expected = step * ((bus.v + bus.spin * x) * Math.cos(yaw) - (bus.side + bus.spin * z) * Math.sin(yaw));
    if (Math.abs(expected - distance) > 1e-8) throw Error('Skidding tyre travel');
  }
  const left = m.wheels[0].steer.rotation.y, right = m.wheels[1].steer.rotation.y;
  if (!(left > right && Math.abs(1 / Math.tan(right) - 1 / Math.tan(left) -
    BUS.track / (BUS.rear - BUS.front)) < 1e-6)) throw Error('Steering geometry');
  if (maxTravelError > .00001) throw Error('Unseated tyre or shadow ' + maxTravelError);
  return { cases, gapMm: +(nearest * 1000).toFixed(1), samples: sample.flat().length };
}

const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, hmr: false, watch: null },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ headless: true, args: [
    '--mute-audio', '--disable-speech-api',
    ...(process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader']),
  ] });
  const p = await browser.newPage({ viewport: { width: 1000, height: 625 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (e) => { if (e.type() === 'error') errors.push(e.text()); });
  await p.addInitScript(quietPage);
  await p.addInitScript(() => localStorage.setItem('waypoint-profile-v1', JSON.stringify({
    settings: { muted: true, radio: false, announce: false, voices: false },
  })));
  await p.goto(server.resolvedUrls.local[0] + '?manual', { timeout: 90000 });
  await p.waitForFunction(() => !!window.waypoint, undefined, { timeout: 90000 });
  await p.evaluate(() => {
    if (window.speechSynthesis) throw Error('Speech available');
    waypoint.manual(true);
    waypoint.game.start(1, true);
    waypoint.run(.5);
    waypoint.game.view = 'wheel';
    waypoint.draw();
  });
  console.log('Roadside mirror', await p.evaluate(roadsideMirror));
  console.log('Visor card', await p.evaluate(postcard));
  console.log('Pedals', await p.evaluate(pedals));
  console.log('Instruments', await p.evaluate(controls));
  console.log('Dash tray', await p.evaluate(cabinet));
  console.log('Wing grips', await p.evaluate(wingGrip));
  console.log('Windscreen', await p.evaluate(weather));
  console.log('Interior lining', await p.evaluate(panelling));
  console.log('Boarding', await p.evaluate(boarding));
  console.log('Driver greeting', await p.evaluate(ticketTurn));
  console.log('Footsteps', await p.evaluate(footsteps));
  console.log('Sloping kerbs', await p.evaluate(crossSlope));
  console.log('Stopping bays', await p.evaluate(markings));
  console.log('Handholds', await p.evaluate(handholds));
  console.log('Window seats and luggage', await p.evaluate(shelves));
  console.log('Passenger headroom', await p.evaluate(headroom));
  console.log('Axle seats', await p.evaluate(footwell));
  console.log('Passing room', await p.evaluate(passingRoom));
  console.log('Door hardware', await p.evaluate(doorGear));
  console.log('Exit interlock', await p.evaluate(interlock));
  console.log('Running gear', await p.evaluate(runningGear));
  console.log('Axle engagement', await p.evaluate(axles));
  console.log('Coachwork sample', await p.evaluate(coachwork));
  console.log('Surface damage', await p.evaluate(glazing));
  console.log('Crumple and repair', await p.evaluate(impacts));
  console.log('Reverse', await p.evaluate(backing));
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
