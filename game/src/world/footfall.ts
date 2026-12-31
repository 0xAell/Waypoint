import * as T from 'three';
import { clamp, lerp, smooth, wrapAngle } from '../core/math';
import { joint, sides } from '../passengers/sculpt';
import type { Box } from './colliders';
import { work } from './nightWork';
import type { Route } from './route';
import type { Spaniel } from './spaniel';

const { abs, cos, sin, atan2, floor, min, max, PI, sqrt } = Math;
const down = new T.Vector3(0, -1, 0);
const aim = new T.Vector3(), bend = new T.Vector3(), axis = new T.Vector3();

export interface Site { x: number; y: number; z: number; yaw: number; slope: number }

type Observer = { x: number; z: number };
interface Course {
  // Follow the same curve for the body and both planted boots. Only
  // the centre sample (with direction) may start a passing manoeuvre.
  footing(distance: number, out: Site, observer?: Observer, direction?: number): void;
}

/** Walk on top of the paving slabs. The signed distance from the kerb
 * stays constant even where the lay-by flares. */
export function pavement(route: Route, s: number, edge: number): Site {
  const p = route.at(s);
  const offset = p.hw * Math.sign(edge) + (edge > 0 ? p.bay : 0) + edge;
  const yaw = atan2(-p.tx, -p.tz);
  return { x: p.x - p.tz * offset, y: p.y + .17, z: p.z + p.tx * offset, yaw, slope: 0 };
}

/** A beat on one continuous section of footpath. Redistribute the knots by
 * walking distance. Otherwise feet slide on the outside of a bend. */
export class Beat {
  readonly length: number;
  readonly start: Site;
  readonly end: Site;
  private readonly knots: Site[];
  readonly centre = new T.Vector3();
  readonly radius: number;

  /** A measured section of the park at walking pace. */
  static trail(length: number, point: (s: number) => Site) {
    return new Beat(point, 0, length, 1, 0);
  }

  static strip(length: number) {
    return new Beat((z) => ({ x: 0, y: 0, z: -z, yaw: 0, slope: 0 }), 0, length, 1, 0);
  }

  static street(route: Route, a: number, b: number, edge: number, facing = 0) {
    return new Beat(s => pavement(route,s,edge), a,b,edge,facing);
  }

  /** Landmark coordinates are measured from the building's origin. Local
   * +Z faces out onto the street, so workers behind a counter face +Z. */
  static at(plot: Box, x: number, y: number, z: number, facing = 0) {
    const c = cos(plot.yaw), s = sin(plot.yaw);
    const site = { x:plot.x + c*x + s*z, z:plot.z - s*x + c*z, y, yaw:plot.yaw + PI, slope:0 };
    return new Beat(() => site, 0,0,0,facing);
  }

  private constructor(sample: (s: number) => Site, a: number, b: number, readonly edge: number, facing: number) {
    const first = sample(a);
    this.start = first;
    this.centre.set(first.x, first.y + 1, first.z);
    if (a === b) {
      this.length = this.radius = 0;
      first.yaw += facing;
      this.end = first;
      this.knots = [first];
      return;
    }
    const count = Math.ceil(abs(b - a) * 3);
    const nodes: Site[] = [first], distances = [0];
    let d = 0;
    for (let i = 1; i <= count; i++) {
      const p = sample(lerp(a, b, i / count));
      const prev = nodes[i - 1];
      d += Math.hypot(p.x - prev.x, p.z - prev.z);
      distances.push(d);
      nodes.push(p);
    }
    this.length = d;
    this.end = nodes[count];
    this.centre.lerp(new T.Vector3(this.end.x, this.end.y + 1, this.end.z), .5);
    this.radius = d / 2;
    const knots: Site[] = [];
    for (let i = 0, j = 1; i <= count; i++) {
      const goal = i / count * d;
      while (j < count && distances[j] < goal) j++;
      const f = (goal - distances[j-1]) / (distances[j] - distances[j-1]);
      const p = nodes[j-1], q = nodes[j];
      knots.push({ x: lerp(p.x, q.x, f), y: lerp(p.y, q.y, f), z: lerp(p.z, q.z, f), yaw: 0, slope: 0 });
    }
    for (let i = 0; i <= count; i++) {
      const p = knots[max(0, i-2)], q = knots[min(count, i+2)];
      knots[i].yaw = atan2(p.x - q.x, p.z - q.z);
      knots[i].slope = atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z));
    }
    this.knots = knots;
  }

  read(distance: number, out: Site) {
    const pts = this.knots;
    if (pts.length === 1) return Object.assign(out, pts[0]);
    const u = clamp(distance / this.length, 0, 1) * (pts.length - 1);
    const i = min(floor(u), pts.length - 2);
    const a = pts[i], b = pts[i+1], f = u-i;
    out.x = lerp(a.x, b.x, f);
    out.y = lerp(a.y, b.y, f);
    out.z = lerp(a.z, b.z, f);
    out.yaw = a.yaw + f * wrapAngle(b.yaw - a.yaw);
    out.slope = lerp(a.slope, b.slope, f);
    return out;
  }
}

export type Task = 'rain' | 'case' | 'bag' | 'pack' | 'tea' | 'brew' | 'talk' | 'paper' | 'sweep' | 'porter' | 'bread' |
  'roses' | 'apples' | 'basket' | 'ledger' | 'parcel' | 'mail' | 'dog';
export type Hat = 'knit' | 'peak' | 'bun' | 'curl' | 'beret' | 'hood' | 'baker' | 'brim';
export interface Outfit {
  hat: Hat;
  coat: string;
  trim: string;
  cloth: string;
  skin: string;
  hair: string;
  scale: number;
  width: number;
  beard?: boolean;
  glasses?: boolean;
  apron?: boolean;
  long?: boolean;
  uniform?: boolean;
}

export const upperArm = .302, forearm = .334;
export const thigh = .42, shin = .411, sole = .084;

// Tall walkers keep the handle lower against their ribs to pass beneath
// the shop awnings. The shorter walkers needn't lift it past the chest.
export const umbrellaGrip = (scale: number) => clamp(1.203/scale-.901,.214,.377);

/** Two links to a planted boot or a grip on a tool. The pole vector picks
 * the knee or elbow plane and keeps the outside arm clear of the ribs. */
export function solve(a: T.Bone, b: T.Bone, end: T.Vector3, l: number, r: number, x: number, y: number, z: number) {
  const origin = a.position;
  aim.subVectors(end, origin);
  const d = clamp(aim.length(), abs(l-r) + .0001, l+r - .0001);
  aim.normalize();
  const u = (l*l + d*d - r*r) / (2*d);
  bend.set(x, y, z);
  bend.addScaledVector(aim, -bend.dot(aim)).normalize();
  b.position.copy(origin).addScaledVector(aim, u).addScaledVector(bend, sqrt(max(0, l*l - u*u)));
  a.quaternion.setFromUnitVectors(down, axis.subVectors(b.position, origin).normalize());
  // Carry the upper link's frame through the bend. An independent look-at
  // below the joint can turn the sleeve inside out when the wrist goes up.
  b.quaternion.setFromUnitVectors(axis,bend.subVectors(end,b.position).normalize()).multiply(a.quaternion);
}

const point: Site = { x:0, y:0, z:0, yaw:0, slope:0 };
const hand = new T.Vector3();
const ankle = new T.Vector3();
const target = new T.Vector3();

/** The street figures share the original passengers' joint-local modelling
 * convention. The root isn't in the scene graph. Only the nearby casts need
 * their bone transforms updated, once per tick across all the camera views. */
export class Local {
  readonly root = new T.Bone();
  readonly body = joint(this.root);
  readonly head = joint(this.body, 0, .683, -.019);
  readonly eyes = joint(this.head, 0, .01);
  readonly pupils = joint(this.eyes);
  readonly lips = joint(this.head, 0,-.065,-.109);
  readonly hem = joint(this.body);
  // The end of the proximal bone and start of the next bone stay coincident.
  // Lofting clothes in that shared frame gives continuous cloth over hinges.
  readonly arms = sides.map(side => {
    const upper=joint(this.root);
    return {side,upper,elbow:joint(upper,0,-upperArm),lower:joint(this.root),hand:joint(this.root)};
  });
  readonly legs = sides.map(side => {
    const hip=joint(this.root);
    return {side,thigh:hip,knee:joint(hip,0,-thigh),shin:joint(this.root),boot:joint(this.root),planted:true};
  });
  readonly prop = joint(this.root);
  readonly aux = joint(this.root);
  readonly place: Site = { x:0, y:0, z:0, yaw:0, slope:0 };
  readonly shoulder: number;
  readonly steps: number;
  readonly speed: number;
  readonly period: number;
  private readonly interval: number;
  private readonly wait: number;
  private step = 0;
  private turn = 0;
  private stride = 0;
  private pivot = 0;
  private direction = 1;
  private glance = 0;
  neighbour?: Local;
  partner?: Local;
  travel = 0;
  hidden = false;

  constructor(readonly task: Task, readonly beat: Beat, readonly look: Outfit, readonly seed: number,
    pace?: number, readonly dog?: Spaniel) {
    this.shoulder = .191 * look.width;
    this.speed = pace ?? 1.17 + .19 * sin(seed * 1.97);
    this.steps = max(1, Math.round(beat.length / ((.553 + .034 * this.speed) * look.scale)));
    this.interval = beat.length / this.steps / this.speed;
    this.wait = 3.46 + 1.37 * sin(seed * 4.15);
    this.period = 2 * ((this.steps + 1) * this.interval + this.wait);
  }

  get traverseTime(){return this.interval*(this.steps+1)}
  private move(t: number, course?: Course, eye?: Observer) {
    const { beat, interval, steps, period } = this;
    if (!beat.length) {
      beat.read(0, this.place);
      return;
    }
    const phase = (t + this.seed) % period;
    const h = phase % (period*.5);
    this.direction = phase < period*.5 ? 1 : -1;
    const u = this.step = min(steps+1, h / interval);
    const stop = steps + 1 - u;
    const along = u < 1 ? .5*u*u : stop < 1 ? steps - .5*stop*stop : u - .5;
    const d = along * beat.length / steps;
    this.travel = this.direction > 0 ? d : beat.length - d;
    this.stride = min(1, u, stop);
    if (course) course.footing(this.travel, this.place, eye, this.direction);
    else beat.read(this.travel, this.place);

    // Pause, look, turn in four short steps, pause again. Take the inside
    // foot first so the legs never scissor across one another.
    const rest = h - (steps+1) * interval;
    const progress = this.pivot = clamp((rest - this.wait*.46 + .69) / 1.38, 0, 1);
    const sense = this.dog ? 1 : -this.direction * Math.sign(beat.edge);
    this.turn = sense * PI * smooth(0, 1, progress);
    this.glance = sense * .52 * sin(PI * smooth(.03, 1.43, rest - this.wait*.46 + 1.04));
    this.place.yaw += (this.direction < 0 ? PI : 0) + this.turn;
    this.place.slope *= this.direction * cos(this.turn);
  }

  private feet(course?: Course) {
    const { place, beat, steps, direction: dir, step, stride, pivot, turn } = this;
    const scale = this.look.scale;
    const stepSize = beat.length / steps;
    const hip = this.body.position;
    for (const leg of this.legs) {
      const { side, boot } = leg;
      let rise = 0, pitch = 0, angle = 0;
      if (beat.length) {
        const f = (step + (side > 0 ? 1 : 0)) % 2;
        const base = step - f;
        let d = base * stepSize;
        if (f > 1) {
          const w = f - 1;
          d = lerp(max(0, d), min(beat.length, d + 2 * stepSize), smooth(0,1,w));
          rise = (.062 + .017 * cos(PI*w)) * sin(PI*w) ** 1.25;
          pitch = -.31 * sin(2*PI*w) * sin(PI*w);
        }
        const station = dir > 0 ? d : beat.length - d;
        if (course) course.footing(station, point);
        else beat.read(station, point);
        angle = point.yaw + (dir < 0 ? PI : 0);
        if (pivot) {
          const sense = this.dog ? 1 : -dir * Math.sign(beat.edge);
          const first = side === -sense;
          const k = pivot*4 - (first ? 0 : 1);
          const a = smooth(0,1,k), b = smooth(2,3,k);
          angle += sense * PI * (first ? (a+2*b)/3 : (2*a+b)/3);
          rise = .047 * (sin(PI*a) + sin(PI*b));
        }
        const lateral = side * scale * .102;
        ankle.set(point.x + lateral*cos(angle) - place.x,
          point.y - place.y, point.z - lateral*sin(angle) - place.z);
        boot.position.set(
          (ankle.x * cos(place.yaw) - ankle.z * sin(place.yaw)) / scale,
          ankle.y / scale,
          (ankle.x * sin(place.yaw) + ankle.z * cos(place.yaw)) / scale,
        );
        boot.rotation.set(pitch + point.slope*dir*cos(turn), angle - place.yaw - side*.082, 0, 'YXZ');
      } else {
        boot.position.set(side * (.123 + .017 * sin(this.seed)), 0, side * (.052 + .031*sin(this.seed*1.76)));
        boot.rotation.set(0,-side*.164,0);
      }
      leg.planted = rise < .0001;
      boot.position.y += sole + rise + (pitch < 0 ? -.159 : .071) * pitch;
      const x = boot.position.x - hip.x - side * .094;
      const z = boot.position.z - hip.z;
      const reach = thigh + shin - .002;
      hip.y = min(hip.y, boot.position.y + sqrt(max(.01, reach*reach - x*x - z*z)));
    }
    for (const leg of this.legs) {
      const { side } = leg;
      leg.thigh.position.set(hip.x + side*.094, hip.y, hip.z);
      solve(leg.thigh, leg.shin, leg.boot.position, thigh, shin, side*(.123-.08*stride), 0, -1);
    }
  }

  /** The lips and brim move with both torso and neck. */
  onHead(x: number, y: number, z: number) {
    return target.set(x,y,z).applyQuaternion(this.head.quaternion).add(this.head.position)
      .applyQuaternion(this.body.quaternion).add(this.body.position);
  }

  /** The head turns most of the way. The pupils stay on the target through
   * a small nod and follow a nearby object through the rest of its arc. */
  watch(x: number, y: number, z: number, weight: number) {
    const eye=this.onHead(0,.01,-.089);
    const dx=x-eye.x, dz=z-eye.z;
    const yaw=wrapAngle(atan2(-dx,-dz)-this.body.rotation.y);
    const pitch=atan2(y-eye.y,Math.hypot(dx,dz))-this.body.rotation.x;
    const angle=this.head.rotation, gaze=this.pupils.rotation;
    angle.y=lerp(angle.y,clamp(yaw,-.771,.771),weight);
    angle.x=lerp(angle.x,clamp(pitch,-.528,.328),weight);
    gaze.y=clamp(gaze.y+.164*weight*(yaw-angle.y),-.036,.036);
    gaze.x=clamp(gaze.x+.125*weight*(pitch-angle.x),-.021,.021);
  }

  private listen(time: number, t: number, sip: number) {
    const friend=this.partner;
    if (!friend || friend.hidden) return 0;
    const { x,y,z,yaw }=this.place;
    const dx=friend.beat.start.x-x, dz=friend.beat.start.z-z;
    const scale=this.look.scale;
    const attention=(.794+.113*cos(t*.839))*(1-sip);
    this.watch((dx*cos(yaw)-dz*sin(yaw))/scale,(friend.beat.start.y-y+1.603*friend.look.scale)/scale,
      (dx*sin(yaw)+dz*cos(yaw))/scale,attention);
    if (friend.task!=='talk') return 0;
    const phrase=sin((time+friend.seed)*1.07);
    this.head.rotation.x-=.061*smooth(.578,1,phrase)*sin(t*5.751)*(1-sip);
    return smooth(-.221,-.736,phrase)*(1-sip);
  }

  private poseArms(t: number, swing: number, weight: number, wet: boolean, greeting: number) {
    const { task, body, prop, aux } = this;
    const sip = smooth(.42,.88,sin(t*.74));
    const speaking = smooth(-.37,.85,sin(t*1.07));
    const tea = task === 'tea';
    const umbrella = task === 'rain';
    const carrying = task === 'case' || task === 'porter' || task === 'bag';
    aux.scale.setScalar(!umbrella || !wet ? 1 : 0);
    prop.scale.setScalar(!umbrella || wet ? 1 : 0);
    for (const arm of this.arms) {
      const { side } = arm;
      const a = side * swing;
      const give = .02 * weight;
      const free = hand.set(side * (.236 + .023 * this.look.width), -.139 + .06*a*a, -.051 + a*.184 + give);
      free.applyQuaternion(body.quaternion).add(body.position);
      arm.hand.rotation.set(.13 - .24*a, 0, .043*side);
      if (side === 1 && umbrella) {
        if (wet) {
          const brim=this.look.hat==='brim'||this.look.hat==='peak';
          hand.set(.177+.01*weight,body.position.y+umbrellaGrip(this.look.scale),(brim?-.335:-.255)+.014*swing);
          prop.position.copy(hand);
          prop.rotation.set(.08+.014*sin(t*1.45), .07*weight, .091+.019*swing);
          arm.hand.rotation.copy(prop.rotation);
        } else {
          hand.set(.306,body.position.y-.088,-.153+.052*swing);
          aux.position.copy(hand);
          aux.rotation.set(-.127+.092*swing,0,.023*weight);
          arm.hand.rotation.copy(aux.rotation);
        }
      } else if (side === -1 && carrying) {
        hand.set(-.32, body.position.y-.111+.012*swing*swing, -.016 - .077*swing);
        prop.position.copy(hand);
        prop.rotation.set(-.079*swing, .033*weight, .028);
        arm.hand.rotation.copy(prop.rotation);
      } else if (side === 1 && tea) {
        prop.rotation.set(.397*sip, 0, .047*(1-sip));
        const rim = this.onHead(0,-.065,-.115);
        axis.set(0,.083,.049).applyQuaternion(prop.quaternion);
        hand.set(.165,body.position.y+.244,-.328).lerp(rim.sub(axis),sip);
        prop.position.copy(hand);
        arm.hand.rotation.copy(prop.rotation);
      } else if (side === -1 && (tea || task === 'talk')) {
        const gesture = speaking * (.73+.23*sin(t*4));
        hand.set(-.183-.033*gesture,body.position.y+.063+.24*gesture,-.177-.225*gesture);
        arm.hand.rotation.set(.91+.62*gesture,.18,.21);
      }
      arm.hand.position.copy(hand);
    }
    work(this, t, swing, weight);
    if(greeting && task==='pack') {
      const side=Math.sign(greeting);
      const wave=this.arms[side>0?1:0].hand;
      wave.position.lerp(target.set(side*(.379+.062*sin(9*t)),body.position.y+.573,-.192),abs(greeting));
      wave.rotation.x += 2.69*abs(greeting);
      wave.rotation.z -= .346*sin(9*t)*greeting;
    }
    for (const { side, upper, lower, hand } of this.arms) {
      upper.position.set(side*this.shoulder, .459, .003).applyQuaternion(body.quaternion).add(body.position);
      solve(upper, lower, hand.position, upperArm, forearm, side*.351, -1, .304);
    }
  }

  /** A porter catches the driver's eye, a reader looks over the page.
   * Let the glance go naturally as the cab passes behind. */
  private notice(bus: Box, t: number) {
    const dx = bus.x - .849*bus.hz*sin(bus.yaw) - this.place.x;
    const dz = bus.z - .849*bus.hz*cos(bus.yaw) - this.place.z;
    const d2 = dx*dx + dz*dz;
    if (d2 >= 21*21) return;
    const yaw = wrapAngle(atan2(-dx,-dz)-this.place.yaw);
    const when = this.task==='porter' ? .847 : this.task==='paper'
      ? smooth(-.131,-.893,sin(t*.827)) : smooth(.052,.784,sin(t*.846));
    const turn = when*smooth(21,9,sqrt(d2))*smooth(2.61,1.532,abs(yaw));
    this.head.rotation.y += turn * clamp(yaw,-.732,.732);
    this.head.rotation.x += turn * .067;
    this.body.rotation.y += turn * clamp(yaw,-.142,.142);
  }

  pose(time: number, wet: boolean, reduced: boolean, bus?: Box, strideTime=time, course?: Course, eye?: Observer) {
    const t = this.seed + (reduced ? 0 : time);
    this.move(strideTime, course, eye);
    const { step, stride, place, body } = this;
    this.root.position.set(place.x, place.y, place.z);
    this.root.rotation.y = place.yaw;
    this.root.scale.setScalar(this.look.scale);
    const swing = stride * sin((step-.52)*PI);
    const breath = sin(2.02*t);
    const weight = sin(.87*t) * cos(.354*t);
    const idle = 1 - stride;
    const talk = this.task === 'talk' || this.task === 'porter';
    const nod = talk ? smooth(.43,1,cos(1.07*t)) * sin(6.2*t) : 0;
    const sip = this.task === 'tea' ? smooth(.42,.88,sin(t*.74)) : 0;
    body.position.set(.029*(idle*weight + stride*sin(step*PI)), .901 + .003*breath*idle - .013*stride*(1+cos(2*PI*step)), .005*weight);
    this.feet(course);
    body.rotation.set(-.042-.026*stride+.007*breath, .089*swing+.121*weight*idle, -.015*weight, 'YXZ');
    this.head.rotation.set(-.028 + .046*nod + .074*sip + .025*breath, this.glance + .097*weight + .118*idle*sin(t*.69), .033*sin(.74*t));
    this.pupils.rotation.set(.004*sin(.563*t),.007*clamp(8*sin(.803*t),-1,1),0);
    const reply=this.partner ? this.listen(reduced?0:time,t,sip) : 0;
    if (bus && !reduced && !this.beat.length && (this.task==='rain'||this.task==='porter'||this.task==='paper')) this.notice(bus,t);
    let greeting=0;
    const other=this.neighbour;
    if(other && !reduced && !other.hidden) {
      // Evaluate at the same instant regardless of which batch updates first.
      other.move(time);
      const dx=other.place.x-place.x, dz=other.place.z-place.z;
      const ahead=-dx*sin(place.yaw)-dz*cos(place.yaw);
      const side=dx*cos(place.yaw)-dz*sin(place.yaw);
      greeting = smooth(4.9,2.18,ahead)*smooth(-1.01,.75,ahead)
        *smooth(-.33,-.96,cos(place.yaw-other.place.yaw));
      this.head.rotation.y -= clamp(side,-1,1)*.622*greeting;
      this.head.rotation.x -= .156*sin(greeting*PI)*Number(this.task==='basket');
      body.rotation.y -= clamp(side,-1,1)*.107*greeting;
      greeting*=Math.sign(side);
    }
    const blink = reduced ? 0 : smooth(.991,.999,cos(t*(1.312+.13*sin(this.seed))+.45*sin(.85*t)));
    this.eyes.scale.y = 1 - .954*blink;
    let speaking=this.task==='talk'||this.task==='bread' ? smooth(.24,.87,sin(t*1.07)) : reply;
    if (this.task==='apples' || this.task==='basket' && !this.beat.length) {
      const u=(t-this.seed+1.14)%6.71;
      speaking=this.task==='apples' ? smooth(.449,1.018,u)*smooth(2.867,2.33,u)
        : smooth(3.067,3.627,u)*smooth(5.088,4.631,u);
    }
    const open=reduced ? 0 : speaking*abs(sin(t*8.7)+.23*sin(t*11.7));
    this.lips.scale.y=1+1.351*open;
    this.lips.position.y=-.065-.002*open;
    this.hem.scale.set(1+.025*stride,1,1+(.069 + .19*abs(swing))*stride);
    this.hem.rotation.y = -.77*body.rotation.y;
    this.poseArms(t, swing, weight, wet, greeting);
    this.root.updateMatrixWorld(true);
    this.dog?.pose(this,t,this.direction,this.turn,wet);
  }
}
