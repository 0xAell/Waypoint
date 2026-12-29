import { stopMark } from './woodcuts';

type Ink = { path: Path2D; fill: string; stroke: string; width: number };
const plates = new Map<number, Ink[]>();

// Use the same eleven drawings for paper as for the road guide. Fold
// the few nested translations and scales into each path once. This is
// local artwork only, so the portable game doesn't need to load an SVG.
function plate(index: number) {
  const cached = plates.get(index);
  if (cached) return cached;
  const svg = new DOMParser().parseFromString(
    `<svg xmlns="http://www.w3.org/2000/svg">${stopMark(index)}</svg>`,
    'image/svg+xml',
  );
  const inks: Ink[] = [];
  function lay(group: Element, parent: DOMMatrix) {
    const transform = group.getAttribute('transform');
    let m = parent;
    if (transform) {
      const list = (group as SVGGraphicsElement).transform.baseVal;
      for (let i = 0; i < list.numberOfItems; i++) m = m.multiply(list.getItem(i).matrix);
    }
    if (group.nodeName === 'g' || group.nodeName === 'svg') {
      for (const child of group.children) lay(child, m);
      return;
    }
    const path = new Path2D();
    if (group.nodeName === 'circle') {
      const arc = new Path2D();
      arc.arc(
        Number(group.getAttribute('cx')),
        Number(group.getAttribute('cy')),
        Number(group.getAttribute('r')),
        0,
        Math.PI * 2,
      );
      path.addPath(arc, m);
    } else if (group.nodeName === 'path') path.addPath(new Path2D(group.getAttribute('d')!), m);
    else return;
    inks.push({
      path,
      fill: group.getAttribute('fill') ?? 'none',
      stroke: group.getAttribute('stroke') ?? 'none',
      width: Number(group.getAttribute('stroke-width')) * m.a,
    });
  }
  lay(svg.documentElement, new DOMMatrix());
  plates.set(index, inks);
  return inks;
}

export function printBlock(g: CanvasRenderingContext2D, index: number, x: number, y: number, width: number) {
  g.save();
  g.translate(x, y);
  g.scale(width / 120, width / 120);
  g.lineCap = g.lineJoin = 'round';
  for (const ink of plate(index)) {
    if (ink.fill !== 'none') {
      g.fillStyle = ink.fill;
      g.fill(ink.path);
    }
    if (ink.stroke !== 'none' && ink.width) {
      g.lineWidth = ink.width;
      g.strokeStyle = ink.stroke;
      g.stroke(ink.path);
    }
  }
  g.restore();
}
