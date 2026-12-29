/** Follow real shoe, shin and stick vertices through the tapered wheel
 * wells. Include boarding, sitting, sudden braking, rising and leaving. */
export async function footwell() {
  const { Rider } = await import('/src/passengers/rider.ts');
  const { SPECIALS } = await import('/src/passengers/rules.ts');
  const { Rng } = await import('/src/core/math.ts');
  const { bench, housing } = await import('/src/bus/saloon.ts');
  const { saloonLine } = await import('/src/bus/runner.ts');
  const { BUS } = await import('/src/bus/physics.ts');
  const { game: g, THREE: T } = window.waypoint;
  const { model: m, bus } = g;
  const places = SPECIALS.map(d => [d, 1, d.id === 'hermit' ? -.503 : .503]);
  for (const x of [-.944, .944]) for (let i = 0; i < 3; i++) places.push([null, 1, x]);
  places.push([null, 8, -.378], [null, 8, -.378, true], [null, 1, .944]);
  // The broadest commuters at maximum height have to tuck their
  // heels particularly close to the pan when rising above an axle.
  places.push([null, 1, .944, false, 11816], [null, 1, -.944, false, 181463], [null, 1, .944, false, 198686]);
  for (const x of [-.49, .49]) for (const seed of [11816, 181463, 198686])
    places.push([null, 0, x, false, seed]);
  const saved = m.seats.map(s => s.taken);
  const uv = new T.Vector3(), transform = new T.Matrix4();
  const stick = new T.Matrix4(), p = new T.Vector3();
  const rng = new Rng(68);
  m.cabin.updateWorldMatrix(true, false);
  const local = m.cabin.matrixWorld.clone().invert();
  let samples = 0, frames = 0, axle = 1, sole = 1, pressureChanges = 0;
  let boots = 1, staffSamples = 0;
  let liningSamples = 0, lining = 1, seatGap = 1;
  // Look through the centre and both sides of the pocket. A single
  // sheet facing forwards makes the spoons float from behind, even
  // with the pocket in the right place.
  function apron(f) {
    const { lap, pocket } = f.extras;
    if (!lap) return;
    const mesh = f.meshes.find(s => s.skeleton.bones.includes(lap));
    const { position, skinIndex } = mesh.geometry.attributes;
    const id = mesh.skeleton.bones.indexOf(lap);
    const waist = mesh.skeleton.bones.indexOf(f.hips);
    const points = [], panel = [];
    let low = 1;
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getX(i) === id) points.push(i);
      if (skinIndex.getX(i) === waist) low = Math.min(low, position.getY(i));
    }
    const tris = mesh.geometry.index.array;
    const nodes = new Map(points.map(i => [i, new T.Vector3()]));
    for (let i = 0; i < tris.length; i += 3) {
      if (!nodes.has(tris[i])) continue;
      panel.push([nodes.get(tris[i]), nodes.get(tris[i + 1]), nodes.get(tris[i + 2])]);
    }
    const ray = new T.Ray(), hit = new T.Vector3();
    ray.direction.set(0, 0, 1);
    return () => {
      f.root.updateMatrixWorld(true);
      // The compressed centre of the pan is 473 mm above the deck.
      if (f.sit > .999) seatGap = Math.min(seatGap, (f.hips.position.y + low) * f.scale - .473);
      transform.copy(pocket.matrixWorld).invert().multiply(mesh.matrixWorld);
      for (const [i, v] of nodes)
        mesh.applyBoneTransform(i, v.fromBufferAttribute(position, i)).applyMatrix4(transform);
      for (const x of [-.074, 0, .074]) for (const y of [-.041, .041]) {
        ray.origin.set(x, y, -.013);
        let front = Infinity, back = Infinity;
        for (const [a, b, c] of panel) {
          if (ray.intersectTriangle(a, b, c, true, hit)) front = Math.min(front, hit.z);
          if (ray.intersectTriangle(c, b, a, true, hit)) back = Math.min(back, hit.z);
        }
        if (front < 0 || back > .056 || back - front < .0006 || back - front > .012)
          throw Error('Apron fold ' + JSON.stringify({ x, y, front, back }));
        lining = Math.min(lining, back - front);
        liningSamples++;
      }
    };
  }
  try {
    for (const [def, row, side, abandon, seed] of places) {
      const r = new Rider(def, 6, seed ? new Rng(seed) : rng);
      const f = r.fig, root = f.root;
      const checkPocket = apron(f);
      const seat = m.seats.find(s => s.x === side && s.z === bench[row]);
      const ref = m.seats.filter(s => s.vip === seat.vip).indexOf(seat);
      const fabric = m.body.getObjectByName('Moquette · ' + (seat.vip ? 'front bays' : 'standard'));
      const load = fabric.geometry.attributes.pressure;
      const error = msg => Error(msg + ' ' + JSON.stringify({ rider: r.role, row, side, ticks, uv }));
      let ticks = 0;
      const bones = [...f.legs.flatMap(l => [l.shin, l.shoe]), f.extras.staff];
      const probes = [];
      root.traverse(mesh => {
        if (!mesh.isSkinnedMesh) return;
        const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
        for (const bone of bones) {
          const id = mesh.skeleton.bones.indexOf(bone);
          if (id < 0) continue;
          const ids = [];
          for (let i = 0; i < position.count; i++)
            if (skinIndex.getX(i) === id && skinWeight.getX(i) > .999) ids.push(i);
          probes.push({ position, bone, ids, shoe: f.legs.some(l => l.shoe === bone) });
        }
      });
      const step = (along = 0, across = 0) => {
        r.update(1 / 60, ++ticks / 60, along, across);
        if (ticks > 1200) throw error('Stalled');
        if (ticks % 7 === 0) checkPocket?.();
        if (load.getX(ref) > 0 && load.getX(ref) < 1) pressureChanges++;
        if (root.parent !== m.cabin || f.footing || Math.abs(root.position.z - seat.z) > .81 || ticks % 2) return;
        root.updateMatrixWorld(true);
        frames++;
        if (f.extras.staff) stick.copy(f.extras.staff.matrixWorld).invert().multiply(m.cabin.matrixWorld);
        for (const { position, bone, ids, shoe } of probes) {
          transform.multiplyMatrices(local, bone.matrixWorld);
          for (const i of ids) {
            const { x, y, z } = uv.fromBufferAttribute(position, i).applyMatrix4(transform);
            if (y > 1.13) continue;
            if (shoe) {
              const runner = z > -3.9 && z < 5.069 && Math.abs(x - saloonLine(z)) < .268;
              const floor = seat.y + (runner ? .011 : 0);
              sole = Math.min(sole, y - floor);
              if (y < floor - .007) throw error('Boot through deck');
              // The shaft curves as much as 12 mm from the grip axis.
              // Measure in stick space even when it leans on a corner.
              if (f.extras.staff) {
                p.copy(uv).applyMatrix4(stick);
                if (p.y > -.778 && p.y < 0) {
                  boots = Math.min(boots, Math.hypot(p.x, p.z) - .031);
                  staffSamples++;
                }
              }
            }
            const rear = z > 0;
            const dz = Math.abs(z - (rear ? BUS.rear : BUS.front));
            if (dz > .81 || Math.abs(x) < .47) continue;
            let j = 1;
            while (j < housing.length - 1 && y > housing[j][0]) j++;
            const [h1, d1, w1] = housing[j - 1], [h2, d2, w2] = housing[j];
            const a = Math.min(1, Math.max(0, (y - h1) / (h2 - h1)));
            const width = rear ? .602 : w1 + a * (w2 - w1);
            const gap = Math.max(y - 1.12, width - Math.abs(x), dz - d1 - a * (d2 - d1));
            if (gap < .001) throw error('Wheel housing');
            axle = Math.min(axle, gap);
            samples++;
          }
        }
      };
      try {
        for (const s of m.seats) s.taken = s !== seat;
        const at = bus.toWorld(2.09, 0, -4.45);
        r.standAt(g.scene, at.x, bus.y + .17, at.z, bus.yaw + Math.PI / 2);
        r.board(m, () => {}, () => {});
        if (r.seat !== seat) throw error('Seat assignment');
        while (f.sit < .999) step();
        for (let i = 0; i < 39; i++) step(7, 5);
        const shift = load.getZ(ref), back = load.getY(ref);
        for (let i = 0; i < 42; i++) step(-6, -5);
        if (load.getX(ref) !== 1 || load.getY(ref) >= back || Math.abs(load.getZ(ref) - shift) < .1)
          throw error('Cushion response');
        // Include disposal during a ride as well as a complete trip.
        if (!abandon) {
          r.leave(m, g.scene, bus, bus.y + .17, () => {});
          while (r.state === 'leaving') step();
          if (load.getX(ref) !== 0) throw error('Cushion still depressed');
        }
      } finally { r.dispose(); }
      if (load.getX(ref) || load.getY(ref) || load.getZ(ref)) throw error('Stale seat');
    }
  } finally { m.seats.forEach((s, i) => (s.taken = saved[i])); }
  if (samples < 20000 || pressureChanges < 120 || staffSamples < 2000) throw Error('Insufficient wheel poses');
  if (boots < .004) throw Error('Staff across boots ' + boots);
  if (liningSamples < 120) throw Error('Insufficient apron checks');
  if (Math.abs(seatGap) > .008) throw Error('Seated wool contact ' + seatGap);
  return { riders: places.length, frames, samples, pressureChanges, staffSamples, bootMm: Math.floor(boots * 1000),
    axleMm: Math.floor(axle * 1000), floorMm: Math.floor(sole * 1000), liningSamples,
    liningMm: +(lining * 1000).toFixed(2), seatGapMm: +(seatGap * 1000).toFixed(1) };
}
