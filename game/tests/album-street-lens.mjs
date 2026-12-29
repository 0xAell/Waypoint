// Sweep the real roads and crossing meshes without a browser or a running record.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { Box3, Object3D, PerspectiveCamera, Quaternion, Ray, Triangle, Vector3 } from 'three';

// Use the real sign assemblies. Only painting the paper maps and the
// light sprites requires a canvas.
const ink = new Proxy({}, { get: () => () => ink });
globalThis.document = { createElement: () => ({ getContext: () => ink }) };
const app = await createServer({
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
});
try {
  const load = (path) => app.ssrLoadModule('/src/' + path + '.ts');
  const { PictureShow } = await load('album/saloon/picture');
  const { services, alignment, elevation, latitude, width, half, dock, FIFTH, MADISON } = await load('manhattan/line');
  const { lights, allSignals, steer, preview } = await load('manhattan/schedule');
  const { Junctions } = await load('manhattan/signals');
  const { BUS, BusPhysics } = await load('bus/physics');
  const { Driveline } = await load('manhattan/driveline');
  const { Colliders } = await load('world/colliders');
  const camera = new PerspectiveCamera(60, 16 / 9, 0.02, 500);
  const eye = camera.position;
  const coach = new Object3D();
  const point = new Vector3();
  const hit = new Vector3();
  const box = new Box3();
  const problems = {};
  const peak = { speed: 0, rise: 0, turn: 0, swing: 0, zoom: 0, zoomAcceleration: 0 };
  const corners = [];
  for (const x of [-BUS.width / 2, BUS.width / 2])
    for (const y of [0, 3.3])
      for (const z of [-BUS.length / 2, BUS.length / 2]) corners.push(new Vector3(x, y, z));
  const shots = ['bridge', 'front', 'street'].flatMap((kind) =>
    [-1, 1].map((side) => ({ start: 0, end: 8, kind, side })),
  );
  // A tall frame sees the diagonal braces above the signal heads sooner.
  // A wide frame brings the nearest signal into the final roof view.
  const framesToCheck = [[0, 16 / 9], [4, 16 / 9], [8, 16 / 9], [8, 9 / 16], [8, 2.4], [8, 32 / 9]];
  let samples = 0, triangles = 0, casts = 0, frames = 0;
  for (const [index, line] of services.entries()) {
    const route = alignment(line);
    const grid = allSignals(lights(line, route));
    const signals = new Junctions(grid, line, route);
    const duty = {
      line,
      route,
      grid,
      bus: {},
      model: { root: coach, setDriverView() {} },
      foot: { sitting: true, walk: { active: false } },
    };
    const film = new PictureShow(duty);
    const cells = new Map();
    function bins(box, visit) {
      for (let z = Math.floor(box.min.z / 4); z <= Math.floor(box.max.z / 4); z++)
        for (let x = Math.floor(box.min.x / 4); x <= Math.floor(box.max.x / 4); x++) visit(z * 256 + x);
    }
    signals.root.updateMatrixWorld();
    signals.root.traverse((mesh) => {
      // Moving bulbs and sprites sit on the face of a solid hood.
      if (!mesh.isMesh || mesh.isInstancedMesh) return;
      const g = mesh.geometry;
      const vertex = (i) =>
        new Vector3().fromBufferAttribute(g.attributes.position, g.index?.getX(i) ?? i).applyMatrix4(mesh.matrixWorld);
      for (let i = 0; i < (g.index?.count ?? g.attributes.position.count); i += 3) {
        const triangle = new Triangle(vertex(i), vertex(i + 1), vertex(i + 2));
        const bounds = new Box3().setFromPoints([triangle.a, triangle.b, triangle.c]);
        if (bounds.max.y < elevation(bounds.max.z) + 1.6) continue;
        const entry = { triangle, bounds, checked: -1 };
        bins(bounds, (k) => {
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push(entry);
        });
        triangles++;
      }
    });
    const roadMargin = (x, z) =>
      Math.max(
        half(FIFTH) - Math.abs(x - FIFTH), half(MADISON) - Math.abs(x - MADISON),
        width(line.north) - Math.abs(z - latitude(line.north)),
        width(line.south) - Math.abs(z - latitude(line.south)),
      );
    for (const shot of shots) {
      const { kind, side } = shot;
      const face = [];
      for (const x of [-1, 0, 1]) {
        if (kind === 'street') face.push(new Vector3(x, 3.08, 0));
        else for (const y of [2.16, 3.08]) face.push(new Vector3(x, y, kind === 'front' ? -5.61 : 5.61));
      }
      const targets = face.map(() => new Vector3());
      // Check both the vehicle and the view past the roof. A light can
      // wipe the middle of the picture even if the coach stays visible.
      const aperture = [];
      for (const x of [-0.16, 0, 0.16]) for (const y of [-0.16, 0, 0.16]) {
        aperture.push({ x, y, reach: x || y ? 5 : 8 });
        targets.push(new Vector3());
      }
      const rays = targets.map(() => new Ray(eye));
      let dist = 0;
      function problem(key) {
        const issue = (problems[kind + ' ' + key] ??= { count: 0, sample: [line.code, side, dist, eye.toArray()] });
        issue.count++;
      }
      for (const [time, aspect] of framesToCheck) {
        camera.aspect = aspect;
        for (dist = 0; dist < route.length; dist += 0.5) {
          const offset = route.at(dist).hw - (time === 4 ? 2.25 : 1.55);
          const at = route.offset(dist, offset);
          duty.s = route.project(at.x, at.z).s;
          duty.lat = offset;
          Object.assign(duty.bus, at);
          coach.position.set(at.x, at.y + 0.02, at.z);
          const pitch = Math.atan2(elevation(at.z + 3 * at.p.tz) - elevation(at.z - 3 * at.p.tz), 6);
          coach.rotation.set(pitch, at.yaw, 0, 'YXZ');
          coach.updateMatrixWorld();
          film.update({ number: 64, time }, shot);
          assert(film.pose(camera));
          assert.equal(film.shotName, kind);
          samples++;
          const h = eye.y - elevation(eye.z);
          // The tallest crossing shuttle has a 3.04 m cooling stack.
          // Allow for the street crown, grade, and the lens clearance.
          if (h < 3.65) problem('traffic');
          if (roadMargin(eye.x, eye.z) < 1.1) problem('pavement');
          if (Math.abs(eye.x - FIFTH) > half(FIFTH) && Math.abs(eye.x - MADISON) > half(MADISON) && h > 4.6)
            problem('viaduct');
          if (h > 5.4 && roadMargin(eye.x, eye.z) < 3.0) problem('lamp arm');
          for (const [i, local] of face.entries()) {
            const target = targets[i].copy(local).applyMatrix4(coach.matrixWorld);
            // The longest arc arm in kerbs.ts reaches 1.98 m inside the
            // kerb. Check the entire avenue at lamp height, even between poles.
            if (h > 6.02) {
              const t = (h - 6.02) / (h - (target.y - elevation(target.z)));
              point.lerpVectors(eye, target, t);
              if (roadMargin(point.x, point.z) < 2.15) problem('lamp over coach');
            }
            // The ordinary avenue lights are higher and reach a little farther.
            if (h > 8.13) {
              const t = (h - 8.13) / (h - (target.y - elevation(target.z)));
              point.lerpVectors(eye, target, t);
              if (roadMargin(point.x, point.z) < 2.6) problem('avenue light');
            }
          }
          for (const [i, { x, y, reach }] of aperture.entries())
            targets[face.length + i].set(x, y, 0.5).unproject(camera).sub(eye).normalize().multiplyScalar(reach).add(eye);
          box.setFromPoints(targets).expandByPoint(eye).expandByScalar(0.5);
          for (let i = 0; i < targets.length; i++) rays[i].direction.subVectors(targets[i], eye).normalize();
          let clipped = false, blocked = false;
          bins(box, (k) => {
            const entries = cells.get(k);
            if (!entries) return;
            for (const entry of entries) {
              // A mast arm can straddle more than one spatial cell.
              if (entry.checked === samples) continue;
              entry.checked = samples;
              const { triangle, bounds } = entry;
              if (!box.intersectsBox(bounds)) continue;
              if (bounds.distanceToPoint(eye) < 0.48 && triangle.closestPointToPoint(eye, hit).distanceTo(eye) < 0.48)
                clipped = true;
              if (blocked) continue;
              for (let i = 0; i < rays.length; i++) {
                const ray = rays[i];
                if (!ray.intersectsBox(bounds)) continue;
                casts++;
                if (
                  ray.intersectTriangle(triangle.a, triangle.b, triangle.c, false, hit) &&
                  hit.distanceToSquared(eye) < targets[i].distanceToSquared(eye)
                ) {
                  blocked = true;
                  break;
                }
              }
            }
          });
          if (clipped) problem('in metalwork');
          if (blocked) problem('blind');
        }
      }
    }
    signals.dispose();

    // Drive all the bends at service speeds, including the seam of the
    // loop. Monitor angular acceleration as well as speed. A one-tick
    // lurch of the horizon can be smaller than one degree.
    const bus = new BusPhysics(route, { ground: (_x, z) => elevation(z) }, new Colliders());
    bus.transit = new Driveline();
    duty.bus = bus;
    duty.s = route.stops[0];
    bus.place(duty.s, dock(route, duty.s));
    // Include the two duration limits from the editor in cuts.ts.
    const span = [8, 10.76, 4.12][index % 3];
    const takes = shots.flatMap((shot) =>
      [16 / 9, 9 / 16, 9 / 19.5].map((aspect) => ({
        shot: { ...shot, end: span },
        aspect,
        lens: new PictureShow(duty),
        last: new Vector3(),
        q: new Quaternion(),
        delta: new Quaternion(),
        fov: 0,
        zoom: 0,
      })),
    );
    const delta = new Quaternion();
    const fps = 60, degrees = 180 / Math.PI;
    let covered = 0;
    for (let frame = 0; frame < 90000 && covered < route.length; frame++) {
      const margin = preview(route, duty.s) - bus.v;
      bus.update(1 / fps, {
        throttle: Math.max(0, Math.min(0.59, margin)),
        brake: Math.max(0, Math.min(0.45, -0.31 * margin)),
        steer: steer(bus, route, duty.s, Infinity),
      });
      const at = route.project(bus.x, bus.z);
      covered += route.delta(duty.s, at.s);
      duty.s = at.s;
      duty.lat = at.lat;
      coach.position.set(bus.x, bus.y, bus.z);
      coach.rotation.set(bus.pitch, bus.yaw, bus.roll, 'YXZ');
      coach.updateMatrixWorld();
      const tick = frame % Math.ceil(span * fps);
      const cue = { number: 64, time: tick / fps };
      for (const take of takes) {
        const { lens, shot, aspect, last, q } = take;
        camera.aspect = aspect;
        lens.update(cue, shot);
        assert(lens.pose(camera));
        assert.equal(lens.shotName, shot.kind);
        // The player can scrub, then return to the same frame before the
        // physics clock advances. No previous angle should carry over.
        if (frame === 240) {
          const prior = camera.matrixWorld.clone();
          const projection = camera.projectionMatrix.clone();
          lens.update({ number: 64, time: 0 }, { ...shot, side: -shot.side });
          assert(lens.pose(camera));
          lens.update(cue, shot);
          assert(lens.pose(camera));
          assert(camera.matrixWorld.equals(prior) && camera.projectionMatrix.equals(projection), 'Seek drift');
        }
        frames++;
        if (shot.kind === 'street') {
          point.set(0, 3.17, -4.5).applyMatrix4(coach.matrixWorld).project(camera);
          assert(Math.abs(point.x) < 0.88 && point.y < 0 && point.y > -0.5, 'Roofline left the lower frame');
        } else {
          for (const local of corners) {
            point.copy(local).applyMatrix4(coach.matrixWorld).project(camera);
            assert(Math.abs(point.x) < 0.91 && Math.abs(point.y) < 0.8 && Math.abs(point.z) < 1, 'Clipped coach');
          }
        }
        if (tick) {
          peak.speed = Math.max(peak.speed, eye.distanceTo(last) * fps);
          peak.rise = Math.max(peak.rise, Math.abs(eye.y - last.y) * fps);
          peak.turn = Math.max(peak.turn, camera.quaternion.angleTo(q) * degrees * fps);
          const zoom = (camera.fov - take.fov) * fps;
          peak.zoom = Math.max(peak.zoom, Math.abs(zoom));
          delta.copy(q).invert().premultiply(camera.quaternion);
          if (tick > 1) {
            peak.swing = Math.max(peak.swing, delta.angleTo(take.delta) * degrees * fps ** 2);
            peak.zoomAcceleration = Math.max(peak.zoomAcceleration, Math.abs(zoom - take.zoom) * fps);
          }
          take.zoom = zoom;
          take.delta.copy(delta);
        }
        last.copy(eye);
        q.copy(camera.quaternion);
        take.fov = camera.fov;
      }
    }
    assert(covered >= route.length, 'Incomplete transit of ' + line.code);
  }
  console.log(JSON.stringify({ samples, triangles, casts, frames, peak, problems }));
  assert(samples && triangles && casts && frames, 'Missing road geometry or camera coverage');
  assert(peak.speed < 12 && peak.rise < 3.5, 'Excessive tracking speed');
  assert(peak.turn < 22 && peak.swing < 30, 'Abrupt camera rotation');
  assert(peak.zoom < 4 && peak.zoomAcceleration < 6, 'Abrupt zoom');
  assert.deepEqual(problems, {});
} finally {
  await app.close();
}
