/** Penny, the west-bank porter, as cut for the six-address frank.
 * Work at seal scale so that the same plate can be used at 300 dpi. */
export function penny(p: CanvasRenderingContext2D, x: number, y: number, d: number) {
  p.save();
  p.translate(x, y);
  p.scale(d / 200, d / 200);
  const ink = '#192536',
    shell = '#294963',
    glass = '#071b26',
    cream = '#ffedd1',
    sun = '#ffd070',
    wine = '#802b35',
    amber = '#ffc45a';
  const shape = (line: string, c: string, w = 0) => {
    const path = new Path2D(line);
    if (!w) {
      p.fillStyle = c;
      p.fill(path);
    } else {
      p.lineWidth = w;
      p.strokeStyle = c;
      p.lineCap = 'round';
      p.stroke(path);
    }
  };
  const disk = (x: number, y: number, r: number, h: number, c: string, angle = 0) => {
    p.fillStyle = c;
    p.beginPath();
    p.ellipse(x, y, r, h, angle, 0, 2 * Math.PI);
    p.fill();
  };
  // Piped collar, a brass button and the satin folds at the shoulder.
  disk(2, 92, 71, 56, ink);
  disk(2, 92, 68, 52, wine);
  shape('M-54 66Q0 49 55 66L30 73H-32Z', sun);
  shape('M-31 50L4 93L31 55L16 40Z', cream);
  shape('M-33 48l-4 30 41 17 29-24-3-20Z', ink, 3);
  disk(-5, 95, 5, 5, sun);
  p.rotate(-0.073);
  // The two little gauges are engraved on the front, either side of
  // the smile. Keep both below the lamp windows even on a small stamp.
  shape('M-47-37H47Q81-37 81-3V29Q81 65 49 65H-49Q-81 65-81 29V-3Q-81-37-47-37Z', ink);
  shape('M-47-34H47Q77-34 77-3V29Q77 61 49 61H-49Q-77 61-77 29V-3Q-77-34-47-34Z', shell);
  shape('M-46-28H46Q70-28 70-2V28Q70 54 46 54H-46Q-70 54-70 28V-2Q-70-28-46-28Z', sun);
  shape('M-44-24H44Q65-24 65-2V27Q65 49 44 49H-44Q-65 49-65 27V-2Q-65-24-44-24Z', glass);
  for (const j of [-1, 1]) {
    disk(26 * j, 8, 11, 17, amber);
    disk(26 * j - 2, 1, 6, 7, cream);
    disk(44 * j, 34, 7, 7, sun);
    disk(44 * j, 34, 5, 5, shell);
    disk(45 * j, 32, 1.4, 3, cream, j * 0.52);
    disk(73 * j, 13, 2.3, 2.3, cream);
  }
  shape('M-18 32Q0 44 18 32', cream, 4);
  shape('M-56-43Q-65-71-39-80C-16-91 48-88 55-64Q60-54 50-32L40-26-47-21Z', ink);
  shape('M-53-45Q-56-68-36-77C-7-92 49-80 53-60L47-31-49-26Z', '#135856');
  shape('M-48-63Q-5-83 41-68L45-57-49-52Z', '#267872');
  shape('M-54-52Q-4-65 52-53M-47-37Q8-50 49-37', sun, 3.1);
  shape('M-47-27Q0-45 47-34Q15-7-47-20Z', ink);
  disk(0, -48, 14, 14, sun);
  disk(0, -48, 11, 11, ink);
  for (let i = -1; i <= 1; i++) disk(5 * i, -48, 1.55, 6 - 2 * Math.abs(i), sun);
  p.restore();
}
