import * as T from 'three';
import { Builder, enamel } from '../../core/builder';
import { plate } from '../../core/joinery';
import { damp } from '../../core/math';
import { beam, curve, type XYZ } from '../../inside/art';
import { crest } from '../../bus/hardware';
import { waypoint } from '../../bus/waypoint';
import { rackHeight } from '../../bus/grips';
import { CABIN_LAYER, type BusModel } from '../../bus/model';
import type { Duty } from '../../manhattan/duty';
import type { AlbumFrame } from '../types';
import { screens } from './screens';
import { windowBays } from '../../bus/saloon';
import type { SeatRide } from './ride';
import { Programme } from './programme';
import { RideButtons } from './fittings';
import { PocketGuide } from './pocket';
import { RearAisle } from '../stereo/mount';
import type { IntervalBoard, Farewell } from '../types';

export const width = 0.565;
const height = (width * 600) / 1440;
const brass = '#bd904e',
  ash = '#263a33',
  ink = '#211b18',
  walnut = '#593522',
  oxblood = '#602d26';
const cross: XYZ = [0, 0, Math.PI / 2];
const along: XYZ = [Math.PI / 2, 0, 0];
const glass = screens.map((p) =>
  new T.Matrix4()
    .makeRotationFromEuler(new T.Euler(0.51, 0.154 * Math.sign(p.x), 0, 'YXZ'))
    .setPosition(p.x, p.y, p.z),
);
const register = new T.Matrix4()
  .makeRotationFromEuler(new T.Euler(-0.36, -0.865, 0, 'YXZ'))
  .scale(new T.Vector3(0.43, 0.43, 0.43))
  .setPosition(0.087, 1.453, -4.839);

/** The 30 mm inlay sits in the existing brow. Both boards share this
 * casing and its enamel batch. The brass lines end before the screws. */
function inlay(b: Builder) {
  const { line, diamond, gold, ivory, ember, bottle } = waypoint;
  const mid = height / 2 + 0.013, unit = 0.03 / 100;
  const px = (x: number) => (x - 50) * unit;
  const py = (y: number) => mid + (32 - y) * unit;
  b.box(0.042, 0.018, 0.0026, bottle, [0, mid, -0.0021]);
  for (const s of [-1, 1]) {
    b.box(0.053, 0.0011, 0.0009, brass, [s * 0.047, mid, -0.0028]);
  }
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1], [u, v] = line[i];
    const length = Math.hypot(u - x, v - y) * unit;
    b.add(new T.PlaneGeometry(length, 5 * unit), gold,
      [px((x + u) / 2), py((y + v) / 2), -0.0004], [0, 0, Math.atan2(y - v, u - x)]);
  }
  for (const [x, y] of [line[0], line[4]]) {
    b.add(new T.CircleGeometry(6 * unit, 10), ivory, [px(x), py(y), 0]);
  }
  for (const [r, colour, z] of [[1.16, ivory, 0], [1, ember, 0.00035]] as const) {
    const gem = new T.Shape(diamond.map(([x, y]) => new T.Vector2(px(x) * r, py(21 + (y - 21) * r))));
    b.add(new T.ShapeGeometry(gem), colour, [0, 0, z]);
  }
}

/** Flush strips of book-matched veneer. Paint the wood once in the existing
 * instance mesh, with a darker edge where it meets the leather surround. */
function veneer(b: Builder) {
  const start = b.vertexCount;
  const y = height / 2 + 0.0147;
  for (const s of [-1, 1]) {
    b.add(new T.PlaneGeometry(0.205, 0.011, 8, 4), walnut, [s * 0.179, y, -0.00225]);
    b.add(new T.PlaneGeometry(0.224, 0.01, 8, 4), walnut, [s * 0.296, 0, -0.00225], cross);
  }
  const casework = b.geometry();
  const { position, color } = casework.attributes;
  const heart = new T.Color('#412418'), sap = new T.Color('#99613c'), wood = new T.Color();
  for (let i = start; i < position.count; i++) {
    const x = Math.abs(position.getX(i)), h = position.getY(i);
    const side = x > 0.29;
    const along = side ? h : x;
    const across = side ? (x - 0.296) / 0.005 : (h - y) / 0.0055;
    const grain = 0.49 + 0.26 * Math.cos(across * 4.9 + 1.5 * Math.sin(35 * along));
    wood.copy(heart).lerp(sap, grain * (1 - 0.56 * across * across));
    color.setXYZ(i, wood.r, wood.g, wood.b);
  }
  return casework;
}

function casing() {
  const b = new Builder('indexed');
  plate(b, width + 0.056, height + 0.054, 0.033, 0.028, walnut, [0, 0, -0.027], undefined, 0.006);
  plate(b, width + 0.053, height + 0.052, 0.008, 0.025, brass, [0, 0, -0.01]);
  plate(b, width + 0.048, height + 0.047, 0.006, 0.022, oxblood, [0, 0, -0.006]);
  plate(b, width + 0.017, height + 0.017, 0.003, 0.009, '#78603c', [0, 0, -0.003]);
  inlay(b);
  // Cast the same wings as the steering boss on a removable rear cover.
  plate(b, 0.466, 0.215, 0.005, 0.012, ink, [0, 0, -0.045]);
  plate(b, 0.457, 0.206, 0.005, 0.011, ash, [0, 0, -0.047]);
  // Seat the crest 0.4 mm into the cover to clear the 55 mm rear envelope.
  crest(b, b, [0, 0, -0.0491], 0.136, -1);
  for (const s of [-1, 1]) {
    for (const corner of [-1, 1]) {
      const x = s * (width / 2 + 0.013),
        y = corner * (height / 2 + 0.011);
      b.cyl(0.0043, 0.0043, 0.003, brass, [x, y, -0.002], along, 12);
      b.box(0.006, 0.0009, 0.001, ink, [x, y, -0.0006], [0, 0, s * corner * 0.8]);
      b.cyl(0.004, 0.004, 0.003, brass, [s * 0.212, corner * 0.09, -0.05], along, 8);
    }
    // Each grille slot has a rubbed bottom lip. Replacing the hidden box
    // sides pays for the figured wood on the top and two end cheeks.
    for (let i = 0; i < 16; i++) {
      const x = s * (0.122 + i * 0.008);
      b.add(new T.PlaneGeometry(0.004, 0.007), '#150f0e', [x, -0.133, -0.0016]);
      b.add(new T.PlaneGeometry(0.004, 0.0008), '#a97344', [x, -0.1369, -0.0016]);
    }
    for (let i = 0; i < 9; i++) {
      b.box(0.007, 0.059, 0.002, ink, [s * (0.104 + i * 0.012), -0.022, -0.049]);
    }
  }
  plate(b, 0.196, 0.014, 0.004, 0.006, brass, [0, -0.131, -0.002]);
  return veneer(b);
}

function hangers() {
  const b = new Builder('indexed');
  for (const [i, p] of screens.entries()) {
    const s = Math.sign(p.x);
    // Grip the existing rail inboard. The other end lands on the
    // reinforced sliding sash instead of blocking the ceiling lamps.
    b.cyl(0.026, 0.026, 0.055, ash, [s * 0.574, rackHeight, p.z], along);
    b.box(0.024, 0.064, 0.035, brass, [s * 0.574, 2.482, p.z]);
    b.cyl(0.014, 0.014, 0.59, brass, [s * 0.866, 2.45, p.z], cross);
    b.box(0.028, 0.041, 0.067, ash, [s * 1.153, 2.45, p.z]);
    const rear = (x: number, y: number) => new T.Vector3(s * x, y, -0.054).applyMatrix4(glass[i]).toArray();
    for (const x of [-0.171, 0.174]) {
      const hinge = rear(x, 0.083);
      b.cyl(0.021, 0.021, 0.043, ash, [hinge[0], 2.45, p.z], cross);
      beam(b, hinge, [hinge[0], 2.45, p.z], 0.013, brass, 1, 9);
      b.cyl(0.016, 0.016, 0.046, ash, hinge, cross);
      b.cyl(0.01, 0.01, 0.05, brass, hinge, cross, 6);
    }
    curve(
      b,
      [
        rear(-0.099, 0.051),
        [s * 0.67, 2.31, p.z - 0.083],
        [s * 0.59, 2.412, p.z - 0.056],
        [s * 0.574, rackHeight, p.z - 0.036],
      ],
      0.005,
      ink,
      9,
    );
  }
  // A folding arm clamps to the cap of the driver's partition. Keep it
  // ahead of the press and behind the cup, clear of both boarding lanes.
  const socket: XYZ = [-0.145, 1.135, -4.891],
    pivot: XYZ = [-0.145, 1.321, -4.891];
  const elbow: XYZ = [0.043, 1.321, -4.907];
  const back = new T.Vector3(0, -0.061, -0.069).applyMatrix4(register).toArray();
  b.cyl(0.019, 0.023, 0.026, ash, socket, undefined, 10);
  beam(b, socket, pivot, 0.011, brass, 1, 10);
  b.cyl(0.02, 0.02, 0.031, ash, pivot, along);
  b.cyl(0.012, 0.012, 0.036, brass, pivot, along, 6);
  beam(b, pivot, elbow, 0.012, ash, 1, 9);
  b.cyl(0.018, 0.018, 0.027, brass, elbow, along);
  beam(b, elbow, back, 0.01, brass, 1, 9);
  b.ball(0.014, ash, back, 1, 9);
  return b.geometry();
}

export class Cabinets {
  readonly root = new T.Group();
  readonly stereo = new RearAisle(this.root);
  readonly buttons = new RideButtons(this.root);
  readonly pocket: PocketGuide;
  private readonly panes: T.Object3D[] = [];
  private readonly tv = new Programme();
  private readonly reader = new Programme(true);
  private readonly panel = new T.PlaneGeometry(width, height);
  private readonly shell = casing();
  private readonly rail = hangers();
  private readonly image = new T.MeshBasicMaterial({ map: this.tv.texture });
  private readonly small = new T.MeshBasicMaterial({ map: this.reader.texture });
  private readonly cases = new T.InstancedMesh(this.shell, enamel, screens.length + 1);
  private readonly displays = new T.InstancedMesh(this.panel, this.image, screens.length);
  private readonly lamps = new T.InstancedMesh(
    new T.BoxGeometry(0.183, 0.008, 0.004).translate(0, -0.131, 0),
    new T.MeshBasicMaterial(),
    screens.length + 1,
  );
  private readonly shade = new T.Color();
  private readonly warm = new T.Color('#fac885');
  private readonly opal = new T.Color();
  private readonly wick = new Float32Array(screens.length);

  constructor(private model: BusModel) {
    this.pocket=new PocketGuide(model);
    model.rearLounge(true);
    this.root.name = 'Songs Between Stops';
    this.displays.name = 'Passenger televisions';
    this.cases.name = 'Saloon receivers';
    this.lamps.name = 'Reading lamps';
    for (const [i, matrix] of [...glass, register].entries()) {
      this.cases.setMatrixAt(i, matrix);
      this.lamps.setMatrixAt(i, matrix);
      this.lamps.setColorAt(i, this.opal);
      if (i < glass.length) this.displays.setMatrixAt(i, matrix);
    }
    const face = new T.Mesh(this.panel, this.small);
    face.name = 'Cab reader';
    this.panes.push(face,this.displays);
    face.applyMatrix4(register);
    const brackets = new T.Mesh(this.rail, enamel);
    brackets.name = 'Television brackets';
    this.root.add(this.cases, this.displays, brackets, face, this.lamps);
    this.root.traverse((o) => o.layers.enable(CABIN_LAYER));
    model.body.add(this.root);
  }

  /** A small change in the glass beneath the local set confirms a tap
   * even in portrait, where the framing may already be quite close. */
  reading(view:SeatRide | undefined,dt:number,reduced:boolean) {
    const target=view?.inPlace&&view.looking==='screen'?view.screen:undefined;
    for(let i=0;i<screens.length;i++){
      const to=screens[i]===target?1:0;
      const from=this.wick[i];
      if(from===to)continue;
      const k=reduced||Math.abs(to-from)<.003?to:damp(from,to,12,dt);
      this.wick[i]=k;
      this.lamps.setColorAt(i,this.opal.setRGB(1-.71*k,1+.98*k,1+1.55*k));
      this.lamps.instanceColor!.needsUpdate=true;
    }
  }

  update(frame: AlbumFrame, dt: number, reduced: boolean, follow = true) {
    this.stereo.update(frame,reduced,dt);
    this.tv.show(frame, follow && !reduced);
    this.reader.show(frame, follow && !reduced);
    // The opal strip echoes the destination's colour at a low, steady level.
    if (frame.paused) return;
    const light = this.shade.set(frame.accent).lerp(this.warm, 1 - 0.57 * frame.blend);
    light.multiplyScalar(1 + (0.07 + (reduced ? 0 : 0.08 * frame.energy)) * frame.blend);
    this.lamps.material.color.lerp(light, reduced ? 1 : damp(0, 1, 1.5, dt));
  }

  city(duty: Duty, upcoming?: IntervalBoard, card?: Farewell, dt=0, reduced=true) {
    this.stereo.update(null,reduced,dt);
    this.tv.city(duty, upcoming, card);
    this.reader.city(duty);
    this.lamps.material.color.copy(this.warm);
  }

  private readonly pointer = new T.Vector2();
  private readonly ray = new T.Raycaster();
  private readonly local = new T.Ray();
  private readonly inverse = new T.Matrix4();
  private readonly point = new T.Vector3();

  // Only the glass beside this seat and its own receiver. Never travel to
  // another row or tap through the back of a hanging television.
  focus(view:SeatRide | undefined,camera:T.PerspectiveCamera,x:number,y:number) {
    if(!view?.inPlace)return;
    const paper=this.pocket.hit(view,camera,x,y);
    if(paper)return paper;
    this.pointer.set(2*x/innerWidth-1,1-2*y/innerHeight);
    this.ray.setFromCamera(this.pointer,camera);
    this.ray.far=3.54;
    const tv=this.ray.intersectObject(this.displays,false)[0];
    if(tv?.instanceId!==undefined&&screens[tv.instanceId]===view.screen)return 'screen' as const;

    const {ray}=this.ray;
    const guest=view.neighbor;
    if(guest){
      guest.face.getWorldPosition(this.point);
      this.point.y+=.068;
      if(ray.distanceSqToPoint(this.point)<.151**2)return 'guest' as const;
      guest.item.getWorldPosition(this.point);
      if(ray.distanceSqToPoint(this.point)<.142**2)return 'detail' as const;
    }
    const side=Math.sign(view.seat.x);
    const r=this.local.copy(ray).applyMatrix4(this.inverse.copy(this.model.body.matrixWorld).invert());
    if(r.direction.x*side<.18)return;
    const t=(1.225*side-r.origin.x)/r.direction.x;
    if(t<0||t>1.1)return;
    const point=r.at(t,this.point);
    if(point.y<1.316||point.y>2.37)return;
    for(const [a,b] of windowBays(side))if(point.z>a+.025&&point.z<b-.025)return 'window' as const;
  }

  hit(camera:T.PerspectiveCamera,x:number,y:number) {
    return this.stereo.hit(camera,x,y,this.panes);
  }

  dispose() {
    this.model.rearLounge(false);
    this.stereo.dispose();
    this.pocket.dispose();
    this.buttons.dispose();
    this.root.removeFromParent();
    this.displays.dispose();
    this.cases.dispose();
    this.lamps.dispose();
    this.lamps.material.dispose();
    this.lamps.geometry.dispose();
    this.image.dispose();
    this.small.dispose();
    this.panel.dispose();
    this.shell.dispose();
    this.rail.dispose();
    this.tv.dispose();
    this.reader.dispose();
  }
}
