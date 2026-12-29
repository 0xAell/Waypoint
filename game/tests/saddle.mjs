// Resolve contact in the fitted saddle frame, including the whale's roll
// and secondary joints. Sample the articulated skin, not a proxy cylinder.
export function saddle(air) {
  const { flight, hero, tack, pilot } = air;
  const { waypoint, frame } = tack;
  const { mesh, fins } = hero.body;
  const bones = mesh.skeleton.bones,
    ids = fins.map((b) => bones.indexOf(b));
  const idx = mesh.geometry.attributes.skinIndex;
  const finsOnly = [];
  for (let i = 0; i < idx.count; i++) if (ids.includes(idx.getX(i))) finsOnly.push(i);
  const inverse = frame.matrix.clone(),
    m = frame.matrix.clone(),
    point = frame.position.clone();
  const out = { tested: 0, grip: 0, toe: 0, clearance: 10, tip: 0, span: 0 };
  for (let i = 0; i < 62; i++) {
    const t = 0.229 * i;
    const bank = Math.sin(t * 2.38) * 0.527,
      pitch = Math.cos(t * 1.5) * 0.286;
    const stop = i > 54 ? 1 : 0;
    pilot.rotation.set(pitch, 0.44, bank, 'YXZ');
    hero.swim(t, 0, true);
    waypoint.ride(t, i % 2, pitch, bank, stop, i === 47);
    pilot.updateMatrixWorld(true);
    inverse.copy(frame.matrixWorld).invert();
    waypoint.arms.forEach(({ wrist }, j) => {
      const d = j ? 1 : -1;
      m.multiplyMatrices(inverse, wrist.matrixWorld);
      point.set(d * 0.047, -0.25, 0.066).applyMatrix4(m);
      const error = Math.hypot(
        point.x - d * 0.301 * 0.852,
        point.y - 1.424 - 0.349 * 0.852,
        point.z - 0.211 + 0.282 * 0.852,
      );
      out.grip = Math.max(out.grip, error);
      let lowest = 1e3,
        min = 1e3;
      wrist.traverse((piece) => {
        if (!piece.isMesh) return;
        m.multiplyMatrices(inverse, piece.matrixWorld);
        const pos = piece.geometry.attributes.position;
        for (let k = 0; k < pos.count; k += 2) {
          point.fromBufferAttribute(pos, k).applyMatrix4(m);
          if (Math.abs(point.x - d * 0.301 * 0.852) < 0.07)
            min = Math.min(min, Math.hypot(point.y - 1.424 - 0.349 * 0.852, point.z - 0.211 + 0.282 * 0.852));
        }
      });
      out.tip = Math.max(out.tip, min);
      waypoint.feet[j].traverse((piece) => {
        if (!piece.isMesh) return;
        m.multiplyMatrices(inverse, piece.matrixWorld);
        const pos = piece.geometry.attributes.position;
        for (let k = 0; k < pos.count; k += 2) {
          point.fromBufferAttribute(pos, k).applyMatrix4(m);
          lowest = Math.min(lowest, point.y - 1.424);
        }
      });
      out.toe = Math.max(out.toe, Math.abs(lowest));
    });
    m.multiplyMatrices(inverse, mesh.matrixWorld);
    for (const k of finsOnly) {
      mesh.getVertexPosition(k, point).applyMatrix4(m);
      const x = Math.abs(point.x),
        z = point.z;
      out.span = Math.max(out.span, x);
      if (x > 0.73 && x < 1.3 && z > -0.099 && z < 1.001) out.clearance = Math.min(out.clearance, 0.333 - point.y);
    }
    out.tested++;
  }
  air.update(flight.t, false);
  return out;
}
