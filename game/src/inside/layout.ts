import { clamp, smooth } from '../core/math.ts';

// The upholstery ends at row twelve. The handrails turn past the shop
// counters and continue into the quay. These are metres in a single scene.
export const firstRow = 25.21;
export const rowSpacing = 0.87;
export const lastRow = firstRow - 11 * rowSpacing;
export const frontWall = 27.27;
export const boardingEdge = 25.65;
export const doorCenter = (frontWall + boardingEdge) * 0.5;
export const frontStop = 25.39;
export const bendStart = 15.14, harbourEnd = 8.04;
export const aisleX = (z: number) => 2.58 * smooth(8.7, 14.9, z);
export const aisleHalf = (z: number) => 0.49 + 0.31 * smooth(15.19, 13.83, z) + 0.29 * smooth(10.5, 8.24, z);
// Legal lateral travel of Pip's centre. Unlike a camera, he needs
// space for a bill, the leather bag and a turn against a sloping counter.
// Widen only once the back of the last seat clears the hips.
export const stepWidth = (z: number) =>
  0.021 + 0.126 * smooth(14.57, 13.99, z) + 0.12 * smooth(10.18, 9.22, z) + 0.264 * smooth(9.21, 8.029, z);
export function walkingX(x: number, z: number) {
  const middle = aisleX(z),
    span = stepWidth(z);
  return clamp(x, middle - span, middle + span);
}
export const rowFinch = { x: aisleX(firstRow), z: firstRow - 2 * rowSpacing };
export const rowMoss = { x: aisleX(firstRow), z: firstRow - 6 * rowSpacing };
export const rowNine = { x: aisleX(firstRow), z: firstRow - 8 * rowSpacing };
export const rowTwelve = { x: aisleX(lastRow), z: lastRow };
export function aisleClamp(x: number, z: number, margin: number) {
  const center = aisleX(z);
  const radius = Math.max(0.06, aisleHalf(z) - margin);
  return clamp(x, center - radius, center + radius);
}
