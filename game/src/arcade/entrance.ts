// An address in the continuous walk, independent of which of the nine
// recycled bays happens to contain the machine. Metres increase downstreet.
export const entranceZ = 4.1;
export const cabinetX = -0.69;
export const cabinetZ = entranceZ - 0.58;
const left = cabinetX - 0.69,
  right = cabinetX + 0.69;
const near = -cabinetZ - 0.226,
  far = -cabinetZ + 0.733;

// Allow a shoulder's clearance. Automatic walks steer back to the clear
// middle before reaching the cabinet. Manual movement slides along the edge.
export function passJukebox(x: number, metres: number, nextX: number, step: number, guide: boolean, dt: number) {
  if (guide && nextX < right + 0.12 && metres > -6 && metres < -0.4) {
    nextX = Math.min(right + 0.14, nextX + dt * 1.74);
  }
  if (metres > near && metres < far) {
    if (x >= right) nextX = Math.max(nextX, right);
    else if (x <= left) nextX = Math.min(nextX, left);
    else nextX = x < cabinetX ? left : right;
  }
  if (nextX > left && nextX < right) {
    if (metres <= near && metres + step > near) step = near - metres;
    if (metres >= far && metres + step < far) step = far - metres;
  }
  return { x: nextX, step };
}

// A reverse walk and a free camera orbit can both back a lens through
// the woodwork. Keep the camera on its open-aisle side for that half metre.
export function clearLens(x: number, z: number) {
  if (z < cabinetZ - 0.98 || z > cabinetZ + 0.83) return x;
  const t = Math.min(1, (z - (cabinetZ - 0.98)) / 0.407, (cabinetZ + 0.83 - z) / 0.712);
  return x + (Math.max(x, 0.04) - x) * t * t * (3 - 2 * t);
}
