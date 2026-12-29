import { createServer } from 'vite';
import assert from 'node:assert/strict';
const app = await createServer({
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { cast, traveler } = await app.ssrLoadModule('/src/album/travelers/cast.ts');
  const bad = [];
  let vertices = 0;
  for (const [id, part] of cast) {
    const { fig } = traveler(part);
    fig.root.traverse((obj) => {
      if (!obj.geometry) return;
      const g = obj.geometry;
      vertices += g.attributes.position.count;
      for (const [attr, a] of Object.entries(g.attributes)) {
        let count = 0,
          first = -1,
          last = -1;
        for (let i = 0; i < a.count; i++)
          for (let j = 0; j < a.itemSize; j++)
            if (!Number.isFinite(a.getComponent(i, j))) {
              if (!count) first = i;
              last = i;
              count++;
              break;
            }
        if (count)
          bad.push({
            id,
            part: part.name,
            attr,
            first,
            last,
            count,
            bone: g.attributes.skinIndex?.getX(first),
            verts: a.count,
          });
      }
    });
  }
  if (bad.length) console.table(bad);
  console.log(cast.size, 'passengers', vertices, 'vertices');
  assert.equal(bad.length, 0, 'Nonfinite vertices in dressed figures');
} finally {
  await app.close();
}
