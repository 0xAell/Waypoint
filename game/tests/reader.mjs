// Sample the rendered skin, including tail, whiskers and curled paws.
// Perform this in the reader story rather than playing back a separate rig.
export async function measureReader() {
  const { aisleX } = await import('/src/inside/layout.ts');
  const { journey, run } = window.waypoint,
    { bus, camera } = journey.world;
  const reader = bus.reader;
  const {
    cat,
    basket,
    skin: { head, tongue, mesh },
  } = reader.animal;
  const v = cat.position.clone(),
    p = v.clone(),
    u = v.clone();
  const start = cat.position.clone(),
    middle = start.clone();
  const sizes = mesh.geometry.attributes;
  const byId = mesh.skeleton.bones;
  const gaps = {};
  // Measure against the space left free by the open book cover.
  // A paw behind a control counts as off frame.
  const card = document.querySelector('.night-copy').getBoundingClientRect();
  const width = innerWidth > innerHeight ? card.left / innerWidth : 1;
  const height = innerWidth <= innerHeight ? card.top / innerHeight : 1;
  const sampleBox = (name, point) => {
    const x = (1 + point.x) / width - 1,
      y = (1 - point.y) / height - 1;
    sample(name, 1 - Math.max(Math.abs(x), Math.abs(y)));
  };
  const sample = (name, d) => {
    if (!Number.isFinite(d)) throw Error(`Invalid distance at ${name}`);
    gaps[name] = Math.min(gaps[name] ?? Infinity, d);
  };
  bus.root.updateMatrixWorld(true);
  const base = basket.matrixWorld.clone().invert(),
    bar = reader.tea.matrixWorld.clone().invert();
  for (let frame = 0; frame < 254; frame++) {
    const t = reader.time;
    cat.updateMatrixWorld(true);
    if (frame === 77) middle.copy(cat.position);
    if (t > 1.07) {
      head.getWorldPosition(u);
      u.project(camera);
      sampleBox('headroom', u);
    }
    const stride = t < 1.49 || t > 4.569 ? 4 : 27;
    for (let k = frame % stride; k < sizes.position.count; k += stride) {
      mesh.getVertexPosition(k, v).applyMatrix4(mesh.matrixWorld);
      if (t > 1.074) {
        p.copy(v).project(camera);
        sampleBox('edge', p);
      }
      if (t < 1.48) {
        p.copy(v).applyMatrix4(base);
        if (Math.abs(p.x) < 0.26 && Math.abs(p.z) < 0.16) sample('lining', p.y - 0.129);
        if (Math.abs(p.x) < 0.25 && p.y < 0.462 && p.y > 0.116) sample('lid', p.z + 0.143 + (p.y - 0.29) * 0.074);
        if (v.x < 2.045 && v.z > 17.12) sample('chair', v.y - 0.606);
      }
      if (v.y < 0.4) sample('carpet', v.y - 0.014);
      if (t > 4) {
        const depth = aisleX(v.z) - v.x;
        p.copy(v).applyMatrix4(bar);
        if (depth > 0.723) sample('counter', v.y - 0.919);
        if (depth > 0.922) sample('shelf', 1.531 - v.y);
        if (depth > 0.718 && v.y > 0.9) sample('panelling', 1.251 - depth);
        const d = Math.hypot(p.x - 0.035, p.z - 0.143);
        if (d < 0.084) {
          // A shallow concave saucer. The tongue should just touch
          // the water. No other part should rest on the rim.
          if (byId[sizes.skinIndex.getX(k)] === tongue) sample('water', p.y - 0.018);
          else sample('saucer', p.y - (0.018 + 0.008 * Math.max(0, (d - 0.055) / 0.029)));
        }
        if (p.y < 0.212) sample('teapot', Math.hypot(p.x - 0.236, p.z + 0.128) - 0.099);
        if (p.y < 0.107) sample('cup', Math.hypot(p.x - 0.236, p.z - 0.067) - 0.092);
        if (t > 5.38) sample('pad', p.y);
      }
    }
    run(1 / 30);
  }
  const stop = cat.position;
  if (start.distanceTo(middle) < 0.3 || middle.distanceTo(stop) < 1 || stop.distanceTo(reader.rest) > 0.001)
    throw Error('Missed the tea counter');
  return gaps;
}
