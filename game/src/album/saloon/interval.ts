import { Rng } from '../../core/math';

/** A little two-ink Manhattan print in the margins of the station card.
 * Use the same windows on every repaint, even when the clock changes. */
export function skyline(g: CanvasRenderingContext2D, colour: string, edition: number) {
  const rng = new Rng(137 + edition * 83);
  g.save();
  g.beginPath();
  g.rect(0, 138, 1440, 357);
  g.clip();
  for (let band = 0; band < 2; band++) {
    for (let x = -32; x < 1440; ) {
      const w = rng.int(36, 91);
      const margin = Math.abs(x - 720) / 720;
      const height = rng.int(29, 75) + margin ** 5 * rng.int(80, 226) - 19 * band;
      const top = Math.round(503 - height);
      g.fillStyle = colour;
      g.globalAlpha = band ? .126 : .071;
      g.fillRect(x, top, w, 510 - top);
      if (height > 92) {
        const centre = x + Math.round(w / 2);
        g.fillRect(x + 7, top - 9, w - 14, 9);
        if (rng.chance(.49)) {
          g.fillRect(centre - 10, top - 38, 20, 22);
          g.fillRect(centre - 7, top - 16, 3, 7);
          g.fillRect(centre + 4, top - 16, 3, 7);
          g.beginPath();
          g.moveTo(centre - 13, top - 38);
          g.lineTo(centre, top - 46);
          g.lineTo(centre + 13, top - 38);
          g.fill();
        } else {
          g.fillRect(x + 12, top - 23, w - 24, 14);
          g.fillRect(centre - 1, top - 62, 3, 39);
        }
      }
      if (band) {
        g.fillStyle = '#ffc785';
        g.globalAlpha = .38;
        for (let y = top + 9; y < 492; y += 13)
          for (let u = x + 7; u < x + w - 5; u += 13)
            if (rng.chance(.23)) g.fillRect(u, y, 5, 6);
      }
      x += w + 3;
    }
  }
  g.restore();
}
