// Metres increase downstreet, opposite to scene Z. The fascia is the
// local origin of the jukebox, with its timber case extending behind it.
export const entranceZ = 4.1;
export const cabinetX = -1.13;
export const cabinetZ = entranceZ - 1.25;
export const cabinetYaw = Math.PI / 6;

// Project the angled plinth (0.947 × 0.491 m) onto the walking axes.
// Its far left edge is beyond the walkable strip, beside the shelves.
const sin = Math.sin(cabinetYaw), cos = Math.cos(cabinetYaw);
const aisleEdge = cabinetX + 0.475 * cos;
const frontZ = cabinetZ + 0.475 * sin;
const backZ = cabinetZ - 0.475 * sin - 0.5 * cos;
const shoulder = 0.23;
const right = aisleEdge + shoulder;
const near = -frontZ - shoulder, far = -backZ + shoulder;

// A manual walk slides along the plinth. Only steer an automatic walk
// whose path would clip the cabinet. A straight aisle walk stays straight.
export function passJukebox(x: number, metres: number, nextX: number, step: number, guide: boolean, dt: number) {
  const lane = right + 0.1;
  if (guide && x < lane && metres > near - 3.5 && metres < far + 3.5) {
    nextX = Math.max(nextX, Math.min(lane, x + dt * 1.74));
  }
  if (metres > near && metres < far) nextX = Math.max(nextX, right);
  if (nextX < right) {
    if (metres <= near && metres + step > near) step = near - metres;
    if (metres >= far && metres + step < far) step = far - metres;
  }
  return { x: nextX, step };
}

// Ease an orbiting camera clear of the cabinet before reaching its rim.
// Keep the normal sightline fixed in both directions.
export function clearLens(x: number, z: number) {
  const limit = aisleEdge + 0.12;
  if (x >= limit) return x;
  const gap = Math.max(backZ - z, z - frontZ);
  if (gap >= 0.95) return x;
  const t = Math.min(1, (0.95 - gap) / 0.83);
  return x + (limit - x) * t * t * (3 - 2 * t);
}
