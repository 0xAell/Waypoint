/** Compare the facing edges of two actual passenger meshes in the
 * front bays. A root-to-root check misses a broom, wing or bent elbow. */
export async function passingRoom() {
  const { Rider } = await import('/src/passengers/rider.ts');
  const { SPECIALS } = await import('/src/passengers/rules.ts');
  const { Rng } = await import('/src/core/math.ts');
  const { bench } = await import('/src/bus/saloon.ts');
  const { game: g, THREE: T } = window.waypoint;
  const { model: m, bus } = g;
  const cases = [
    ['yaga', 2, -.503, 'horseman'], ['yaga', 2, -.503, 'bigfoot'],
    ['yaga', 2, -.503, null], ['yaga', 2, .503, 'horseman'],
    ['hermit', 1, -.503, 'yaga'], ['hermit', 1, -.503, 'bigfoot'],
    ['mothman', 2, .503, 'officer'], ['count', 2, .503, 'mothman'],
    [null, 0, .49, 'yaga'], [null, 0, .49, 'count'], [null, 0, -.49, 'mothman'],
    // Tall winter coats and the market basket in each single bay.
    [null, 0, .49, 'hermit', false, 11816], [null, 0, -.49, 'yaga', false, 111757],
    [null, 0, .49, 'bigfoot', false, 3126], [null, 0, .49, 'hermit', false, 181463],
    ['professor', 2, -.503, null, true],
  ];
  const saved = m.seats.map(s => s.taken), doors = m.doors;
  m.cabin.updateWorldMatrix(true, false);
  const inverse = m.cabin.matrixWorld.clone().invert();
  const mat = new T.Matrix4(), q = new T.Vector3();
  const edge = new Float32Array(160 * 260);
  const board = (id, row, x, seed) => {
    const seat = m.seats.find(s => s.z === bench[row] && s.x === x);
    for (const s of m.seats) s.taken = s !== seat;
    const r = new Rider(id ? SPECIALS.find(d => d.id === id) : null, 7, new Rng(seed));
    const at = bus.toWorld(2.09, 0, -4.45);
    r.standAt(g.scene, at.x, bus.y + .17, at.z, bus.yaw + Math.PI / 2);
    r.board(m, () => {}, () => {});
    if (!seat || r.seat !== seat) throw Error('Missed reservation');
    const probes = [];
    for (const mesh of r.fig.meshes) {
      const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
      const byBone = mesh.skeleton.bones.map(bone => ({ bone, position, points: [] }));
      for (let i = 0; i < position.count; i += 3)
        if (skinWeight.getX(i) > .999) byBone[skinIndex.getX(i)].points.push(i);
      probes.push(...byBone.filter(b => b.points.length));
    }
    return { r, seat, probes };
  };
  let frames = 0, samples = 0, min = 1, lip = 1;
  try {
    m.doors = 1;
    for (const [id, row, x, visitor, shared, seed = 631] of cases) {
      const side = Math.sign(x), z = bench[row];
      const first = board(id, row, x, seed);
      let other, ticks = 0, peak = 0, nearest = 1;
      const step = () => {
        if (++ticks > 1200) throw Error('Stalled seated pair');
        first.r.update(1 / 60, ticks / 60, 0, 0);
        other?.r.update(1 / 60, ticks / 60, 0, 0);
        peak = Math.max(peak, first.r.fig.seatPose.passing);
      };
      // Accumulate the nearest surface of the seated rider in 12.5 mm
      // slices down and along the aisle, then sample the walker's side.
      const sample = actor => {
        actor.r.fig.root.updateMatrixWorld(true);
        for (const { position, bone, points } of actor.probes) {
          mat.multiplyMatrices(inverse, bone.matrixWorld);
          for (const i of points) {
            q.fromBufferAttribute(position, i).applyMatrix4(mat);
            const key = Math.floor((q.z - z + 1.3) * 80);
            if (key < 0 || key >= 160) continue;
            const cell = key + Math.floor(q.y * 80) * 160;
            if (actor === first) {
              edge[cell] = Math.min(edge[cell], side * q.x);
              if (row === 0 && q.y > 1.12 && q.y < 1.36 && Math.abs(q.z + 3) < .26)
                lip = Math.min(lip, (q.y < 1.2 ? .726 : .745) - Math.abs(q.x));
            } else if (edge[cell] < .43 && side * q.x > 0) {
              samples++;
              nearest = Math.min(nearest, edge[cell] - side * q.x);
            }
          }
        }
      };
      try {
        while (first.r.fig.sit < .99999) step();
        other = board(visitor, 4, -.503, 650);
        for (const s of m.seats) s.taken = s === first.seat || s === other.seat ||
          (!!shared && s.z === z && s.x * side > .7);
        while (other.r.state === 'boarding') {
          step();
          if (shared || ticks % 3 || Math.abs(other.r.fig.root.position.z - z) > .92) continue;
          edge.fill(2);
          sample(first);
          sample(other);
          frames++;
        }
        if (shared ? peak > .001 : (peak < .59 || nearest < 0 || nearest > .22))
          throw Error('Passing room ' + JSON.stringify({ id, visitor, row, x, peak, nearest, shared }));
        min = Math.min(min, nearest);
        for (let i = 0; i < 110; i++) step();
        if (first.r.fig.seatPose.passing > .001) throw Error('Rider still leaning after the aisle cleared');
      } finally {
        first.r.dispose();
        other?.r.dispose();
      }
    }
  } finally {
    m.seats.forEach((s, i) => (s.taken = saved[i]));
    m.doors = doors;
  }
  if (samples < 2000 || frames < 120) throw Error('Insufficient passage samples');
  if (lip < 0 || lip > .1) throw Error('Sleeve at parcel shelf ' + lip);
  return { pairs: cases.length, frames, samples, nearestMm: Math.floor(min * 1000), lipMm: Math.floor(lip * 1000) };
}
