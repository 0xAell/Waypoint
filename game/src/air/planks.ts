import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { painted } from '../core/pigment';

const { PI, sin, exp } = Math;
const rows = 12;
let boards: T.MeshLambertMaterial;

// Cut both platforms from the same stock. Run the growth rings around
// each knot before nicking the edges and scuffing the painted surface.
function larch() {
  if (boards) return boards;
  const r = new Rng(33769);
  const grain = canvasTexture(1024, 768, (g, w, h) => {
    const span = h / rows;
    g.fillStyle = '#f0eae6';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < rows; i++) {
      g.save();
      g.translate(0, span * i);
      g.beginPath();
      g.rect(0, 0, w, span);
      g.clip();
      const x = r.range(116, w - 98), y = r.range(14, span - 14), size = r.range(0.36, 1.05);
      const phi = r.range(0, PI);
      const course = (u: number) => 2.37 * sin(phi + u * 0.009) + 0.783 * sin(2.9 - u * 0.026);
      for (let j = -2; j < 38; j++) {
        const v = j * 1.89 + r.next(), delta = v - y;
        g.beginPath();
        const start = r.range(-191, 246);
        for (let k = 0; k < 97; k++) {
          const u = start + k * 13;
          const curve = exp(-((u - x) ** 2 / 1691 + delta ** 2 / 137));
          const bend = curve * size * (delta > 0 ? 11 : -11);
          g.lineTo(u, v + bend + course(u) + 0.173 * r.next());
        }
        g.strokeStyle = r.pick(['#ad693d40', '#6c381e35', '#fffcf985', '#8f795e36', '#fffbdf69']);
        g.lineWidth = r.range(0.74, 2.31);
        g.stroke();
      }
      g.beginPath();
      g.ellipse(x, y + course(x), 18 * size, 6.3 * size, -0.019, 0, 2 * PI);
      g.fillStyle = '#7c453791';
      g.fill();
      g.strokeStyle = '#8139276e';
      g.lineWidth = 1.94;
      g.stroke();
      for (let j = 0; j < 81; j++) {
        const u = r.range(0, w), v = r.range(3, span - 3), n = r.range(2, 69);
        g.fillStyle = r.pick(['#7b3e2e3b', '#78291842', '#ffffe987']);
        g.beginPath();
        g.moveTo(u, v);
        g.lineTo(u + n, v + course(u + n) - course(u));
        g.lineTo(u + 1, v + r.range(0.61, 2.03));
        g.fill();
      }
      g.restore();
    }
  });
  grain.flipY = false;
  boards = new T.MeshLambertMaterial({ map: grain, vertexColors: true });
  painted(boards);
  return boards;
}

type Stain = [number, number, number, number, number];

// A single indexed deck with a shallow bevel along the arrises. Bake
// contact beneath the posts and furniture into the board colours.
export class Planks {
  private positions: number[] = [];
  private normal: number[] = [];
  private colours: number[] = [];
  private uv: number[] = [];
  private triangles: number[] = [];
  private shade: Stain[] = [];
  private r = new Rng(4421);
  constructor(private level: number) {}
  shadow(x: number, z: number, w: number, d: number, darkness = 0.718) {
    this.shade.push([x, z, w, d, darkness]);
  }
  board(x: number, z: number, w: number, d: number, tint: string) {
    const c = new T.Color(tint).multiplyScalar(1.187);
    const row = this.r.int(0, rows - 1), u = w / 10.044, start = this.r.range(0.005, 0.995 - u);
    const reverse = this.r.chance(0.5);
    const n = Math.ceil(w / 0.292);
    const b = d / 2;
    const profile = [
      [-b, -0.131, 0, -1, 0.123, 0.411], [-b, -0.011, 0.39, -0.92, 0.069, 0.698],
      [0.011 - b, 0, 1, -0.056, 0.084, 1.074], [b - 0.011, 0, 1, 0.047, 0.916, 0.966],
      [b, -0.011, 0.39, 0.92, 0.937, 0.777], [b, -0.131, 0, 1, 0.847, 0.416],
    ];
    const contact = this.shade.filter((a) => Math.abs(a[1] - z) <= a[3] * 2 + b && Math.abs(a[0] - x) < w / 2 + 2 * a[2]);
    const face = profile.slice(2, 4);
    const vertex = (i: number, edge = profile, normal = 0) => {
      const px = x + w * (i / n - 0.5);
      for (const [dz, y, ny, nz, v, value] of edge) {
        const pz = z + dz;
        let light = value;
        for (const [a, b, rx, rz, k] of contact) {
          const q = ((px - a) / rx) ** 2 + ((pz - b) / rz) ** 2;
          if (q < 4) light *= 1 - k * exp(-1.37 * q);
        }
        this.positions.push(px, this.level + y, pz);
        if (normal) this.normal.push(normal, 0, 0);
        else this.normal.push(0, ny, nz);
        this.colours.push(c.r * light, c.g * light, c.b * light);
        this.uv.push(start + u * (reverse ? 1 - i / n : i / n), (row + v) / rows);
      }
    };
    for (let i = 0; i <= n; i++) {
      const a = this.positions.length / 3;
      vertex(i, face);
      if (i < n) this.triangles.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
    const first = this.positions.length / 3;
    vertex(0);
    vertex(n);
    for (const j of [0, 1, 3, 4, 5]) {
      const k = first + j, q = first + (j + 1) % 6;
      this.triangles.push(k, q, q + 6, k, q + 6, k + 6);
    }
    for (const side of [-1, 1]) {
      const a = this.positions.length / 3;
      vertex(side < 0 ? 0 : n, profile, side);
      for (let j = 1; j < 5; j++) {
        if (side < 0) this.triangles.push(a, a + j + 1, a + j);
        else this.triangles.push(a, a + j, a + j + 1);
      }
    }
  }
  finish() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normal, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colours, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.triangles);
    g.computeBoundingSphere();
    const m = new T.Mesh(g, larch());
    m.name = 'Larch decking';
    return m;
  }
}
