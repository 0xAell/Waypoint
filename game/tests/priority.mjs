// Give the old driver his place by the long bay. Follow his walking stick,
// bracket and lantern around both bends, past the seats and out again.
export async function priority() {
  const { Rider } = await import('/src/passengers/rider.ts');
  const { SPECIALS } = await import('/src/passengers/rules.ts');
  const { bench, deck, uprights } = await import('/src/bus/saloon.ts');
  const { Rng } = await import('/src/core/math.ts');
  const { Matrix4, Vector3 } = window.waypoint.THREE;
  const game = window.waypoint.game,
    { model: m, bus, scene } = game;
  const seats = m.seats,
    prior = seats.map((s) => s.taken);
  const accessible = seats.find((s) => s.x < 0 && s.x > -0.6 && s.z === bench[1]);
  const guest = new Rider(
    SPECIALS.find((d) => d.id === 'hermit'),
    11,
    new Rng(419),
  );
  const other = new Rider(SPECIALS[0], 10, new Rng(228));
  const at = bus.toWorld(2.09, 0, -4.45),
    place = (person) => {
      person.standAt(scene, at.x, bus.y + 0.13, at.z, bus.yaw + Math.PI / 2);
      person.board(
        m,
        () => {},
        () => {},
      );
    };
  try {
    for (const s of seats) s.taken = false;
    place(other);
    if (other.seat === accessible) throw Error('First priority bay unavailable');
    place(guest);
    if (guest.seat !== accessible || !accessible.taken) throw Error('Driver assigned an obstructed bay');
    const a = guest.fig,
      matrix = new Matrix4(),
      v = new Vector3(),
      probes = [];
    m.cabin.updateWorldMatrix(true, false);
    const inverse = new Matrix4().copy(m.cabin.matrixWorld).invert();
    for (const key of ['wick', 'crook', 'staff']) {
      const bone = a.extras[key],
        samples = [];
      a.root.traverse((o) => {
        if (!o.isSkinnedMesh) return;
        const idx = o.skeleton.bones.indexOf(bone);
        const { position, skinIndex } = o.geometry.attributes;
        for (let i = 0; i < position.count; i++)
          if (skinIndex.getX(i) === idx) samples.push(new Vector3().fromBufferAttribute(position, i));
      });
      if (samples.length < 10) throw Error('Missing geometry ' + key);
      probes.push({ key, bone, samples });
    }
    const mins = { staff: 1, crook: 1, wick: 1 };
    let ticks = 0,
      ride = 0,
      checked = 0;
    while (guest.state !== 'walking' && ticks < 990) {
      const t = ticks++ / 60;
      if (guest.state === 'seated' && ++ride === 191) guest.leave(m, scene, bus, 0.13, () => {});
      guest.update(1 / 60, 2.74 + t, ride ? 6.1 * Math.sin(t * 5) : 0, ride ? 4.52 * Math.cos(t * 3) : 0);
      const root = a.root.position;
      if (root.z < -4.135 || guest.state === 'walking') continue;
      a.root.updateMatrixWorld(true);
      const near = seats.filter((s) => Math.abs(root.z - s.z) < 1.41 && Math.abs(root.x - s.x) < 0.92);
      for (const { key, bone, samples } of probes) {
        matrix.multiplyMatrices(inverse, bone.matrixWorld);
        let clear = mins[key];
        for (let i = ticks % 4; i < samples.length; i += 4) {
          const { x, y: plane, z } = v.copy(samples[i]).applyMatrix4(matrix),
            y = plane - deck;
          for (const s of near) {
            const dx = Math.abs(x - s.x) - 0.215,
              dz = z - s.z;
            // Cushion and pan, inclined back, and the timetable pocket.
            clear = Math.min(
              clear,
              Math.max(dx, y - 0.504, 0.327 - y, Math.abs(dz - 0.012) - 0.221),
              Math.max(dx, y - 1.078, 0.419 - y, Math.abs(dz - 0.248 - (y - 0.733) * 0.08) - 0.029),
              Math.max(dx + 0.052, Math.abs(y - 0.72) - 0.096, Math.abs(dz - 0.302) - 0.025),
            );
          }
          for (const [xx, zz] of uprights) clear = Math.min(clear, Math.hypot(x - xx, z - zz) - 0.02);
          ++checked;
        }
        mins[key] = clear;
      }
    }
    if (guest.state !== 'walking' || ride < 191 || checked < 10000 || Math.min(...Object.values(mins)) < 0.009)
      throw Error('Priority seat clearance ' + JSON.stringify({ mins, ride, checked, state: guest.state }));
    return { checked, mm: Object.fromEntries(Object.entries(mins).map(([k, v]) => [k, Math.round(v * 1000)])) };
  } finally {
    guest.dispose();
    other.dispose();
    seats.forEach((s, i) => (s.taken = prior[i]));
  }
}
