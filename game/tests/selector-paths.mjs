// Node's geometry tests collect labels and transforms rather than pixels.
// The real 2D context and pointer rays are covered by waypoint-ride.
export class PenPath {
  moveTo() {}
  lineTo() {}
  bezierCurveTo() {}
  arc() {}
  closePath() {}
}
