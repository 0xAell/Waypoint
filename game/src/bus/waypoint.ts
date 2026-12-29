/** A continuous transit line from the first stop to the last, with
 * the interchange picked out in orange. Coordinates use a 100 × 64 face.
 * No DOM or three.js dependencies so menus can use the same drawing. */
export const waypoint = {
  line: [[8, 10], [31, 54], [50, 21], [69, 54], [92, 10]],
  diamond: [[50, 11], [58, 21], [50, 31], [42, 21]],
  gold: '#e9bb71',
  ivory: '#fff2d6',
  ember: '#ef7048',
  bottle: '#103936',
  navy: '#0a1b2a',
} as const;

/** x and y are the top left of the complete 100:64 mark. */
export function paintWaypoint(g: CanvasRenderingContext2D, x: number, y: number, width: number) {
  const { line, diamond, gold, ember, ivory } = waypoint;
  g.save();
  g.translate(x, y);
  g.scale(width / 100, width / 100);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(...line[0]);
  for (let i = 1; i < line.length; i++) g.lineTo(line[i][0], line[i][1]);
  g.strokeStyle = gold;
  g.lineWidth = 5;
  g.stroke();
  g.fillStyle = ivory;
  for (const [a, b] of [line[0], line[4]]) {
    g.beginPath();
    g.arc(a, b, 6, 0, 2 * Math.PI);
    g.fill();
  }
  g.beginPath();
  g.moveTo(...diamond[0]);
  for (let i = 1; i < diamond.length; i++) g.lineTo(diamond[i][0], diamond[i][1]);
  g.closePath();
  g.fillStyle = ember;
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = ivory;
  g.stroke();
  g.restore();
}
