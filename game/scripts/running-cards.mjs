// Print the same platform positions and elapsed seconds the driver sees.
import { createServer } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const output = 'captures/guide';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
try {
  const { services, alignment } = await server.ssrLoadModule('/src/manhattan/line.ts');
  const { run } = await server.ssrLoadModule('/src/manhattan/schedule.ts');
  const routes = services.map(service => {
    const track = alignment(service);
    const stops = run(service, track).map(call => ({
      name: call.stop.name,
      cross: call.stop.cross,
      up: call.stop.uptown,
      due: call.due,
      metres: Math.round(track.wrap(call.s - track.stops[0])),
    }));
    assert.equal(stops.length, service.calls.length + 1);
    assert.equal(stops[0].name, stops.at(-1).name);
    assert.ok(stops.every((s, i) => i === 0 ? s.due === 0 : s.due > stops[i - 1].due));
    console.log(service.code, stops.length, 'calls including return,', stops.at(-1).due, 'seconds');
    return { ...service, len: Math.round(track.length), lights: track.signals.length, stops };
  });
  await mkdir(output, { recursive: true });
  await writeFile(output + '/routes.json', JSON.stringify(routes));
} finally {
  await server.close();
}
