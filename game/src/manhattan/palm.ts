import { Matrix4, Ray, Vector3, type PerspectiveCamera, type Object3D } from 'three';
import { clamp, wrapAngle } from '../core/math';
import { steeringLock, ratio } from './column';
import type { Console } from './console';
import type { Validator } from './validator';
import type { Duty } from './duty';
import type { SurfaceControl } from '../core/input';

type Mark = { wheel: Object3D; cam: PerspectiveCamera };
type Cabin = Mark & { angle: number; console: Console; reader: Validator; duty: Duty };
export class GripZone {
  private inverse = new Matrix4();
  private sight = new Ray();
  private cursor = new Vector3();
  /** Ray to the actual tilted wheel plane. The window beyond the column
   * remains available for looking around, even at extreme aspect ratios. */
  hit({ wheel, cam }: Mark, ndc: { x: number; y: number }, reach = Infinity) {
    this.inverse.copy(wheel.matrixWorld).invert();
    const { origin, direction } = this.sight;
    origin.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(this.inverse);
    direction.set(ndc.x, ndc.y, 0.5).unproject(cam).applyMatrix4(this.inverse).sub(origin);
    if (Math.abs(direction.z) < 1e-6) return;
    const t = -origin.z / direction.z;
    if (t <= 0) return;
    this.sight.at(t, this.cursor);
    if (this.cursor.distanceToSquared(origin) > reach * reach) return;
    const radius = this.cursor.length();
    if (radius <= 0.068) return 'horn';
    if (radius <= 0.276) return 'steer';
  }
  /** Use the actual arrow lenses as finger targets. The wheel plane
   * wins everywhere the two overlap, including during hard braking. */
  arrow(scene:Cabin,x:number,y:number,touch:boolean) {
    const cluster=scene.duty.model.cluster;
    if(!cluster)return;
    const p=this.cursor;
    for(const sign of [-1,1]){
      p.set(sign*.184,.119,.023).applyMatrix4(cluster.matrixWorld).project(scene.cam);
      if(Math.abs(p.z)>1)continue;
      const dx=(x-p.x)*innerWidth*.5,dy=(y-p.y)*innerHeight*.5;
      const margin=touch?19:5;
      const w=Math.max(margin,Math.min(innerHeight*.022,36));
      if(Math.abs(dx)<=w && Math.abs(dy)<=Math.max(margin,w*.7))return sign<0?'one':'two';
    }
  }
  /** Freeze the tilted wheel plane under the pointer at the moment of
   * contact. Neither body roll nor the moving viewpoint can feed another
   * turn into the steering. A hub crossing deliberately loses the angle. */
  arc({ wheel, cam }: Mark, first: { x: number; y: number }) {
    const eye = new Matrix4().copy(wheel.matrixWorld).invert().multiply(cam.matrixWorld);
    const origin = new Vector3().setFromMatrixPosition(eye);
    const projection = eye.multiply(cam.projectionMatrixInverse);
    const ray = new Vector3();
    let last: number | undefined;
    const step = (x: number, y: number) => {
      ray.set(x, y, 0.5).applyMatrix4(projection).sub(origin);
      const t = -origin.z / ray.z;
      if (!(t > 0 && Number.isFinite(t)) || ray.multiplyScalar(t).add(origin).length() < 0.067) {
        last = undefined;
        return 0;
      }
      const next = Math.atan2(ray.y, ray.x);
      const movement = last === undefined ? 0 : wrapAngle(next - last);
      last = next;
      // A single sample skipping most of the circle is ambiguous.
      return Math.abs(movement) < Math.PI * 0.7 ? movement : 0;
    };
    step(first.x, first.y);
    return step;
  }
  // A shallow curve through the center helps with corrections in traffic.
  demand(base: number, from: number, to: number, width: number) {
    const d = clamp((from - to) / (0.294 * Math.max(1, width)), -1.65, 1.65);
    return clamp(base + d * (0.395 + 0.605 * Math.abs(d)), -1, 1);
  }
}

export class Palm implements SurfaceControl {
  private zone = new GripZone();
  private grip?: {
    id: number;
    origin: number;
    top: number;
    initial: number;
    horn: boolean;
    frame: DOMRect;
    mode?: 'arc' | 'pull';
    arc: (x: number, y: number) => number;
  };
  private set = 0;
  private contact?: { id: number; x: number; y: number; key: string; frame: DOMRect };
  constructor(
    private cabin: () => Cabin | undefined,
    private command: (key: string) => void,
  ) {}
  get active() {
    return !!this.grip || !!this.contact;
  }
  get inspecting() {
    return !!this.cabin()?.console.busy;
  }
  navigate(key: string) {
    const scene = this.cabin();
    if (!scene?.console.busy) return;
    const action = scene.console.select(key, scene.duty);
    if (action) this.command(action);
  }
  get wheel() {
    return this.grip ? this.set : undefined;
  }
  private find(e: PointerEvent, frame: DOMRect, state: Cabin) {
    const x = ((e.clientX - frame.left) * 2) / frame.width - 1,
      y = 1 - ((e.clientY - frame.top) * 2) / frame.height;
    if (state.console.onRim) return this.zone.hit(state, { x, y });
    if (state.console.busy) {
      const key = state.console.hit(state.duty, x, y, frame.width, frame.height);
      state.console.pointAt(key);
      return key;
    }
    if (state.duty.coach.reader.prompt && state.reader.hit(state.cam, x, y)) return 'remind';
    return this.zone.hit(state, { x, y }) ||
      this.zone.arrow(state,x,y,e.pointerType==='touch') || (Math.abs(state.duty.bus.v) < 0.13 ? state.console.openAt(x, y) : '');
  }
  cursor(e: PointerEvent, el: HTMLElement) {
    if (this.grip) return 'grabbing';
    const location = this.cabin();
    if (location) {
      const where = this.find(e, el.getBoundingClientRect(), location);
      if (where) return where === 'steer' ? 'grab' : 'pointer';
    }
    return '';
  }
  down(e: PointerEvent, el: HTMLElement) {
    if (this.active) return false;
    const scene = this.cabin();
    if (!scene) return false;
    const frame = el.getBoundingClientRect();
    const target = this.find(e, frame, scene);
    if (
      (scene.console.busy && target !== 'steer' && target !== 'horn') ||
      target === 'one' || target === 'two' ||
      target === 'remind' ||
      target === 'switches' ||
      target === 'selector'
    ) {
      this.contact = { id: e.pointerId, x: e.clientX, y: e.clientY, frame, key: target || '' };
      return true;
    }
    if (!target) return false;
    this.set = scene.angle / steeringLock;
    this.grip = {
      id: e.pointerId,
      origin: e.clientX,
      top: e.clientY,
      initial: this.set,
      horn: target === 'horn',
      // At twelve o'clock a true turn starts horizontally. In the parked
      // view a finger on the rim always follows the column, even there.
      mode: scene.console.onRim && target === 'steer' ? 'arc' : undefined,
      frame,
      arc: this.zone.arc(scene, {
        x: (2 * (e.clientX - frame.left)) / frame.width - 1,
        y: 1 - (2 * (e.clientY - frame.top)) / frame.height,
      }),
    };
    return true;
  }
  move(e: PointerEvent) {
    const c = this.contact;
    if (c && c.id === e.pointerId && Math.hypot(e.clientX - c.x, e.clientY - c.y) > 11) c.key = '';
    const grip = this.grip;
    if (!grip || e.pointerId !== grip.id) return;
    const dx = e.clientX - grip.origin,
      dy = e.clientY - grip.top;
    if (!grip.mode) {
      if (Math.hypot(dx, dy) <= 7) return;
      grip.mode = !grip.horn && Math.abs(dy) > Math.abs(dx) ? 'arc' : 'pull';
      grip.horn = false;
    }
    const frame = grip.frame;
    if (grip.mode === 'arc') {
      const turn = grip.arc(
        (2 * (e.clientX - frame.left)) / frame.width - 1,
        1 - (2 * (e.clientY - frame.top)) / frame.height,
      );
      this.set = clamp(this.set + turn / (steeringLock * ratio), -1, 1);
    } else this.set = this.zone.demand(grip.initial, grip.origin, e.clientX, frame.width);
  }
  up(e: PointerEvent) {
    const c = this.contact;
    if (c && c.id === e.pointerId) {
      this.move(e);
      const scene = this.cabin();
      this.clear();
      if (c.key && scene && e.type === 'pointerup' && c.key === this.find(e, c.frame, scene)) this.command(c.key);
      return;
    }
    const grip = this.grip;
    if (!grip || e.pointerId !== grip.id) return;
    this.move(e);
    this.clear();
    if (e.type === 'pointerup' && grip.horn && this.cabin()) this.command('horn');
  }
  clear() {
    this.contact = undefined;
    this.grip = undefined;
  }
}
