import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { quietPage } from './quiet.mjs';

// Isolated checks for the flight model, optical effects and touch layout.
// story.mjs independently earns access by completing Dave's errand.
const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, hmr: false, watch: null },
});
let browser;
try {
  await server.listen();
  const { Flight } = await server.ssrLoadModule('/src/air/courier.ts');
  for (const hz of [20, 30, 60, 120]) {
    for (const sign of [-1, 1]) {
      const f = new Flight();
      f.s = 23;
      f.t = 3;
      f.speed = 20.6;
      for (let i = 0; i < hz * 0.6; i++) f.step(1 / hz, { right: sign, up: -sign, boost: false });
      assert(f.vx * sign > 13 && -f.vy * sign > 10, 'No authority under full helm');
      const { x, y } = f;
      for (let i = 0; i < hz; i++) f.step(1 / hz, { right: 0, up: 0, boost: false });
      assert(Math.abs(f.x - x) < 2.44 && Math.abs(f.y - y) < 1.96, 'Neutral stick drift');
      assert(Math.hypot(f.vx, f.vy) < 0.29, 'Still turning after letting go');
    }
  }

  browser = await chromium.launch({
    headless: true,
    args: [
      '--mute-audio',
      ...(process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader']),
    ],
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.addInitScript(quietPage);
  await page.addInitScript(() => {
    localStorage.setItem('waypoint-profile-v1', JSON.stringify({
      settings: { muted: true, radio: false, announce: false, touch: true },
    }));
  });
  await page.goto(server.resolvedUrls.local[0] + '?manual&depot', { timeout: 90000 });
  await page.waitForFunction(() => !!window.waypoint, null, { timeout: 90000 });
  await page.locator('#hud .story-start').focus();
  await page.keyboard.press('Enter');
  await page.evaluate(() => {
    if (!waypoint.audio.muted || window.speechSynthesis) throw Error('Expected silent page');
    const j = waypoint.journey;
    j.pass.served.add(5);
    // Exercise leaving the post office while Marigold is being fitted,
    // then take a different route from the one on the top ticket.
    const idle = window.requestIdleCallback;
    const pending = [];
    try {
      window.requestIdleCallback = (step) => pending.push(step);
      j.act('air');
      if (pending.length !== 1) throw Error('No flight preparation');
      pending.shift()();
      j.act('walk');
      pending.shift()();
      if (pending.length) throw Error('Preparation kept running in town');
      j.act('air');
      let batches = 0;
      while (pending.length && ++batches < 100) pending.shift()();
      if (!batches || pending.length || j.air) throw Error('Premature flight or unfinished assembly');
    } finally {
      window.requestIdleCallback = idle;
    }
    j.act('flight:2');
    if (j.air.visits.join() !== '0,0,1' || !j.air.landscape.banks[0] || j.air.landscape.banks[0].root.visible)
      throw Error('Preparing the first ticket advanced a route or left the wrong valley visible');
    j.act('view');
    waypoint.run(5.82);
    waypoint.draw();
    const pips = [...document.querySelectorAll('.air-pips i')];
    const widths = pips.map((el) => el.getBoundingClientRect().width);
    if (Math.max(...widths) - Math.min(...widths) > 0.25) throw Error('Uneven score strip');
    if (document.querySelector('.air-hit').hidden || !document.querySelector('.air-instruct').hidden)
      throw Error('First stamp obscured by steering prompt');
    const { camera, tack } = j.air;
    for (const name of ['Airspeed', 'Artificial horizon']) {
      const gauge = tack.frame.getObjectByName(name);
      const p = gauge.getWorldPosition(new waypoint.THREE.Vector3()).project(camera);
      if (Math.abs(p.x) > 0.78 || Math.abs(p.y) > 0.76) throw Error(name + ' outside phone view');
    }
  });
  await page.mouse.move(180, 409);
  await page.mouse.down();
  await page.mouse.move(218, 475);
  await page.evaluate(() => {
    const j = waypoint.journey;
    j.act('rush');
    waypoint.run(0.58);
    const { x, y } = j.dashboard.aim;
    if (x < 4 || y > -2 || j.air.flight.boost < 0.8) throw Error('No steering on boost');
    j.act('pilot');
    if (!j.air.flight.assist || j.dashboard.aim) throw Error('Glide did not release the controls');
  });
  await page.mouse.up();
  await page.setViewportSize({ width: 1152, height: 720 });

  const report = await page.evaluate(async () => {
    const { journey: j, THREE: T, renderer } = waypoint;
    const { STEP } = await import('/src/air/courier.ts');
    const air = j.air, f = air.flight;
    const { inspectDock, inspectEncounters, inspectFalls, inspectGround, inspectPier, inspectRailway,
      inspectReception, inspectSight, inspectSteps, inspectSummits, inspectSunlight } = await import('/tests/airspace.mjs');
    const encounters = inspectEncounters(air);
    const { mesh } = air.hero.body;
    const pos = mesh.geometry.getAttribute('position');
    // The harbour packs both distance settings into one index buffer.
    // Compare the active flight mesh to the range shown in a close portrait.
    const drawn = (g) => Math.min(g.drawRange.count, g.index.count - g.drawRange.start);
    const town = j.world;
    town.detail.frame(town.camera, innerHeight, true);
    const close = town.whales.map(({body}) => drawn(body.mesh.geometry));
    town.detail.frame(town.camera, innerHeight, false);
    const points = [air.hero, ...air.pod].flatMap(({ body, id }) => {
      const model = body.mesh;
      const count = drawn(model.geometry);
      if (!(count > 0) || (id === 0 ? count !== close[id] : count > close[id] * 0.4))
        throw Error(`Wrong whale model for shot ${id} — ${count/3} triangles vs ${close[id]/3} close`);
      if (id === 0 && model.geometry.attributes.position.count !== town.whales[0].body.mesh.geometry.attributes.position.count)
        throw Error('Marigold lost portrait detail in flight');
      const joints = model.geometry.getAttribute('skinIndex');
      const vertices = model.geometry.getAttribute('position');
      return body.fins.map((fin, side) => {
        const bone = model.skeleton.bones.indexOf(fin);
        const ids = [];
        const end = [1.84, 1.68, 1.35][id];
        for (let i = 0; i < vertices.count; i++)
          if (joints.getX(i) === bone && (side ? 1 : -1) * vertices.getZ(i) > end) ids.push(i);
        return { model, ids };
      });
    });
    const streak = air.scene.getObjectByName('Pectoral vortices');
    const attr = streak.geometry.getAttribute('position');
    const tip = new T.Vector3(), origin = tip.clone();
    const r = { marks: 0, samples: 0, joint: 0, gate: 10, rendered: 0, calls: 0, triangles: 0,
      farDetail: 0, ground: -100, surveyed: 0, banks: [], docks: [], piers: [], deliveries: [], streams: [],
      closestBird: 100, lifts: 0, rain: 0, bright: 0, summits: [] };
    const frame = new T.Matrix4();
    for (let i = 0; i < 3; i++) {
      j.act('flight:' + i);
      const first = air.landscape.banks[i], sheet = air.vapour.sheet;
      const weather = sheet.instanceMatrix.array.slice(0, 256);
      const sea = air.dome.water.material.uniforms, sky = air.dome.sphere.material.uniforms;
      const cloud = sheet.material.uniforms;
      const initial = cloud.squall.value;
      j.act('flight:' + i);
      if (first !== air.landscape.banks[i] || !first.root.visible) throw Error('Valley rebuilt on replay');
      if (weather.every((v, k) => v === sheet.instanceMatrix.array[k])) throw Error('Weather repeated on replay');
      if (sheet.count * 16 > sheet.instanceMatrix.array.length) throw Error('Cloud bank overflow');
      if (i === 1 && (initial === cloud.squall.value || cloud.squall.value !== sea.squall.value ||
        air.weather.wall.rain.position.z !== -sea.squall.value)) throw Error('Rain disagrees with sea state');
      if (i === 0) r.shortLine = inspectRailway(air.landscape.rail);
      air.update(0, false);
      if (i === 1) r.sunlight = inspectSunlight(air);
      if (i === 1) r.stairs = inspectSteps(air.landscape);
      r.piers.push(inspectPier(air));
      const detail = (gate) => gate.children.reduce((n, m) => n + (m.isMesh ?
        (m.geometry.index ?? m.geometry.getAttribute('position')).count / 3 : 0), 0);
      r.farDetail = Math.max(r.farDetail, detail(air.markers.poles[3][0]) / detail(air.markers.poles[0][0]));
      first.root.updateMatrixWorld(true);
      r.banks.push(inspectGround(first, i));
      r.summits.push(inspectSummits(air.landscape, i));
      r.streams.push(inspectFalls(air.landscape, i));
      first.root.traverse((m) => {
        if (!m.isMesh) return;
        const p = m.geometry.getAttribute('position');
        for (let k = 0; k < p.count; k++) {
          tip.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld);
          if (!Number.isFinite(tip.x + tip.y + tip.z)) throw Error('Invalid terrain vertex');
          if (Math.abs(tip.x) <= 40 && tip.z < -25 && tip.z > -1120) {
            r.ground = Math.max(tip.y, r.ground);
            r.surveyed++;
          }
        }
      });
      j.act('pilot');
      const hz = [30, 60, 20][i];
      const input = { right: 0, up: 0, boost: false };
      let next = 1;
      for (let k = 0; k < hz * 70 && !f.home; k++) {
        input.boost = k % (hz * 8) < hz * 4;
        if (f.step(1 / hz, input)) r.marks++;
        const reduced = f.s > 476 && f.s < 532;
        air.update(f.t, reduced);
        if (k % 11 === 0 && [sea, sky, cloud].some((u) => !u.air.value.equals(air.scene.fog.color)))
          throw Error('Atmosphere colour changed at the horizon');
        if (reduced && streak.visible) throw Error('Trail visible with reduced motion');
        if (reduced && air.weather.stream.mesh.visible) throw Error('Particle weather with reduced motion');
        if (i === 1 && air.weather.stream.mesh.visible)
          r.rain = Math.max(r.rain, air.weather.stream.u.front.value);
        if (air.dome.shafts.visible) {
          if (i !== 1 || f.s < sea.squall.value) throw Error('Sunbreak before the shower');
          r.bright = Math.max(r.bright, sea.shine.value);
        }
        if (k % 4 === 0) {
          const flock = air.birds.species[i].body;
          if (flock.count > flock.instanceMatrix.count) throw Error('Migration capacity exceeded');
          for (let j = 0; j < flock.count; j++) {
            flock.getMatrixAt(j, frame);
            tip.setFromMatrixPosition(frame);
            if (Math.abs(tip.z + f.s) < 8) {
              const gap = Math.hypot(tip.x - f.x, tip.y - f.y);
              r.closestBird = Math.min(gap, r.closestBird);
              if (gap < 12 && Math.abs(tip.y) < 13) r.lifts++;
            }
            if (Math.abs(tip.z - Math.round(tip.z / STEP) * STEP) < 1.6 &&
              Math.abs(tip.y) < 19 && -tip.z < STEP * 13 + 1.6) throw Error('Bird in a flag plane');
          }
        }
        if (k % 11 === 0) encounters.sample();
        if (k % 11 === 0 && streak.visible) {
          air.pilot.updateMatrixWorld(true);
          for (const escort of air.pod) escort.root.updateMatrixWorld(true);
          points.forEach(({ model, ids }, side) => {
            origin.fromBufferAttribute(attr, side * attr.count / 6);
            let nearest = Infinity;
            for (const v of ids) {
              model.getVertexPosition(v, tip).applyMatrix4(model.matrixWorld);
              nearest = Math.min(nearest, tip.distanceTo(origin));
            }
            r.joint = Math.max(r.joint, nearest);
          });
          r.samples++;
        }
        const pole = Math.round(f.s / STEP) - 1;
        if (pole >= 0 && pole < 13 && Math.abs(f.s - (pole + 1) * STEP) < 8) {
          air.pilot.updateMatrixWorld(true);
          for (let v = 0; v < pos.count; v += 29) {
            mesh.getVertexPosition(v, tip).applyMatrix4(mesh.matrixWorld);
            for (const { position: m } of air.markers.poles[pole]) {
              if (Math.abs(tip.z - m.z) < 0.7) r.gate = Math.min(r.gate, Math.abs(tip.x - m.x));
            }
          }
        }
        if (f.s > next) {
          waypoint.draw();
          const { calls, triangles } = renderer.info.render;
          r.rendered++;
          r.calls = Math.max(r.calls, calls);
          r.triangles = Math.max(r.triangles, triangles);
          next += 135;
          air.switchView();
        }
      }
      if (!f.home || f.score !== 13 || f.combo !== 13) throw Error('Missed a mixed-speed delivery');
      if (air.dispatch.signals.some((m) => m.rotation.z < 1)) throw Error('Launch signal did not open');
      r.docks.push(inspectDock(air.stations[i], i));
      air.update(f.t, false);
      if (streak.visible) throw Error('Wake remained at the wharf');
      r.deliveries.push(inspectReception(air, i));
    }
    return { ...r, ...encounters.done(), sight: inspectSight(air) };
  });
  assert.equal(report.marks, 39);
  assert(report.samples > 300 && report.joint < 0.014 && report.gate > 1.6, JSON.stringify(report));
  assert(report.rendered >= 24);
  assert(report.farDetail < 0.3, 'Distant flags use full geometry ' + report.farDetail);
  assert(report.ground < -21 && report.surveyed > 10000, JSON.stringify(report));
  assert(report.rain > 0.97 && report.bright > 0.101 && report.lifts > 30 && report.closestBird > 6.6, JSON.stringify(report));
  assert.deepEqual(errors, []);
  console.log('Air mail · mixed speeds, touch, flags and swimming contact', report);
} finally {
  await browser?.close();
  await server.close();
}
