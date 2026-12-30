/** On a slope, the transfer into a sideways doorway can be at exactly
 * ninety degrees to the new parent. The forward bearing survives, but
 * the actor's vertical axis must follow its new support surface. */
export async function crossSlope() {
  const { Rider } = await import('/src/passengers/rider.ts');
  const { Rng, wrapAngle } = await import('/src/core/math.ts');
  const { FRONT_DOOR: door } = await import('/src/bus/model.ts');
  const { THREE: T, game: { model } } = window.waypoint;
  const scene = new T.Group(), coach = new T.Group(), cabin = new T.Group();
  const seat = { ...model.seats.find(s => s.z < -1.7 && s.x > 0), taken: false };
  const rng = new Rng(892), up = new T.Vector3();
  let frames = 0, tilt = 0, error = 0;
  scene.add(coach);
  coach.add(cabin);
  for (const yaw of [0, -1.57, 1.57, 2.23, -3.14]) for (const d of [-1, 1]) {
    coach.rotation.set(.046 * d, yaw, -.025, 'YXZ');
    coach.position.set(10, 1, 5);
    const at = coach.localToWorld(new T.Vector3(door.x + .85, .13, door.z));
    const curb = { yaw, y: 1, toWorld(x,y,z) { return coach.localToWorld(new T.Vector3(x,y,z)); } };
    const m = { cabin, seats: [seat] };
    const rider = new Rider(null, 4, rng);
    const root = rider.fig.root;
    const tick = state => {
      for (let i = 0; i < 480 && rider.state !== state; i++) {
        rider.update(1 / 60, ++frames / 60, 0, 0);
        up.set(0, 1, 0).applyQuaternion(root.quaternion);
        tilt = Math.max(tilt, 1 - up.y);
      }
      if (rider.state !== state) throw Error('Rider failed to reach ' + state);
    };
    try {
      rider.standAt(scene, at.x, at.y, at.z, yaw + Math.PI / 2);
      rider.board(m, () => {}, () => {});
      error = Math.max(error, Math.abs(wrapAngle(root.rotation.y - Math.PI / 2)));
      tick('seated');
      for (let i = 0; i < 45; i++) rider.update(1 / 60, ++frames / 60, 0, 0);
      rider.leave(m, scene, curb, at.y, () => {});
      tick('walking');
      error = Math.max(error, Math.abs(wrapAngle(root.rotation.y - yaw + Math.PI / 2)));
    } finally { rider.dispose(); }
  }
  if (tilt > 1e-8 || error > .012) throw Error('Transfer tilt or heading ' + JSON.stringify({ tilt, error }));
  return { crossings: 20, frames, headingErrorDegrees: +(error * 180 / Math.PI).toFixed(2) };
}

/** Exercise the actual instance matrices on a gentle bend, a rough stop
 * and the return to vertical. In reduced motion all nine grips are still. */
export async function handholds() {
  const { rackHeight } = await import('/src/bus/grips.ts');
  const { game: { model: m }, THREE: T } = window.waypoint;
  const handles = m.body.getObjectByName('Passenger hand grips');
  if (handles?.count !== 9 || !handles.isInstancedMesh) throw Error('Missing grips');
  const neutral = { gLat: 0, gLong: 0, roll: -m.body.rotation.z, pitch: -m.body.rotation.x };
  m.fittings.swing(neutral, .1, true);
  const matrix = new T.Matrix4(), p = new T.Vector3(), tip = new T.Vector3();
  const pins = Array.from({ length: handles.count }, (_, i) => {
    handles.getMatrixAt(i, matrix);
    return new T.Vector3().setFromMatrixPosition(matrix);
  });
  let drift = 0, gain = 0, stroke = 0, low = 3, samples = 0;
  const vertices = handles.geometry.attributes.position;
  function frame(through, across, dt, off = false) {
    m.fittings.swing({ ...neutral, gLong: through, gLat: across }, dt, off);
    let travel = 0;
    for (const [i, pin] of pins.entries()) {
      handles.getMatrixAt(i, matrix);
      drift = Math.max(drift, p.setFromMatrixPosition(matrix).distanceTo(pin), Math.abs(pin.y - rackHeight),
        Math.abs(1 - matrix.determinant()));
      tip.set(0, -.231, 0).applyMatrix4(matrix).sub(pin);
      gain = Math.max(gain, Math.abs(tip.length() - .231));
      travel = Math.max(travel, Math.hypot(tip.x, tip.z));
      stroke = Math.max(stroke, travel);
      for (let j = 0; j < vertices.count; j++) {
        p.fromBufferAttribute(vertices, j).applyMatrix4(matrix);
        low = Math.min(low, p.y);
        if (Math.abs(p.z - pin.z) > .059 || Math.abs(p.x - pin.x) > .117)
          throw Error('Grip outside its seat bay');
        samples++;
      }
    }
    return travel;
  }
  for (let n = 0; n < 17; n++) frame(-1.1, .97, 1 / 60);
  if (tip.x < .009 || tip.z > -.009 || drift > .00001) throw Error('Inertia reversed or loose pin');
  for (let n = 0; n < 64; n++) frame(6 * Math.sin(n / 15), -14 * Math.sin(n / 24), n % 6 ? 1 / 30 : .144);
  const settled = frame(0, 0, 4.7);
  if (settled > .00012 || stroke < .03 || stroke > .036 || gain > .00001 || low < 2.24 || drift > .00001)
    throw Error('Swing ' + JSON.stringify({ drift, gain, stroke, low, settled }));
  frame(1.22, 1.6, .31);
  if (frame(-5, 13, .01, true) > .00001) throw Error('Reduced motion ignored');
  return { samples, count: pins.length, travelMm: +(stroke * 1000).toFixed(1), lowerEdgeMm: Math.round(low * 1000) };
}

/** Check the fitted window seats against the actual inside face of the
 * rubbing strip. The outer edge of the metal casting is only a few
 * millimetres inboard of the sill on the full-size coach. */
export async function shelves() {
  const { game: g, THREE: T } = window.waypoint;
  const { bench } = await import('/src/bus/saloon.ts');
  const { body, seats } = g.model;
  const sides = body.getObjectByName('Saloon and wheel housings');
  const chairs = body.getObjectByName('Pressed timber chair frames');
  const tags = body.getObjectByName('Luggage tickets and postmarks');
  body.updateWorldMatrix(true, true);
  // The front pair above the wheel boxes has a different width.
  // Keep the handles, pan and cushions out of the boarding path.
  const fabric = body.getObjectByName('Moquette · standard');
  const at = new T.Matrix4(), point = new T.Vector3(), limits = [-1, 1];
  for (const mesh of [chairs, fabric]) {
    const position = mesh.geometry.attributes.position;
    let count = 0;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, at);
      const center = point.setFromMatrixPosition(at);
      if (Math.abs(center.z - bench[0]) > .001) continue;
      count++;
      const side = +(center.x > 0);
      for (let j = 0; j < position.count; j++) {
        const { x } = point.fromBufferAttribute(position, j).applyMatrix4(at);
        limits[side] = side ? Math.min(x, limits[side]) : Math.max(x, limits[side]);
      }
    }
    if (count !== 2) throw Error('Wrong number of seats over the front axle');
  }
  const passage = limits[1] - limits[0];
  if (passage < .57) throw Error('Aisle width ' + passage);
  const ray = new T.Raycaster(), from = new T.Vector3(), to = new T.Vector3();
  const hit = (part, x, y, z, dx, dy, openBay = false) => {
    body.localToWorld(from.set(x, y, z));
    body.localToWorld(to.set(x + dx, y + dy, z));
    ray.far = from.distanceTo(to);
    ray.set(from, to.sub(from).normalize());
    const mark = ray.intersectObject(part)[0];
    if (!mark && openBay) return;
    if (!mark) throw Error('Missing surface ' + JSON.stringify({ part: part.name, x, y, z }));
    return body.worldToLocal(mark.point);
  };
  let runs = 0, gap = 1, highest = 0;
  for (const seat of seats) if (Math.abs(seat.x) > .7) {
    const d = Math.sign(seat.x);
    for (const [y, offset] of [[1.21], [1.236], [1.277], [1.398], [.786, .155], [.786, -.155]]) {
      const z = seat.z + (offset ?? .248 + .068 * (y - 1.17));
      const edge = hit(chairs, d * 1.24, y, z, -d * .26, 0);
      const sill = hit(sides, d * 1.04, y, z, d * .21, 0, y > 1.31);
      if (!sill) continue;
      gap = Math.min(gap, d * (sill.x - edge.x));
      runs++;
    }
  }
  // The ink belongs on the four physical objects. No drifting prints
  // at the corners of an angled ticket or above the stamped letter.
  const paper = tags.geometry.attributes.position;
  for (let i = 0; i < paper.count; i++) {
    const x = paper.getX(i), y = paper.getY(i), z = paper.getZ(i);
    const support = hit(sides, x, y, z, 0, -.004);
    highest = Math.max(highest, y - support.y);
  }
  if (runs < 70 || gap < .001 || paper.count !== 24 || highest > .0021)
    throw Error('Shelf fit ' + JSON.stringify({ runs, gap, highest }));
  return { runs, gapMm: +(1000 * gap).toFixed(2), aisleMm: Math.round(1000 * passage), labels: paper.count / 6,
    paperMm: +(1000 * highest).toFixed(2) };
}

/** The actual hats, antennae, luggage and clothes must fit beside the
 * poles and beneath the overhead rack. Include the turn, rising out
 * of the seat, and an abrupt change of direction under way. */
export async function headroom() {
  const { Rider } = await import('/src/passengers/rider.ts');
  const { SPECIALS } = await import('/src/passengers/rules.ts');
  const { Rng } = await import('/src/core/math.ts');
  const { bench, uprights } = await import('/src/bus/saloon.ts');
  const { game, THREE: T } = window.waypoint;
  const { bus, model: m } = game;
  const handles = m.body.getObjectByName('Passenger hand grips');
  const mat = new T.Matrix4(), point = new T.Vector3();
  const pins = Array.from({ length: handles.count }, (_, i) => {
    handles.getMatrixAt(i, mat);
    return new T.Vector3().setFromMatrixPosition(mat);
  });
  const open = m.seats.map(s => s.taken);
  m.cabin.updateWorldMatrix(true, false);
  const inverse = m.cabin.matrixWorld.clone().invert();
  const rng = new Rng(631);
  const places = [
    ['professor', 2, -.503], ['plumber', 3, -.503], ['officer', 2, .503], ['kappa', 3, -.503],
    ['yaga', 2, .503], ['bigfoot', 4, -.503], ['count', 4, -.503], ['hermit', 1, -.503],
    ['mothman', 2, .503], ['mothman', 4, -.503], ['horseman', 1, .503],
    [null, 5, .944], [null, 6, .944], [null, 8, -.378], [null, 10, .912],
    [null, 0, .49], [null, 0, -.49], [null, 1, .944], [null, 7, -.378],
    // Near maximum height, with a nurse's cap, a toque and a veil.
    [null, 1, .944, 91506], [null, 3, -.944, 111757], [null, 5, .944, 201880],
    [null, 6, .944, 3126], [null, 10, -.456, 11816], [null, 10, 0, 181463],
  ];
  let rail = 1, overhead = 1, pole = 1, cargo = 1, samples = 0, frames = 0;
  let wrist = 1, hands = 0, turns = 0;
  try {
    for (const [id, row, x, seed] of places) {
      const rider = new Rider(id ? SPECIALS.find(d => d.id === id) : null, 6, seed ? new Rng(seed) : rng);
      const root = rider.fig.root;
      for (const s of m.seats) s.taken = s.z !== bench[row] || s.x !== x;
      const at = bus.toWorld(2.09, 0, -4.45);
      rider.standAt(game.scene, at.x, bus.y + .16, at.z, bus.yaw + Math.PI / 2);
      const probes = [];
      root.traverse(mesh => {
        if (!mesh.isSkinnedMesh) return;
        const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
        const groups = mesh.skeleton.bones.map(bone => ({ bone, position, points: [] }));
        for (let i = 0; i < position.count; i += 9)
          if (skinWeight.getX(i) > .999) groups[skinIndex.getX(i)].points.push(i);
        probes.push(...groups.filter(g => g.points.length));
      });
      let ticks = 0;
      const advance = (along = 0, across = 0) => {
        rider.update(1 / 60, ++ticks / 60, along, across);
        if (ticks > 1240) throw Error('Stalled rider ' + rider.role);
        if (ticks % 4 || root.parent !== m.cabin || root.position.z < -3.88) return;
        frames++;
        root.updateMatrixWorld(true);
        if (row === 10 && rider.state === 'boarding' && root.position.z > 4 && root.position.z < 4.2) {
          if (Math.cos(root.rotation.y) > -.4) throw Error('Turning backwards before the rear footwell');
          turns++;
        }
        // A folded sleeve must still emerge from the coat between
        // the front seats, even when the held object stays upright.
        if (rider.state === 'boarding' && root.position.z > -3.08 && root.position.z < -2.64 &&
          rider.fig.seatPose.swingRoom > .8) {
          mat.copy(rider.fig.torso.matrixWorld).invert();
          for (const arm of rider.fig.sleeves) {
            point.setFromMatrixPosition(arm.wrist.matrixWorld).applyMatrix4(mat);
            wrist = Math.min(wrist, Math.hypot(point.x, point.z));
            hands++;
          }
        }
        const straps = pins.filter(p => Math.abs(root.position.z - p.z) < 1.2);
        const bars = uprights.filter(([x, z]) =>
          Math.abs(root.position.x - x) < .95 && Math.abs(root.position.z - z) < 1);
        for (const { bone, points, position } of probes) {
          mat.multiplyMatrices(inverse, bone.matrixWorld);
          for (const i of points) {
            const { x, y, z } = point.fromBufferAttribute(position, i).applyMatrix4(mat);
            if (y > 2.12) {
              for (const pin of straps) overhead = Math.min(overhead, Math.max(
                Math.abs(x - pin.x) - .117, Math.abs(z - pin.z) - .059, pin.y - .254 - y));
              const u = Math.abs(x);
              if (z > -3.31 && z < 5.335 && (x < 0 || z < -.767 || z > .68))
                rail = Math.min(rail, Math.max(Math.abs(u - .574) - .025, 2.479 - y));
              if (z > -3.211 && z < 5.164)
                rail = Math.min(rail, Math.max(Math.abs(u - .428) - .019, 2.55 - y));
            }
            for (const [u, v] of bars)
              pole = Math.min(pole, Math.hypot(x - u, z - v) - (Math.abs(y - 1.32) < .022 ? .028 : .019));
            if (y > 1.1 && y < 1.58) cargo = Math.min(cargo, Math.max(
              (z < 0 ? .745 : .628) - Math.abs(x), Math.abs(z - (z < 0 ? -3 : 2.95)) - .26,
              1.165 - y, y - (z < 0 ? 1.36 : 1.482)));
            if (Math.min(pole, rail, overhead, cargo) <= .001)
              throw Error('Rack clearance ' + JSON.stringify({ id, row, ticks, point, pole, rail, overhead, cargo }));
            samples++;
          }
        }
      };
      try {
        rider.board(m, () => {}, () => {});
        if (rider.seat?.x !== x || rider.seat?.z !== bench[row]) throw Error('Wrong seat');
        while (rider.fig.sit < .998) advance();
        for (let n = 0; n < 80; n++) advance(n < 40 ? 6 : -6, n < 40 ? 5 : -5);
        rider.leave(m, game.scene, bus, bus.y + .16, () => {});
        while (rider.state === 'leaving') advance();
      } finally {
        rider.dispose();
      }
    }
  } finally {
    m.seats.forEach((s, i) => (s.taken = open[i]));
  }
  if (samples < 100000 || frames < 800 || hands < 40 || turns < 3) throw Error('Insufficient poses');
  if (wrist < .18) throw Error('Wrist inside coat ' + wrist);
  return { people: places.length, samples, frames, hands, wristRadius: +wrist.toFixed(3),
    cargoMm: Math.floor(cargo * 1000), railMm: Math.floor(rail * 1000),
    overheadMm: Math.floor(overhead * 1000), poleMm: Math.floor(pole * 1000) };
}
