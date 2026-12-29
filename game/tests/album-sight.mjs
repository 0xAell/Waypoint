// Cast real fitted people, then project their animated feelers from the
// window seat onto the same rack as the subtitles. All units are metres.
import { Vector3, Matrix4, Euler } from 'three';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
try {
  const get = (s) => server.ssrLoadModule('/src/' + s + '.ts');
  const { Company } = await get('company/company');
  const { Guest } = await get('company/guest');
  const { tailor } = await get('company/wardrobe');
  const { SPECIALS } = await get('passengers/rules');
  const { deck, bench } = await get('bus/saloon');
  const { SeatPose } = await get('bus/seatPose');
  const { screenFor } = await get('album/saloon/screens');
  const issue = SPECIALS.find((s) => s.id === 'mothman'),
    dt = 1 / 60;
  let worst;
  for (const [row, place, side] of [
    [4, 3, -1],
    [2, 1, -1],
    [2, 1, 1],
    [4, 4, -1],
    [6, 4, -1],
    [6, 2, 1],
  ]) {
    const ticket = { from: 2, to: 5, guest: 'mothman', style: 781, paid: true };
    const seat = { x: side * 0.503, y: deck, z: bench[place], taken: true, vip: true, narrow: false };
    const view = { x: side * 0.944, z: bench[row] };
    const screen = screenFor(view);
    const plane = new Matrix4()
      .makeRotationFromEuler(new Euler(0.51, 0.154 * side, 0, 'YXZ'))
      .setPosition(screen.x, screen.y, screen.z)
      .invert();
    const near = view.z - screen.z < 0.55;
    const eye = new Vector3(near ? screen.x * 1.048 : view.x, 1.747, view.z - (near ? 0.027 : 0.108));
    const origin = eye.clone().applyMatrix4(plane);
    const co = new Company([ticket], [seat]);
    const { fig: base, performance } = tailor(co.person(ticket));
    const f = issue.figure();
    for (const body of [base, f]) {
      body.root.position.set(seat.x, seat.y, seat.z);
      body.sit = body.sitTarget = 1;
      body.seatSide = side;
      body.seatPose = new SeatPose();
      body.onboard = body.focus = true;
    }
    const guest = new Guest(issue.name, f, base, seat, performance);
    co.seat({ ticket, rider: { fig: base, seat, state: 'seated' }, performance, guest });
    Object.assign(co.context, {
      position: 'aisle',
      quiet: true,
      viewing: true,
      x: eye.x,
      y: eye.y,
      z: eye.z,
      yaw: 0,
    });
    const points = [];
    for (const mesh of f.meshes) {
      const { position: v, skinIndex: s } = mesh.geometry.attributes;
      const set = new Set([f.extras.feelerL, f.extras.feelerR].map((b) => mesh.skeleton.bones.indexOf(b)));
      for (let i = 0; i < v.count; i++) if (set.has(s.getX(i))) points.push([mesh, i]);
    }
    assert.ok(points.length > 50, 'no measured skinned vertices');
    const point = new Vector3();
    let blocked = 0,
      widest = 0,
      peak = 0,
      frames = 0;
    for (let j = 0; j < 550; j++) {
      const t = (j + 1) * dt;
      base.swayZ = -0.069 * Math.sin(t * 2.61);
      base.swayX = 0.043 * Math.cos(t * 2.15);
      co.step({ gLong: 0, gLat: 0 }, dt, t, false);
      base.seatPose.follow(base, seat, dt, 0);
      base.update(dt, t);
      guest.pose(dt, t);
      f.root.updateMatrixWorld(true);
      if (j % 5 !== 0 || t < 1.2) continue;
      let hits = 0;
      for (let k = j % 6; k < points.length; k += 6) {
        const [mesh, i] = points[k];
        mesh
          .applyBoneTransform(i, point.fromBufferAttribute(mesh.geometry.attributes.position, i))
          .applyMatrix4(mesh.matrixWorld)
          .applyMatrix4(plane);
        if (point.z < 0 || point.z >= origin.z) continue;
        point.lerpVectors(origin, point, origin.z / (origin.z - point.z));
        if (Math.abs(point.x) <= 0.261 && Math.abs(point.y) <= 0.068) {
          hits++;
          widest = Math.max(widest, 0.261 - Math.abs(point.x));
        }
      }
      frames++;
      if (hits > 0) blocked++;
      peak = Math.max(peak, hits);
    }
    const stats = { row: row + 1, place: place + 1, side, blocked, frames, peak, depth: Math.round(widest * 1000) };
    console.log(JSON.stringify(stats));
    if (!worst || stats.blocked > worst.blocked) worst = stats;
    base.dispose();
    f.dispose();
    co.clear();
  }
  assert.equal(worst.blocked, 0, 'Mothman obscured the caption area ' + JSON.stringify(worst));
} finally {
  await server.close();
}
