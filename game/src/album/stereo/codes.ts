import { runningOrder } from '../sequence.ts';

// Nine selections per letter. Skip I so a lit I1 cannot be mistaken for 11.
// A code always names the same pressing, even when filtering or shuffling.
export const banks = 'ABCDEFGHJK';
const strips = runningOrder.map((n, i) => [n, banks[Math.floor(i / 9)] + (1 + (i % 9))] as const);
const byId = new Map(strips);
const byKey = new Map(strips.map(([n, key]) => [key, n]));
export function labelFor(n: number) {
  return byId.get(n) ?? '—';
}
export function pressingFor(code: string) {
  return byKey.get(code.trim().toUpperCase());
}
export function bankFor(n: number) {
  const i = Math.max(0, runningOrder.indexOf(n));
  const start = i - (i % 9);
  return runningOrder.slice(start, start + 9);
}
