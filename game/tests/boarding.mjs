// Run inside a fresh guided boarding. Measure the swept envelope of a passenger
// in metres against the model itself, including the moving doors. A clear ray
// down the middle of the lens can still take a shoulder through a handrail.
export function measureBoarding() {
  const { journey, run } = window.waypoint;
  const { bus, camera } = journey.world;
  const V = camera.position.constructor;
  const a = new V(),
    b = new V(),
    c = new V();
  const lists = new Map();
  let gap = 5,
    at = 0,
    fixture = '',
    maxTurn = 0,
    distance = 0;
  let lastHeading = new V(),
    last = camera.position.clone();
  const heading = new V();
  const q = camera.position;
  // Closest point to the footprint of a triangle. Projecting all the
  // surfaces makes the test slightly more conservative at rounded corners.
  const side = (u, v) => (v.x - u.x) * (q.z - u.z) - (v.z - u.z) * (q.x - u.x);
  const edge = (u, v) => {
    const x = v.x - u.x,
      z = v.z - u.z;
    const t = Math.max(0, Math.min(1, ((q.x - u.x) * x + (q.z - u.z) * z) / (x * x + z * z || 1)));
    return Math.hypot(u.x + t * x - q.x, u.z + t * z - q.z);
  };
  for (let frame = 0; frame < 302; frame++) {
    run(1 / 30);
    if (journey.world.shot > 1.5) break;
    camera.getWorldDirection(heading);
    if (frame > 0) {
      distance += q.distanceTo(last);
      maxTurn = Math.max(maxTurn, (lastHeading.angleTo(heading) * 30 * 180) / Math.PI);
    }
    last.copy(q);
    lastHeading.copy(heading);
    bus.root.updateMatrixWorld(true);
    bus.root.traverseVisible((m) => {
      if (!m.isMesh || !m.material.depthWrite) return;
      // Ignore paper that intentionally leaves its slot in the passenger's hand.
      for (let node = m; node; node = node.parent) if (node.name === 'night-ticket') return;
      let cache = lists.get(m);
      if (!cache || !cache.world.equals(m.matrixWorld)) {
        const {
          index,
          attributes: { position },
        } = m.geometry;
        const tris = [];
        const world = m.matrixWorld.clone();
        const read = (vector, i) => vector.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(world);
        for (let k = 0; k < (m.isInstancedMesh ? m.count : 1); k++) {
          if (m.isInstancedMesh) {
            m.getMatrixAt(k, world);
            world.premultiply(m.matrixWorld);
          }
          for (let i = 0, n = index ? index.count : position.count; i < n; i += 3) {
            read(a, i);
            read(b, i + 1);
            read(c, i + 2);
            if (
              Math.max(a.z, b.z, c.z) < 19 ||
              Math.max(a.x, b.x, c.x) < -2.8 ||
              Math.min(a.x, b.x, c.x) > 3.55 ||
              Math.min(a.z, b.z, c.z) > 27.51 ||
              Math.max(a.y, b.y, c.y) < -0.08 ||
              Math.min(a.y, b.y, c.y) > 1.91
            )
              continue;
            tris.push([
              Math.min(a.x, b.x, c.x),
              Math.max(a.x, b.x, c.x),
              Math.min(a.z, b.z, c.z),
              Math.max(a.z, b.z, c.z),
              Math.min(a.y, b.y, c.y),
              Math.max(a.y, b.y, c.y),
              a.clone(),
              b.clone(),
              c.clone(),
            ]);
          }
        }
        cache = { world: m.matrixWorld.clone(), tris };
        lists.set(m, cache);
      }
      for (const [left, right, start, end, bottom, top, A, B, C] of cache.tris) {
        const radius = Math.min(0.69, gap);
        if (
          q.x < left - radius ||
          q.x > right + radius ||
          q.z < start - radius ||
          q.z > end + radius ||
          top < q.y - 1.165 ||
          bottom > q.y + 0.274
        )
          continue;
        const ab = side(A, B),
          bc = side(B, C),
          ca = side(C, A);
        const inside = (ab > 0 && bc > 0 && ca > 0) || (ab < 0 && bc < 0 && ca < 0);
        const d = inside ? 0 : Math.min(edge(A, B), edge(B, C), edge(C, A));
        if (d < gap) {
          gap = d;
          at = journey.world.shot;
          fixture =
            (m.name || m.parent?.name || 'trim') +
            ' at ' +
            [left, bottom, start, right, top, end].map((v) => v.toFixed(3)).join(' ');
        }
      }
    });
  }
  return { gap, at, fixture, maxTurn, distance };
}

// Follow the actual corners of the flexing paper over the full reading
// beat. A wide desktop and a rotated phone can fail on opposite edges.
export function readTicket() {
  const { journey: j, run } = window.waypoint;
  j.act('title');
  j.pass.reset();
  j.enter();
  j.caption.style.setProperty('--cap-scale', '1.35');
  const { camera: c, scene } = j.world;
  const ticket = scene.getObjectByName('night-ticket');
  const p = c.position.clone(),
    vertex = ticket.geometry.attributes.position;
  run(4.05);
  const cap = j.caption.getBoundingClientRect();
  if (j.caption.hidden || !cap.height) throw Error('Missing opening captions');
  let tight = Infinity,
    size = Infinity,
    frames = 0;
  for (; frames < 58; frames++) {
    run(1 / 60);
    if (!ticket.visible) throw Error('Stowed ticket too early');
    ticket.updateWorldMatrix(true, false);
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity;
    for (let i = 0; i < vertex.count; i++) {
      p.fromBufferAttribute(vertex, i).applyMatrix4(ticket.matrixWorld).project(c);
      const x = (1 + p.x) * innerWidth * 0.5,
        y = (1 - p.y) * innerHeight * 0.5;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    tight = Math.min(tight, left, innerWidth - right, top, cap.top - bottom);
    size = Math.min(size, (right - left) / Math.min(innerHeight, innerWidth));
    if (tight < 0 || size < 0.233)
      throw Error('Ticket at ' + [innerWidth, innerHeight, frames, left, right, top, bottom, cap.top, size].join(' '));
  }
  j.caption.style.removeProperty('--cap-scale');
  return frames;
}
