// Lenses calibrated against the seated puppets in the field guide.
// Eye relative to the seat, aim relative to the moving prop, field in degrees.
type Lens = readonly [number, number, number, number, number, number, number];
export type Detail = { start: number; end: number; lens: Lens };
const detail: Lens = [0.971, 1.698, -0.293, 0.013, 0.003, 0.015, 46];
const eye: Lens = [1.025, 1.557, -0.077, 0.009, 0.002, 0.006, 41];
const over: Lens = [0.965, 1.812, 0.025, 0.008, 0.007, 0.004, 35];
const item: Lens = [0.853, 1.54, -0.415, 0.012, 0.015, 0.006, 54];
// Duration, physical gesture on that recording, and camera.
const marks: Readonly<Record<number, readonly [number, number, Lens] | undefined>> = {
  1: [153, 32.1, detail],
  5: [193.853, 51.5, detail],
  // Look back from the window side of the seat rail. The two stars
  // stay visible as the glasses rise, clear of people using the aisle.
  9: [168.229, 17.6, [0.784, 1.897, -0.581, 0, 0.016, 0, 50]],
  14: [201.134, 130.3, over],
  36: [195.013, 61.39, item],
  39: [184.777, 53.2, item],
  43: [205.463, 122.25, [0.78, 1.828, -0.143, 0, 0, 0, 36]],
  47: [228.75, 124.8, [1.0, 1.712, -0.144, 0, 0.033, 0, 31.3]],
  52: [168.484, 28.6, detail],
  63: [165.333, 137, [0.98, 1.739, -0.28, 0.013, 0.015, 0.01, 43]],
  65: [169.018, 39.5, [1, 1.716, -0.195, 0.02, 0.042, 0.01, 35.5]],
  68: [200.014, 51.44, [0.798, 1.82, -0.138, 0, 0.004, 0, 28]],
  71: [266.89, 166, [1, 1.65, -0.34, 0.014, 0.016, 0.011, 36]],
  75: [229.002, 184.8, over],
  78: [206.854, 133.52, [0.99, 1.682, -0.344, 0.011, 0.058, 0.02, 44]],
  82: [62.143, 37, [1.01, 1.636, -0.237, 0.012, 0.016, 0.015, 36]],
  85: [202.218, 126, [0.78, 1.836, -0.17, 0, 0.008, 0.007, 28]],
  88: [220.793, 38, [0.87, 1.77, -0.146, 0, 0.032, 0, 32]],
  90: [215.874, 132, [0.78, 1.823, -0.172, 0, 0.018, 0, 29.9]],
  93: [209.577, 140, [0.931, 1.647, -0.224, 0, 0.013, 0, 32]],
  98: [261.526, 228.74, [0.78, 1.828, -0.143, 0, -0.023, 0, 39.8]],
  101: [222.401, 194.55, detail],
  105: [197.207, 93.38, [0.951, 1.693, 0.047, 0.004, 0.01, 0.005, 38]],
  107: [166.394, 94, [0.9, 1.83, -0.19, 0, 0.018, 0, 36]],
  109: [144.923, 95.61, [1, 1.712, -0.144, 0, 0.013, 0, 34]],
  114: [171.433, 112.1, detail],
  117: [138.437, 116.92, eye],
  119: [255.141, 22.44, detail],
  120: [186.456, 162.47, [0.971, 1.637, -0.212, 0.023, 0.001, -0.014, 37]],
};

// The hands and costume are asymmetric. On the right bench the
// crow disappears behind Neve's shoulder if we just mirror the seat.
const opposite: Readonly<Record<number, Lens | undefined>> = {
  52: [0.851, 1.826, -0.368, 0, 0.011, 0, 37],
  101: [0.648, 1.936, -0.16, 0, 0.021, 0, 36],
  105: [0.782, 1.907, -0.118, 0, 0.022, 0, 37.5],
};
export function framing(number: number, side: number, lens: Lens) {
  return side > 0 ? (opposite[number] ?? lens) : lens;
}

export function miniature(number: number, length: number) {
  const mark = marks[number];
  return mark && Math.abs(mark[0] - length) < 0.84 ? { at: mark[1], lens: mark[2] } : undefined;
}

// Alternate gestures. Cal's thirteenth butterfly has a second flight,
// Keir lifts the binoculars again, and Ivo checks the station clock.
// Only use one when the passenger reached their seat after the first.
export const reprises: Readonly<Record<number, readonly number[] | undefined>> = {
  1: [113.32, 140.6],
  5: [91.68, 140.29, 179.7],
  9: [56.53, 119.88, 135.1],
  14: [162.52],
  36: [85.2, 126.03, 155.9],
  39: [160.6],
  43: [136.95],
  47: [176.2, 201.78],
  52: [97.57, 134.27, 148.85],
  63: [149.82],
  65: [139.8],
  68: [112.43, 169.9],
  71: [248.9],
  75: [217.34],
  78: [173.9],
  82: [52.7],
  85: [161.4],
  88: [92, 165.7],
  90: [167.11],
  93: [182.1],
  98: [252.9],
  101: [211.5],
  105: [139.86, 167.1],
  107: [112.8],
  109: [123.5],
  114: [148.1],
  117: [130.05],
  119: [59.42, 122.2, 155.29],
  120: [174.75],
};
