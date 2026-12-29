// An overbroad obstacle test by design. Use the prism enclosing the whole
// ticket machine and partition for both the driver's side and passenger side.
// The chosen placement must keep the full moving model clear of this prism.
export async function cabSpace() {
  const { helm } = await import('/src/bus/instruments.ts');
  const { tripToSeat } = await import('/src/passengers/boarding.ts');
  const model = window.waypoint.game.model,
    booth = model.body.getObjectByName('Driver partition');
  const v = booth.position.clone();
  const local = booth.matrixWorld.clone();
  const rig = model.attendant;
  model.body.updateWorldMatrix(true, true);
  const base = model.body.matrixWorld.clone().invert();
  function bounds(root) {
    const min = v.clone().setScalar(Infinity),
      max = v.clone().setScalar(-Infinity);
    root.updateWorldMatrix(true, true);
    root.traverseVisible((mesh) => {
      if (!mesh.isMesh) return;
      local.multiplyMatrices(base, mesh.matrixWorld);
      const p = mesh.geometry.attributes.position;
      for (let k = 0; k < p.count; k++) {
        v.fromBufferAttribute(p, k).applyMatrix4(local);
        min.min(v);
        max.max(v);
      }
    });
    return { min, max };
  }
  const frame = bounds(booth);
  let clear = 1,
    edge = 1,
    drift = 0,
    left = 1;
  try {
    for (let k = -11; k <= 11; k++) {
      const theta = k * 0.06;
      const spin = theta * 5.5;
      rig.update(0.7 + k * 0.31, 2, spin, theta * 1.4, k === 0 ? 1 : 0, k === 0 ? 0 : 1);
      const body = bounds(rig.root);
      clear = Math.min(clear, frame.min.x - body.max.x);
      left = Math.min(left, body.min.x + 1.18);
      for (const { tip } of rig.arms) {
        v.copy(tip.position);
        v.y -= helm.height;
        v.z -= helm.z;
        drift = Math.max(
          drift,
          Math.abs(v.length() - helm.radius),
          Math.abs(v.z * Math.cos(helm.axis) - v.y * Math.sin(helm.axis)),
        );
      }
    }
  } finally {
    rig.update(0, 2, 0, 0, 0, 0);
  }
  const pts = tripToSeat(model.seats[0]);
  for (let j = 1; j < pts.length; j++) {
    for (let i = 0; i <= 32; i++) {
      v.lerpVectors(pts[j - 1], pts[j], i / 32);
      edge = Math.min(
        edge,
        Math.hypot(
          Math.max(0, v.x - frame.max.x, frame.min.x - v.x),
          Math.max(0, v.z - frame.max.z, frame.min.z - v.z),
        ),
      );
    }
  }
  if (!(clear > 0.009 && left > 0.009 && edge > 0.3 && drift < 0.0001)) {
    throw Error('Cab geometry ' + JSON.stringify({ clear, left, edge, drift, frame }));
  }
  return {
    driverMm: Math.round(clear * 1000),
    windowMm: Math.round(left * 1000),
    passengerMm: Math.round(edge * 1000),
    steeringErrorMm: Math.ceil(drift * 1e5) / 100,
  };
}
