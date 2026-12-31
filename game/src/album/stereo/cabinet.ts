import * as T from 'three';
import { Panel } from './panel';
import { faceHeight, faceWidth } from './face';

const w = 0.935,
  h = (w * faceHeight) / faceWidth;
const lip = 0.031,
  radius = w * 0.479;
const spring = h - w * 0.5;
const half = Math.PI * 0.5;
function shell() {
  const outline = new T.Shape();
  outline.moveTo(-radius, 0.042);
  outline.lineTo(-radius, spring);
  outline.absarc(0, spring, radius, Math.PI, 0, true);
  outline.lineTo(radius, 0.042);
  outline.closePath();
  return new T.ExtrudeGeometry(outline, {
    depth: 0.446,
    steps: 1,
    bevelThickness: 0.018,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 28,
  });
}
function piping(r: number) {
  const path = new T.CurvePath<T.Vector3>();
  const points = [new T.Vector3(-r, 0.105, 0)];
  for (let i = 0; i <= 54; i++) {
    const a = (i * Math.PI) / 54;
    points.push(new T.Vector3(-r * Math.cos(a), spring + r * Math.sin(a), 0));
  }
  points.push(new T.Vector3(r, 0.105, 0));
  for (let i = 1; i < points.length; i++) path.add(new T.LineCurve3(points[i - 1], points[i]));
  return new T.TubeGeometry(path, 116, 0.012, 8, false);
}
function shadow() {
  const pad = document.createElement('canvas');
  pad.width = pad.height = 128;
  const g = pad.getContext('2d')!;
  const wash = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  ['#100800f8', '#140906f5', '#36130ee0', '#c04a1d52', '#ffbf6114', '#ffc86900'].forEach((v, i) =>
    wash.addColorStop(i / 5, v),
  );
  g.fillStyle = wash;
  g.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(pad);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

/** A single full-depth, floor-standing selector. The laminated fascia is
 * flush with the brass rim. Vents, feet and piping read in profile. */
export class Jukebox {
  readonly root = new T.Group();
  readonly front: T.Mesh;
  readonly panel: Panel;
  private readonly sole = shadow();
  private readonly timber = new T.MeshStandardMaterial({ color: '#632715', metalness: 0.14, roughness: 0.51 });
  private readonly bronze = new T.MeshStandardMaterial({ color: '#daa669', metalness: 0.43, roughness: 0.28 });
  private readonly vent = new T.MeshStandardMaterial({ color: '#271818', roughness: 0.55 });
  private readonly trim = new T.MeshStandardMaterial({
    color: '#f4c794',
    emissive: '#995626',
    metalness: 0.37,
    roughness: 0.25,
  });
  constructor(map: T.CanvasTexture) {
    const root = this.root;
    root.name = 'Waypoint · the rear jukebox';
    const body = new T.Mesh(shell(), this.timber);
    body.position.z = -0.446 - lip;
    root.add(body);
    // Batch the vents, rails and feet by finish. The projection through
    // the bus and the walk both use the same small set of draw calls.
    const bars = new Map<T.Material, T.Matrix4[]>();
    const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, m: T.Material) => {
      if (!bars.has(m)) bars.set(m, []);
      bars.get(m)!.push(new T.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z));
    };
    box(0, 0.036, -0.245, w - 0.034, 0.073, 0.479, this.vent);
    box(0, 0.078, -0.245, w + 0.012, 0.027, 0.491, this.bronze);
    const trim = piping(radius + 0.003);
    for (const z of [-0.027, -0.078, -0.434]) {
      const band = new T.Mesh(trim, z === -0.027 ? this.trim : this.bronze);
      band.position.z = z;
      root.add(band);
    }
    for (const d of [-1, 1]) {
      for (let i = 0; i < 9; i++)
        box(d * (radius + 0.009), 0.24 + i * 0.033, -0.282, 0.005, 0.018, 0.192, this.vent);
      for (let i = 0; i < 3; i++)
        box(d * (radius + 0.013), 0.625 + i * 0.034, -0.233, 0.009, 0.013, 0.4, this.bronze);
      for (const z of [-0.066, -0.429]) box(d * 0.37, 0.028, z, 0.078, 0.055, 0.062, this.vent);
    }
    const grille = new T.BoxGeometry(1, 1, 1);
    for (const [finish, matrices] of bars) {
      const batch = new T.InstancedMesh(grille, finish, matrices.length);
      matrices.forEach((m, index) => batch.setMatrixAt(index, m));
      root.add(batch);
    }
    this.front = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false, fog: false }),
    );
    this.front.name = 'Illuminated title strips';
    // The transparent corners of the rectangular artwork are walkable
    // space. The rounded solid case directly behind it supplies the hit.
    this.front.raycast = () => {};
    this.front.position.set(0, h / 2, 0.001);
    this.panel=new Panel(map,w);
    root.add(this.front,this.panel.mesh);
    const pad = new T.Mesh(
      new T.PlaneGeometry(2.23, 1.61),
      new T.MeshBasicMaterial({ map: this.sole, transparent: true, depthWrite: false }),
    );
    pad.rotation.x = -half;
    pad.position.set(0, 0.009, -0.173);
    pad.userData.floor = true;
    root.add(pad);
  }
  dispose() {
    const resources = new Set<T.BufferGeometry | T.Material>();
    this.root.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (o instanceof T.Mesh) {
        resources.add(o.geometry);
        resources.add(o.material);
      }
    });
    for (const r of resources) r.dispose();
    this.sole.dispose();
    this.root.removeFromParent();
  }
}
