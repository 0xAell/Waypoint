/** Cast down to the same triangles that carry the asphalt. A marking
 * must clear that surface across the entire bay, even on a steep bend. */
export async function markings() {
  const { ribbon } = await import('/src/world/road.ts');
  const { THREE: T, game: { route, stopsProps: stops } } = window.waypoint;
  const saved = stops.markedBay;
  const zone = stops.zone;
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0), 0, 2);
  let low = 1, high = -1, samples = 0;
  try {
    for (const [i, s] of route.stops.entries()) {
      const span = ribbon(route, s - 14, s + 14, j => -route.pts[j].hw,
        j => route.pts[j].hw + route.pts[j].bay, .02);
      const asphalt = new T.Mesh(span, material);
      stops.mark(i, false, 0, true);
      zone.updateWorldMatrix(true, false);
      const geometry = zone.geometry;
      const vertex = j => new T.Vector3().fromBufferAttribute(geometry.attributes.position,
        geometry.index.getX(j)).applyMatrix4(zone.matrixWorld);
      function check(p) {
        ray.ray.origin.copy(p).y++;
        const hit = ray.intersectObject(asphalt, false)[0];
        if (!hit) throw Error('Stop marker off the road at ' + i);
        const gap = p.y - hit.point.y;
        if (gap < .006 || gap > .024) throw Error('Stop ' + i + ' offset from road by ' + gap);
        low = Math.min(low, gap);
        high = Math.max(high, gap);
        samples++;
      }
      for (let j = 0; j < geometry.index.count; j += 3) {
        const a = vertex(j), b = vertex(j + 1), c = vertex(j + 2);
        check(a);
        check(b);
        check(c);
        check(a.add(b).add(c).multiplyScalar(1 / 3));
      }
      span.dispose();
    }
  } finally {
    material.dispose();
    stops.mark(Math.max(0, saved), false, 0, true);
  }
  return { samples, aboveRoadMm: [low, high].map(d => +(d * 1000).toFixed(2)) };
}
