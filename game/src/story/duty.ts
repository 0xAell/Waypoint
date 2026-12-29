import type { Passage } from './route';

/** Thirteen holes in one pass. Each punch is read directly from the
 * journey. Imported saves earn the same card and a reset clears it. */
export const punches = (p: Passage) =>
  Number(p.scarf === 2) |
  (Number(p.reader === 4) << 1) |
  (Number(p.calls === 2047) << 2) |
  (Number(p.watered) << 3) |
  (Number(p.pressCard) << 4) |
  (Number(p.letters === 31) << 5) |
  (Number(p.subscribers === 63) << 6) |
  (Number(p.press.printed) << 7) |
  (Number(p.press.delivered) << 8) |
  (Number(p.wings) << 9) |
  (Number(p.postman) << 10) |
  (Number(p.all) << 11) |
  (Number(p.ends.size === 3) << 12);

export const complete = 0x1fff;
export const keeper = (p: Passage) => p.ends.size === 3 && punches(p) === complete;
export function count(bits: number) {
  let n = 0;
  for (; bits; bits &= bits - 1) n++;
  return n;
}
