import * as T from 'three';
import { maker, walnut } from './veneer';
import { Panel } from './panel';
import { Deck, aperture, facePlate } from './deck';
import { faceHeight, faceWidth } from './face';

const w = 0.935,
  h = (w * faceHeight) / faceWidth;
const lip = 0.031,
  radius = w * 0.479;
const spring = h - w * 0.5;
const half = Math.PI * 0.5;
function outline() {
  const outline = new T.Shape();
  outline.moveTo(-radius, 0.042);
  outline.lineTo(-radius, spring);
  outline.absarc(0, spring, radius, Math.PI, 0, true);
  outline.lineTo(radius, 0.042);
  outline.closePath();
  return outline;
}
function shell() {
  const casework=outline();
  casework.holes.push(aperture());
  return new T.ExtrudeGeometry(casework, {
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
  readonly deck=new Deck();
  private readonly sole = shadow();
  private readonly grain = walnut();
  private readonly founding = maker();
  private readonly timber = new T.MeshStandardMaterial({ map:this.grain, color: '#974a37', metalness: 0.105, roughness: 0.423 });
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
    const back=new T.Mesh(new T.ShapeGeometry(outline(),28),this.timber);
    back.position.z=-.4955;
    back.rotation.y=Math.PI;
    root.add(body,back,this.deck.root);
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
    // The return walk sees the underside of the amplifier and the
    // maker's plate. Keep the hardware on the actual cabinet, including
    // the two removable covers and the slots cut into each side.
    const plate = new T.Mesh(new T.PlaneGeometry(.275,.125),
      new T.MeshStandardMaterial({map:this.founding,roughness:.43,metalness:.23}));
    plate.position.set(0,1.092,-.503);
    plate.rotation.y=Math.PI;
    plate.name='Model 13 · works plate';
    root.add(plate);
    box(0,1.092,-.496,.289,.138,.011,this.vent);
    for(const y of [.416,.85]){
      const h=y>.6?.224:.528;
      box(0,y,-.496,.688,h,.012,this.vent);
      box(0,y,-.502,.672,h-.022,.013,this.timber);
      for(const s of [-1,1]){
        box(s*.346,y,-.507,.016,h+.003,.021,this.bronze);
        for(const d of [-1,1])
          box(.33*s,y+d*(h/2-.04),-.513,.064,.027,.019,this.bronze);
      }
    }
    for(let j=0;j<8;j++){
      const inlay=j<4;
      const y=inlay?.797+.036*j:.253+.04*(j-4);
      for(const d of [-1,1]){
        box(d*.146,y,-.513,.247,.022,.012,this.vent);
        box(d*.146,y+.012,-.519,.252,.004,.016,this.bronze);
      }
    }
    for(const d of [-1,1]){
      for (let k=0;k<3;k++){
        const length=.229-k*.027;
        box(d*(.164+length/2),1.081+k*.021,-.499,length,.007,.011,this.bronze);
      }
      box(d*.294,.542,-.509,.032,.18,.024,this.vent);
      box(d*.29,.542,-.518,.014,.162,.013,this.bronze);
    }
    const grille = new T.BoxGeometry(1, 1, 1);
    for (const [finish, matrices] of bars) {
      const batch = new T.InstancedMesh(grille, finish, matrices.length);
      matrices.forEach((m, index) => batch.setMatrixAt(index, m));
      root.add(batch);
    }
    this.front = new T.Mesh(
      facePlate(w,h),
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
    this.deck.dispose();
    this.panel.dispose();
    this.sole.dispose();
    this.founding.dispose();
    this.grain.dispose();
    this.root.removeFromParent();
  }
}
