import assert from 'node:assert/strict';

// Either companion must clear the flags even on the two sharpest
// consecutive bends. The wake can move them only as Marigold arrives.
export async function formation(server) {
  const { sailing, escort } = await server.ssrLoadModule('/src/air/convoy.ts');
  const { distance, STEP, waypoint } = await server.ssrLoadModule('/src/air/courier.ts');
  const carrier = {
    position: { x: 0, y: 0, z: 0 },
    scale: { setScalar() {} },
    rotation: {
      set(x, y, z) {
        assert(Number.isFinite(x + y + z));
      },
    },
  };
  let wakes = 100,
    pier = 100,
    nose = 100,
    lateral = 100,
    samples = 0;
  for (let course = 0; course < 3; course++)
    for (let i = 0; i < 2; i++) {
      const p = carrier.position,
        side = i ? 1 : -1;
      const f = { s: 0, end: 0, course };
      for (let n = 0; n < distance * 3 + 24; n++) {
        f.s = Math.min(n / 3, distance);
        f.end = Math.max(0, n - distance * 3) / 3;
        escort(carrier, f, i);
        nose = Math.min(nose, -p.z - f.s);
        if (-p.z > distance - 3.4) pier = Math.min(pier, side * p.x);
        const k = Math.round(-p.z / STEP) - 1;
        if (k >= 0 && k < 13) {
          const g = waypoint(course, k);
          if (Math.abs(g.s + p.z) < 10.3) wakes = Math.min(wakes, side * (p.x - g.x) - g.radius - (i ? 3.2 : 5.1));
        }
        const sx = p.x;
        sailing(-p.z + 0.1, i, course, p);
        lateral = Math.min(lateral, 0.104 - Math.abs(p.x - sx));
        samples++;
      }
    }
  assert(wakes > 2.86 && pier > 30 && nose > 18 && lateral > 0, JSON.stringify({ wakes, pier, nose, lateral }));
  console.log('Formation · ' + samples + ' samples of separation from pilot, flags and pier');
}
