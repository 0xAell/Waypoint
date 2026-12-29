// Sample full posed meshes independently of the live rangefinder. Compare
// against *every* vertex, including the far flipper at the top of the bank.
export function frames(w, steps = 20) {
  const { camera, whales } = w,
    tmp = camera.position.clone(),
    m = camera.matrix.clone(),
    aspect = camera.aspect;
  const reports = [];
  for (const [width, height] of [
    [1680, 720],
    [1280, 720],
    [1024, 768],
    [704, 704],
    [390, 844],
    [360, 724],
    [844, 390],
  ]) {
    camera.aspect = width / height;
    w.snap = true;
    w.frame(0, true);
    const report = { width, shots: 0, clipped: 0, invisible: 0, gutter: 1, head: 1, feet: 1, lateral: 1 };
    for (let n = 0; n < steps; n++) {
      const t = (n * Math.PI * 2) / (0.346 * steps);
      for (const whale of whales) {
        whale.circle(t, camera.aspect);
        const f = whale.sight(camera, width, height);
        report.shots++;
        if (!f.visible) report.invisible++;
        let loX = Infinity,
          hiX = -Infinity,
          loY = Infinity,
          hiY = -Infinity;
        const project = () => {
          tmp.applyMatrix4(m);
          const x = (1 + tmp.x) * 0.5 * width,
            y = (1 - tmp.y) * 0.5 * height;
          loX = Math.min(loX, x);
          hiX = Math.max(hiX, x);
          loY = Math.min(loY, y);
          hiY = Math.max(hiY, y);
        };
        const { mesh, tag } = whale.body;
        m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
        for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
          mesh.getVertexPosition(i, tmp);
          project();
        }
        if (tag) {
          m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(tag.matrixWorld);
          for (const x of [-0.446, 0.446])
            for (const y of [-1.653, -1.126]) {
              tmp.set(x, y, 0);
              project();
            }
        }
        const dx = f.width * 0.5 - Math.max(f.x - loX, hiX - f.x);
        const dy = f.height * 0.5 - Math.max(f.y - loY, hiY - f.y);
        report.gutter = Math.min(report.gutter, dx / f.width, dy / f.height);
        report.head = Math.min(report.head, loY / height);
        report.feet = Math.min(report.feet, 1 - hiY / height);
        report.lateral = Math.min(report.lateral, loX / width, 1 - hiX / width);
        if (dx < 0 || dy < 0 || !Number.isFinite(dx + dy)) report.clipped++;
      }
    }
    reports.push(report);
  }
  camera.aspect = aspect;
  w.snap = true;
  w.frame(0, true);
  for (const whale of whales) whale.circle(w.t, aspect);
  return reports;
}
