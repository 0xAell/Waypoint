import assert from 'node:assert/strict';
// Move the actual walking controller. Checking path() alone misses corners
// where the planner can suggest a waypoint on the wrong side of the geometry.
export async function footpaths(server) {
  const { Walker } = await server.ssrLoadModule('/src/inside/quays.ts');
  const { firstRow, lastRow, rowSpacing, aisleX, walkingX } = await server.ssrLoadModule('/src/inside/layout.ts');
  const { cast, distance } = await server.ssrLoadModule('/src/story/route.ts');
  const at = (z) => ({ x: aisleX(z), z });
  const cabin = [
    at(firstRow - 0.47),
    at(firstRow - 4 * rowSpacing),
    at(lastRow + 2 * rowSpacing),
    at(lastRow),
    at(14.167 - 2 * 0.806),
    at(14.167 - 4 * 0.806),
  ];
  const pts = [...cabin, at(4), ...cast.slice(0, 9)];
  let routes = 0,
    longest = 0;
  const stuck = [];
  for (const [src, p] of pts.entries()) {
    for (const [end, dest] of pts.entries()) {
      if (end === src) continue;
      const radius = end >= cabin.length + 1 ? 1.39 : 0.74;
      const qp = new Walker(() => {});
      qp.stage = 3;
      if (src >= cabin.length + 1) {
        Object.assign(qp, { x: p.x - Math.sign(p.x) * 0.479, z: p.z + 0.92 });
      } else qp.reset(p);
      qp.go(dest, radius);
      let i = 0;
      for (; qp.route.length && i < 1740; i++) {
        qp.update(1 / 60, 0, 0, 0, false);
        if (qp.z > 7.37) assert(Math.abs(qp.x - walkingX(qp.x, qp.z)) < 0.0001, 'Crossed a counter');
      }
      if (qp.route.length || distance(qp, dest) > radius + 0.384) {
        stuck.push({ src, end, at: [qp.x, qp.z], next: qp.route[0] });
      }
      longest = Math.max(longest, i);
      routes++;
    }
  }
  assert.equal(stuck.length, 0, 'Unreachable destinations ' + JSON.stringify(stuck.slice(0, 8)));
  console.log(
    routes + ' walks between the coach, arcade and waterfront · longest ' + (longest / 60).toFixed(1) + 's',
  );
}
