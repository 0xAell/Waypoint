import { columns, type Light } from '../reading';
import { captionFont, type Layout } from './lines';

type Ink = CanvasRenderingContext2D;
interface Slice {
  start: number;
  end: number;
  cuts: number[];
  tokens: number[];
}
const positions = new WeakMap<Layout, Slice[]>();

/** A colour boundary in the blank space between two words preserves the
 * kerning, line breaks and even the exact pixels of the original typesetting. */
function boundaries(g: Ink, layout: Layout, sentence: string) {
  g.font = captionFont(layout.size);
  const tokens = columns(
    sentence,
    layout.rows.map((row) => row.text),
  );
  const measures = layout.rows.map(({ text }, k) => {
    const width = g.measureText(text).width;
    const cuts: number[] = [0];
    const space = g.measureText(' ').width;
    for (let i = 0; i < text.length; i++)
      if (text[i] === ' ') {
        const stop = (g.measureText(text.slice(0, i)).width + space * 0.5) / width;
        cuts.push(Math.min(1, Math.max(cuts[cuts.length - 1], stop)));
      }
    return { tokens: tokens[k], cuts, start: 720 - width * 0.5, end: 720 + width * 0.5 };
  });
  positions.set(layout, measures);
  return measures;
}
const gold = '#ffbf56';
export function shade(g: Ink, layout: Layout, sentence: string, line: number, light: Light, normal: string) {
  if (!light.key) return normal;
  const { tokens, cuts, start, end } = (positions.get(layout) ?? boundaries(g, layout, sentence))[line];
  if (!tokens.some((i) => light.tokens.has(i))) return normal;
  if (tokens.every((i) => light.tokens.has(i))) return gold;
  const pen = g.createLinearGradient(start, 0, end, 0);
  let ink = light.tokens.has(tokens[0]) ? gold : normal;
  pen.addColorStop(0, ink);
  for (let i = 1; i < tokens.length; i++) {
    const next = light.tokens.has(tokens[i]) ? gold : normal;
    if (ink !== next) {
      pen.addColorStop(cuts[i], ink);
      pen.addColorStop(cuts[i], next);
      ink = next;
    }
  }
  pen.addColorStop(1, ink);
  return pen;
}
