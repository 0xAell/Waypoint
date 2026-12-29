// Both the contractor's plan and the paper carrier's list use these doors.
// West-bank rooms rotate a local +X offset towards the station (-Z).
const doorSide = [-1, 1, -1, 1, -1, -1, 1, -1, 1, -1, 1, -1, 1, 1, -1, 1, -1, -1, 1, 1, -1, 1];
export function shopFloor(i: number) {
  const side = i < 11 ? 1 : -1;
  const jamb = doorSide[i] ?? (i % 2 ? -1 : 1);
  const plot = { x: side * 14.52, z: 3.5 - (i % 11) * 6, yaw: -side * Math.PI * 0.5, hx: 3, hz: 1 };
  const door = 1.933 * jamb;
  return { plot, jamb, bay: -0.74 * jamb, door, doorstep: { x: plot.x - 0.164 * side, z: plot.z + side * door } };
}
