/** Check the two moving mounts of each air spring and the engagement
 * between steered drums and fixed spindles. The front plate follows a
 * tapered wheel housing. The rear arm runs narrower, past the twin tyre. */
export async function axles() {
  const { housing } = await import('/src/bus/saloon.ts');
  const { game: { bus, model: m }, THREE: T } = window.waypoint;
  const beams = m.root.getObjectByName('Axle beams'), springs = m.root.getObjectByName('Air springs');
  const arms = ['Front axle', 'Rear axle'].map(name => m.root.getObjectByName(name));
  const at = new T.Vector3(), q = new T.Vector3(), point = new T.Vector3();
  const inv = new T.Matrix4(), beam = inv.clone(), bag = inv.clone(), arm = inv.clone(), wheel = inv.clone();
  const ray = new T.Raycaster();
  const bore = (y, rear) => {
    if (rear || y < housing[0][0]) return .607;
    for (let i = 1; i < housing.length; i++) {
      const [top, , a] = housing[i], [low, , b] = housing[i - 1];
      if (y <= top) return Math.max(.602, .005 + b + (a - b) * (y - low) / (top - low));
    }
    return .733;
  };
  let samples = 0, count = 0, wall = 1, tyre = 1, overlap = 1, error = 0, height = 1;
  const check = (part, matrix, rear, side) => {
    const points = part.geometry.attributes.position;
    for (let n = 0; n < points.count; n++) {
      at.fromBufferAttribute(points, n).applyMatrix4(matrix);
      if (at.x * side < 0) continue;
      q.copy(at).applyMatrix4(inv);
      wall = Math.min(wall, Math.max(.337 - q.y, Math.abs(q.x) - bore(q.y, rear)));
      q.copy(at).applyMatrix4(wheel);
      const r = Math.hypot(q.y, q.z);
      const x = rear ? Math.abs(q.x * side + .266) / .975 : Math.abs(q.x);
      const gap = Math.max(.283 - r, r - .487, x - .126,
        x - .115 - (r - .322) * .164, x - .103 - (r - .283) * .308);
      tyre = Math.min(tyre, gap);
      samples++;
    }
  };
  const cases = [
    [0, 0, 0, 0], [0, .07, -.13, .16], [0, -.07, .13, -.16],
    [-.15, .07, .13, .129], [-.15, -.07, .13, -.129],
    [.15, 0, .13, 0], [.15, .04, .087, -.072], [.15, -.04, -.042, .072],
    [.12, .032, .13, .129], [-.15, -.015, .13, -.033], [0, 0, -.13, 0],
  ];
  for (const [lean, dive, heave, t] of cases) for (const steer of [-.66, 0, .66]) {
    Object.assign(bus, { lean, dive, heave, steer, v: 0, spin: 0, side: 0 });
    bus.travel.set([t, -t, -t, t]);
    m.sync(bus, 1 / 60, 1);
    m.root.updateMatrixWorld(true);
    inv.copy(m.body.matrix).invert();
    for (const [i, station] of m.wheels.entries()) {
      const side = i % 2 ? 1 : -1, rear = i >> 1;
      wheel.copy(station.steer.matrix).invert();
      arms[rear].getMatrixAt(i % 2, arm);
      beams.getMatrixAt(rear, beam);
      springs.getMatrixAt(i, bag);
      check(arms[rear], arm, rear, side);
      check(beams, beam, rear, side);
      const z = station.steer.position.z;
      error = Math.max(error,
        at.set(.61, -.349, 0).applyMatrix4(arm).distanceTo(q.set(side * .61, 0, 0).applyMatrix4(beam)),
        at.set(0, 0, 0).applyMatrix4(bag).distanceTo(q.set(side * .427, .036, 0).applyMatrix4(beam)),
        at.set(0, 1, 0).applyMatrix4(bag).distanceTo(q.set(side * .427, .336, z).applyMatrix4(m.body.matrix)));
      height = Math.min(height, bag.determinant());
      // Two opposing rays through the centre of each loaded hub. If
      // the axle stops short of the bearing their overlap is negative.
      const reach = (x, d, mesh) => {
        q.set(side * d, 0, 0).transformDirection(m.root.matrixWorld);
        point.set(side * x, station.steer.position.y + .012, z + .005).applyMatrix4(m.root.matrixWorld);
        ray.set(point, q);
        const hit = ray.intersectObject(mesh, false)[0];
        if (!hit) throw Error('Missing hub at station ' + i);
        return x + d * hit.distance;
      };
      overlap = Math.min(overlap, reach(1.31, -1, arms[rear]) - reach(.51, 1, station.spin));
      count++;
    }
  }
  if (wall < .003 || tyre < .003 || overlap < .009 || error > .00001 || height < .012)
    throw Error('Axle fit ' + JSON.stringify({ wall, tyre, overlap, error, height }));
  return { count, samples, wellMm: +(1000 * wall).toFixed(1), rubberMm: +(1000 * tyre).toFixed(1),
    engagedMm: +(1000 * overlap).toFixed(1), pinErrorMm: +(1000 * error).toFixed(4) };
}
