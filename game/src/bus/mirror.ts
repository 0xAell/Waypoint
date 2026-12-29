import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, roundedRect } from '../core/builder';
import type { Point } from './coachwork';
import type { Seat } from './model';
import { uprights } from './saloon';
import { rackHeight } from './grips';

export const panes = [[2.037, .268], [1.831, .111]] as const;

/** On service the little mirror sees the cabin alone. Reflect the fixed
 * brasswork and chair backs in the two rows of windows from its fixed
 * eye. The full-size glass stays clear and needs no extra scene pass. */
export function passengerWindows(parent: T.Group, seats: Seat[], layer: number) {
  const from = -3.94, to = 5.46, top = 2.435, bottom = 1.25, pane = 1.225;
  const map = canvasTexture(768, 256, (g, w, h) => {
    h /= 2;
    for (const side of [-1, 1]) {
      g.save();
      if (side > 0) g.translate(0, h);
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      const sky = g.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#22363b');
      sky.addColorStop(.23, '#445966');
      sky.addColorStop(.55, '#324450');
      sky.addColorStop(1, '#1b2839');
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      // Intersection of the ray from the mirror to the seat's virtual
      // image with this sheet of glass, in texels along and down.
      function project(x: number, y: number, z: number): [number, number] {
        const t = (side * pane - .08) / (side * pane * 2 - x - .08);
        return [(t * (z + 4.3) - 4.3 - from) * w / (to - from),
          (top - 2.34 - t * (y - 2.34)) * h / (top - bottom)];
      }
      function line(a: Point, b: Point, tint: string, width: number) {
        g.strokeStyle = tint;
        g.lineWidth = width;
        g.beginPath();
        g.moveTo(...project(...a));
        g.lineTo(...project(...b));
        g.stroke();
      }
      const order = [...seats].sort((a, b) => side * (a.x - b.x) || b.z - a.z);
      for (const { x, y, z, vip } of order) {
        const back = z + .246;
        g.beginPath();
        g.moveTo(...project(x - .211, y + .485, back));
        g.lineTo(...project(x - .211, y + 1.012, back));
        g.lineTo(...project(x - .153, y + 1.07, back));
        g.lineTo(...project(x + .153, y + 1.07, back));
        g.lineTo(...project(x + .211, y + 1.012, back));
        g.lineTo(...project(x + .211, y + .485, back));
        g.fillStyle = vip ? '#6335376e' : '#21585664';
        g.fill();
        line([x - .153, y + 1.07, back], [x + .153, y + 1.07, back], '#f3b16c44', 1.2);
        for (const d of [-.13, .13])
          line([x + d, y + 1.066, back], [x + d, y + 1.14, back], '#f1c99751', 1.1);
        line([x - .13, y + 1.14, back], [x + .13, y + 1.14, back], '#f1c99760', 1.6);
      }
      for (const [x, z] of [...uprights, [-1.114, -2.723], [1.114, -2.723]]) {
        const foot = Math.abs(x) > 1.1 ? 1.165 : .42;
        line([x, foot, z], [x, rackHeight, z], '#e0a95a3f', 3.3);
        line([x, foot, z], [x, rackHeight, z], '#f7cf8d54', 1);
      }
      g.restore();
    }
  });
  const parts: T.BufferGeometry[] = [];
  // Leave the middle doorway open to the last rider stepping off.
  for (const [side, a, b] of [[-1, from, to], [1, from, -.689], [1, .689, to], [0, -1.06, 1.06]]) {
    const g = new T.PlaneGeometry(b - a, top - bottom);
    g.rotateY(side ? -side * Math.PI / 2 : Math.PI);
    g.translate(side * pane, (top + bottom) * .5, side ? (a + b) * .5 : 5.52);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = side ? (p.getZ(i) - from) / (to - from) : .934 + .023 * p.getX(i);
      const v = (p.getY(i) - bottom) / (top - bottom);
      g.attributes.uv.setXY(i, u, .5 * ((side > 0 ? 0 : 1) + v));
    }
    parts.push(g);
  }
  const mat = new T.MeshBasicMaterial({ map, fog: false });
  const glass = new T.Mesh(mergeGeometries(parts), mat);
  for (const g of parts) g.dispose();
  glass.name = 'Passenger mirror sidelights';
  glass.userData.glass = true;
  glass.layers.set(layer);
  parent.add(glass);
  return (night: number, light: number) => {
    const sun = 1 - night;
    mat.color.setRGB(.28 + 1.51 * sun + .43 * light, .35 + 1.24 * sun + .31 * light, .41 + 1.05 * sun + .25 * light);
  };
}

export function wing(side: number) {
  // Tilt the whole case down, keeping the stem, gasket and glass together.
  // The offside arm reaches forwards over the outer pillar, clear of the
  // doorway. The driver's arm turns back to the sliding window.
  const x = side < 0 ? -1.588 : 1.568, z = side < 0 ? -5.137 : -6.17;
  const drop = side < 0 ? .15 : 0;
  const angle: Point = [side < 0 ? .072 : .127, side < 0 ? .283 : -.327, 0];
  const turn = new T.Euler(...angle);
  const point = (u: number, y: number, depth: number): Point => {
    const offset = new T.Vector3(u, y - 1.976, depth).applyEuler(turn);
    return [x + offset.x, 1.976 - drop + offset.y, z + offset.z];
  };
  return { x, z, angle, point, drop };
}

function face(y: number, height: number, convex: boolean, side: number) {
  const housing=wing(side);
  const w = .204, h = height - .004;
  const shape = roundedRect(-w / 2, -h / 2, w, h, .025) as T.Shape;
  const g = new T.ShapeGeometry(shape, 6);
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    const u = .5 - uv.getX(i) / w, v = .5 + uv.getY(i) / h;
    // Two fields of view within one off-axis image. The upper glass sees
    // along the flank, the wide lower glass looks down to the next lane.
    if (convex) uv.setXY(i, .024 + .938 * u, .027 + .469 * v);
    else uv.setXY(i, (side<0?.024:.406) + .57 * u, .418 + .55 * v);
  }
  g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...housing.angle)));
  g.translate(...housing.point(0, y, .0516));
  return g;
}

/** The two housings share the real geometry of the outside coach.
 * The upper pane just includes the rear corner. The lower pane picks
 * up the lane near the front wheel, with one projection per side. */
export class WingMirror {
  private camera: T.PerspectiveCamera;
  private tilt: T.Quaternion;
  private housing;
  private target?: T.WebGLRenderTarget;
  private clear = new T.Color();
  private frustum = new T.Frustum();
  private projection = new T.Matrix4();
  private centre = new T.Vector3();
  private projected = new T.Vector3();
  private frame = new T.Quaternion();
  private elapsed = 1;
  readonly glass: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;

  constructor(private side=-1) {
    this.housing=wing(side)
    this.camera=new T.PerspectiveCamera(side<0?53:59,.86,.097,96)
    this.tilt=new T.Quaternion().setFromEuler(new T.Euler(side<0?-.265:-.32,Math.PI+side*.286,0,'YXZ'))
    const parts = panes.map(([y, h], i) => face(y, h, i === 1,side));
    this.glass = new T.Mesh(mergeGeometries(parts), new T.MeshBasicMaterial({ color: '#d9e6ec', fog:false }));
    for (const g of parts) g.dispose();
    this.glass.name = side<0?'Roadside mirror':'Curbside mirror';
    this.glass.visible = false;
    this.glass.userData.glass = true;
  }

  prepare(reflection: number) {
    const { material } = this.glass;
    this.glass.visible = false;
    material.opacity = reflection;
    if (material.transparent !== (reflection < 1)) {
      material.transparent = reflection < 1;
      material.needsUpdate = true;
    }
  }

  /** Move the glass within the housing. Force a capture even if the bus and
   * our head are stationary and the simulation clock is paused. */
  trim(out:number,up:number){
    const side=this.side,degree=Math.PI/180
    this.tilt.setFromEuler(new T.Euler((side<0?-.265:-.32)+up*degree,Math.PI+side*(.286+out*degree),0,'YXZ'))
    this.elapsed=1
  }
  advance(dt: number) {
    this.elapsed += dt;
  }

  render(renderer: T.WebGLRenderer, scene: T.Scene, eye: T.PerspectiveCamera, body: T.Group, root: T.Group, city=false, compact=false, stagger=false) {
    eye.updateMatrixWorld();
    this.projection.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    if (!this.frustum.setFromProjectionMatrix(this.projection).intersectsObject(this.glass)) return;

    // The driver's eye is fixed in the cab. Turning to look out of the
    // window changes which part of the mirror is visible, not its aim.
    const { camera,housing } = this;
    const centre = this.centre.set(housing.x, 2.018 - housing.drop, housing.z + .073).applyMatrix4(body.matrixWorld);
    // A pane barely clipping the far border is a few pixels of metal.
    if(city&&Math.abs(this.projected.copy(centre).project(eye).x)>1.05)return;
    const frame = body.getWorldQuaternion(this.frame).multiply(this.tilt);
    const recent=this.elapsed<(compact?.136:.064)&&centre.distanceToSquared(camera.position)<(compact?3.5:.64)&&
      frame.angleTo(camera.quaternion)<.024;
    const withinOneFrame=stagger&&this.elapsed<(compact?.192:.124)&&centre.distanceToSquared(camera.position)<5&&
      frame.angleTo(camera.quaternion)<.063;
    if (this.target && (recent||withinOneFrame)) {
      this.glass.visible = true;
      return;
    }
    camera.position.copy(centre);
    camera.quaternion.copy(frame);
    camera.updateMatrixWorld();
    if (!this.target) {
      this.target = new T.WebGLRenderTarget(compact?128:208, compact?152:244);
      this.glass.material.map = this.target.texture;
      this.glass.material.needsUpdate = true;
    }
    // The fitting view zooms to one pane. Upgrade its atlas in place on
    // a full-size display and reuse the allocation when back in the seat.
    if(city&&!compact&&eye.fov<34&&this.target.width<384)this.target.setSize(384,452)
    const prev = renderer.getRenderTarget(), visible = root.visible;
    const haze=city&&scene.fog instanceof T.FogExp2 ? scene.fog : undefined
    const density=haze?.density
    const clear = renderer.getClearColor(this.clear), alpha = renderer.getClearAlpha();
    // Include the working doorway and the moving flank on city duty.
    // The image attached to the camera must never sample itself.
    this.glass.visible = false;
    if(!city)root.visible = false;
    try {
      // Cull the far skyline. Its fog colour is the clear colour here.
      if (scene.fog) renderer.setClearColor(scene.fog.color, 1);
      // Fade to a matching tone before the mirror clipping plane. Without
      // this the tops of trees and façades detach from the road in the glass.
      if(haze)haze.density=Math.max(haze.density,2.02/camera.far)
      renderer.setRenderTarget(this.target);
      renderer.render(scene, camera);
      this.elapsed = 0;
      this.glass.visible = true;
      return true;
    } finally {
      if(haze&&density!==undefined)haze.density=density
      root.visible = visible;
      renderer.setRenderTarget(prev);
      renderer.setClearColor(clear, alpha);
    }
  }
}
