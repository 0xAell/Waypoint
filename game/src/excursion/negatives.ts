/** Eleven pockets, including one which takes a drawing. A driver's album
 * follows their shift book even when the story starts over. */
export const stopsOnFilm = 11;
export const printLimit = 45_500;
export type Strip = Array<string | null>;
const negative = /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/;

export function cityStrip(value?: unknown): Strip {
  return Array.from({ length: stopsOnFilm }, (_, i) => {
    const data = Array.isArray(value) ? value[i] : null;
    return typeof data === 'string' && data.length <= printLimit && negative.test(data) ? data : null;
  });
}
export function envelope(strip: Strip) {
  return strip.some(Boolean) ? { city: strip.slice() } : {};
}
