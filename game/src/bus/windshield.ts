import * as T from 'three';
import { Builder, enamel } from '../core/builder';
import { Rng, clamp, damp } from '../core/math';
import {condensation} from './condensation';
import { pack } from './packing';

export const frontGlass = -5.539;
const height = 1.81;
const stud = { x: .995, y: 1.205 };
const blade = { heel: .153, tip: .946, offset: .072 };
const park = .069, reach = 1.548;
type Point = [number, number, number];
const pin: Point = [Math.PI / 2, 0, 0];

// Coordinates at the spindle. The third component is clearance from the
// pane, so the spring carrier stands proud and the rubber sits flush.
function link(b: Builder, start: Point, end: Point, w0: number, w1: number, depth: number, tone: string) {
  const [x, y, z] = start, dx = end[0] - x, dy = end[1] - y;
  const length = Math.hypot(dx, dy);
  const g = new T.BoxGeometry();
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + .5;
    const side = p.getY(i) * (w0 + u * (w1 - w0)) / length;
    p.setXYZ(i, x + dx * u - dy * side, y + dy * u + dx * side, -(z + (end[2] - z) * u) + depth * p.getZ(i));
  }
  g.computeVertexNormals();
  b.add(g, tone);
  return b;
}

function wiper() {
  const b = new Builder();
  const graphite = '#252832', iron = '#3f4548', rubber = '#171921', chrome = '#8d8980';
  // Gasket, spindle, tapered arm and retaining nut.
  b.cyl(.036, .032, .023, rubber, [0, 0, -.025], pin, 16);
  b.cyl(.027, .026, .022, iron, [0, 0, -.042], pin, 14);
  b.cyl(.022, .021, .021, graphite, [0, 0, -.059], pin, 14);
  b.cyl(.012, .011, .009, chrome, [0, 0, -.071], pin, 6);
  b.cyl(.006, .006, .006, iron, [0, 0, -.076], pin, 10);
  const y = blade.offset, x = .5 * (blade.heel + blade.tip);
  link(b, [0, 0, .059], [.095, .028, .064], .039, .021, .018, graphite);
  b.cyl(.011, .011, .029, iron, [.092, .027, -.064], undefined, 9);
  link(b, [.092, .027, .064], [.427, y, .059], .016, .011, .011, iron);
  link(b, [.092, .033, .064], [.427, y + .004, .059], .003, .002, .012, chrome);
  link(b, [.426, y, .059], [x, y, .051], .011, .01, .009, iron);
  b.box(.046, .023, .024, graphite, [x, y, -.043]);
  b.cyl(.006, .006, .029, chrome, [x, y, -.045], undefined, 8);
  // The two bows distribute the pressure to four shoes. The thin wiping
  // edge is at z = 0 along its entire length, including at full extension.
  const length = blade.tip - blade.heel;
  b.box(length, .005, .011, rubber, [x, y, -.0055]);
  b.box(length - .009, .01, .007, graphite, [x, y, -.013]);
  b.box(length - .012, .002, .004, '#686a69', [x, y + .005, -.014]);
  for (const sign of [-1, 1]) {
    const fulcrum = x + sign * .198;
    link(b, [x, y, .042], [fulcrum, y, .029], .012, .009, .006, iron);
    b.box(.017, .014, .011, graphite, [fulcrum, y, -.029]);
    for (const d of [-1, 1]) {
      const shoe = fulcrum + d * .129;
      link(b, [fulcrum, y, .028], [shoe, y, .017], .009, .007, .005, iron);
      b.box(.014, .013, .009, graphite, [shoe, y, -.016]);
    }
    b.box(.011, .012, .013, rubber, [x + sign * (length / 2 - .006), y, -.009]);
  }
  const mesh = b.mesh(enamel, false);
  pack(mesh.geometry);
  mesh.name = 'Wiper arm and shoe';
  return mesh;
}

// Derive the time since the rubber passed each bead, on either stroke.
// The wiping edge is offset from the spindle, so the angle through a
// point on the pane is its bearing minus asin(offset / radius).
const drops = `
  attribute vec4 anchor;
  attribute vec4 drift;
  varying vec2 vAt;
  varying float vTail;
  varying float vOpacity;
  varying float vCrystal;
  uniform float freeze;
  uniform float seconds;
  uniform float wind;
  uniform float amount;
  uniform vec3 spindle;
  uniform vec4 rebate;
  uniform vec4 sweep;
  uniform vec3 motor;

  float remaining(vec2 point) {
    vec2 radial = vec2(spindle.x - abs(point.x), point.y - spindle.y);
    float r = max(.001,length(radial));
    float along = sqrt(max(0.,r*r - spindle.z*spindle.z));
    float a = atan(radial.y,radial.x) - asin(min(1.,spindle.z/r));
    float path = smoothstep(sweep.x-.003,sweep.x+.003,along)
      * (1.-smoothstep(sweep.y-.003,sweep.y+.003,along))
      * smoothstep(sweep.z-.004,sweep.z+.004,a)
      * (1.-smoothstep(sweep.w-.004,sweep.w+.004,a));
    float crossing = acos(clamp(1. - 2. * (a - sweep.z) / (sweep.w - sweep.z),-1.,1.)) / 6.2831853;
    float phase = motor.x;
    float last = phase < crossing ? phase + crossing + motor.z
      : phase < 1.-crossing ? phase - crossing : phase - 1. + crossing;
    float birth = .069 + drift.w * (2.98 - wind * .75);
    return mix(1., smoothstep(birth,birth+.21,last * motor.y), path);
  }

  void main(){
    float age = fract(drift.x + seconds * drift.y);
    // A flake holds on the cold edges of the pane. Near the heater vents
    // it softens sooner and runs down as a bead. Both obey the same blade.
    float edge = smoothstep(.69,1.,max(abs(anchor.x),abs(anchor.y)*2.));
    float thaw = .15+.18*drift.w+.23*edge;
    vCrystal = freeze*(1.-smoothstep(thaw*.44,thaw,age));
    float travel = smoothstep(max(.27,thaw*freeze),1.,age);
    travel *= travel;
    vec2 p = anchor.xy;
    bool sideWindow = rebate.w == 0.;
    float air = wind * (sideWindow ? -.623 : sign(p.x)*.16);
    p.y -= drift.z * travel;
    p.x += drift.z * travel * (.097 * sin(age * 9. + anchor.x * 17.) + air);
    float fresh = smoothstep(.0,.135,age) * (1. - smoothstep(.77,1.,age));
    float left = sideWindow ? 1. : remaining(p);
    float size = mix(.52,1.,min(fresh,left));
    vec2 radius = anchor.zw * size;
    radius = mix(radius, vec2(radius.x*(1.07+.72*drift.x)),vCrystal);
    float tail = min(drift.z * travel * .79, max(0.,rebate.y + rebate.z - .01 - p.y));
    // Clip to the rounded rebates and the centre mullion.
    vec2 corner = max(vec2(0.),abs(p)-rebate.xy);
    float inside = step(length(corner),rebate.z) * step(rebate.w,abs(p.x));
    vOpacity = inside * amount * fresh * left * (.73 + .27 * drift.x);
    vTail = tail / radius.y;
    vAt = position.xy * 3.;
    vAt.y += vTail * (position.y + .5);
    vec2 offset = radius * vAt;
    offset.x -= min(tail,max(.0,offset.y)) * air;
    if (vOpacity < .002) offset = vec2(0.);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p + offset,0.,1.);
  }
`;

const water = `
  varying vec2 vAt;
  varying float vTail;
  varying float vOpacity;
  varying float vCrystal;
  void main() {
    vec2 p = vAt;
    p.x *= 1. + .18 * clamp(p.y,-1.,1.);
    float w = clamp(.52 * max(length(dFdx(vAt)),length(dFdy(vAt))),.09,1.2);
    float d = length(p);
    float coverage = 1. - smoothstep(1.-w,1.+w,d);
    float tail = smoothstep(.55,1.24,p.y) * (1. - smoothstep(.0,max(.06,vTail),p.y))
      * (1. - smoothstep(.04,.34 + w*.58,abs(p.x)));
    float rim = smoothstep(.31,.95,d);
    float lower = smoothstep(.14,.84,-p.y + .15 * p.x);
    float glint = 1. - smoothstep(.08,.32 + w*.31,length(p-vec2(-.26,.35)));
    vec3 light = mix(vec3(.013,.027,.047),vec3(.713,.845,1.),min(1.,.83*lower+glint+.21*rim));
    float a = coverage * (.142 + .125*rim + .306*lower + .568*glint);
    float core = vCrystal*(1.-smoothstep(.44,1.+.31*w,d));
    light = mix(light,vec3(.63,.766,.91),core);
    a = mix(a,.89,core);
    light = mix(light,vec3(.367,.465,.538),tail);
    gl_FragColor = vec4(light,vOpacity * (a + tail * .128));
  }
`;

function beads(side = false) {
  // Small instanced quads leave the clear part of the pane unshaded.
  const rng = new Rng(side ? 841 : 719);
  const where: number[] = [], drift: number[] = [];
  const count = side ? 461 : 2210;
  const rebate = side ? new T.Vector4(.406, .255, .123, 0) : new T.Vector4(.915, .349, .176, .033);
  for (let i = 0; i < count; i++) {
    const small = i < count * .803;
    const x = rng.range(-1, 1) * (rebate.x + rebate.z);
    const y = rng.range(-1, 1) * (rebate.y + rebate.z);
    const fall = !small && (side || Math.abs(x) > .87 || y > .34 || Math.abs(x) < .16) && rng.chance(.61);
    const r = small ? rng.range(.001, .0027) : rng.range(.0026, .0046);
    where.push(x, y, r, r * rng.range(1.02, fall ? 1.85 : 1.46));
    const run = fall ? rng.range(.033,.148) : small ? rng.range(.0005,.008) : rng.range(.006,.024);
    drift.push(rng.next(), rng.range(.115,.3), run, rng.next());
  }
  // A fine broken line of water collects just outside each blade tip.
  if (!side) for (const d of [-1, 1]) for (let i = 0; i < 91; i++) {
    const a = rng.range(park + .044, reach - .048);
    const tip = blade.tip + rng.range(.004,.017);
    const x = stud.x - tip * Math.cos(a) + blade.offset * Math.sin(a);
    const y = stud.y - height + tip * Math.sin(a) + blade.offset * Math.cos(a);
    const r = rng.range(.0014,.003);
    where.push(d * x, y, r, r * 1.29);
    drift.push(rng.next(), rng.range(.153,.264), rng.range(.001,.006), rng.next());
  }
  const g = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry();
  g.setIndex(quad.index);
  g.setAttribute('position', quad.getAttribute('position'));
  g.setAttribute('anchor', new T.InstancedBufferAttribute(new Float32Array(where), 4));
  g.setAttribute('drift', new T.InstancedBufferAttribute(new Float32Array(drift), 4));
  g.instanceCount = where.length / 4;
  g.boundingSphere = new T.Sphere(new T.Vector3(), side ? .68 : 1.26);
  quad.dispose();
  const film = new T.Mesh(g, new T.ShaderMaterial({
    uniforms: {
      seconds: { value: 0 }, amount: { value: .6 }, wind: { value: 0 }, freeze: { value: 0 },
      spindle: { value: new T.Vector3(stud.x, stud.y - height, blade.offset) },
      rebate: { value: rebate },
      sweep: { value: new T.Vector4(blade.heel, blade.tip, park, reach) },
      motor: { value: new T.Vector3() },
    },
    vertexShader: drops, fragmentShader: water,
    transparent: true, depthWrite: false, side: T.DoubleSide,
  }));
  film.material.forceSinglePass = true;
  if (side) {
    film.name = 'Water on sliding window';
    film.position.set(-1.229, 1.678, -4.65);
    film.rotation.y = Math.PI / 2;
  } else {
    film.name = 'Water on windscreen';
    film.position.set(0, height, frontGlass - .0014);
  }
  film.renderOrder = 6;
  film.userData.glass = true;
  return film;
}

export class Windshield {
  private left = wiper();
  private right = this.left.clone();
  private glass = beads();
  private mist=[condensation(),condensation(true)]
  demister(level:number,boost:number,night:number){
    for(const pane of this.mist){
      const u=pane.material.uniforms
      pane.visible=level>.012
      u.film.value=level
      u.heat.value=boost>.1?1:0
      u.light.value=night
    }
  }
  private window = beads(true);
  private time = 0;
  private phase = 0;
  private stroke = 1.52;
  private dwell = .775;
  // Derivative of the crank angle used by both meshes, in rad/s. The
  // return stroke reverses the rubber edge. A parked motor is silent.
  get sweep(){
    if(this.reduced || this.phase<=0 || this.phase>=1)return 0;
    return (reach-park)*Math.PI*Math.sin(2*Math.PI*this.phase)/this.stroke;
  }
  private wind = 0;
  private film = 0;
  private crystals = 0;
  speed = 0;
  reduced = false;

  constructor(body: T.Group) {
    this.left.position.set(-stud.x, stud.y, frontGlass - .0014);
    this.right.position.set(stud.x, stud.y, frontGlass - .0014);
    this.right.scale.x = -1;
    this.mist[0].position.set(0,height,frontGlass+.009)
    body.add(this.left, this.right, this.glass, this.window,...this.mist);
    this.update(0, false, false);
  }

  // Single dry-cycle test on the stand, independent of Auto's rain
  // sensor. A loose linkage holds the curbside arm at the lower stop.
  inspect(t: number, loose: boolean) {
    const stroke = Math.min(1, t / 1.68);
    const rise = (reach - park) * .5 * (1 - Math.cos(2 * Math.PI * stroke));
    this.left.rotation.z = park + (this.reduced ? 0 : rise);
    this.right.rotation.z = -(park + (this.reduced || loose ? 0 : rise));
    // In reduced motion the travel is read from the linkage alone.
    return this.reduced ? (loose ? park : park+rise) : -this.right.rotation.z;
  }

  update(time: number, rain: boolean, reduced: boolean, setting=1,strength=1,snow=false,blend=false) {
    const active = setting === 1 ? rain : setting > 1;
    const reset = this.time > time;
    const dt = reset ? time : time - this.time;
    this.time = time;
    this.reduced = reduced;
    this.wind = damp(reset ? 0 : this.wind, clamp(this.speed / 79, 0, 1), 2.4, dt);
    if (reset) this.phase = 0;
    let passed = this.phase * this.stroke + dt;
    if (reduced || (!active && (this.phase === 0 || passed >= this.stroke))) {
      // Switching off mid-stroke leaves the crank powered until it parks.
      this.phase = 0;
    } else {
      if (passed >= this.stroke + this.dwell || reset) {
        if (!reset) passed -= this.stroke + this.dwell;
        this.stroke = setting === 3 ? 1.02 : 1.52 - .25 * this.wind;
        this.dwell = setting === 3 ? .025 : setting === 2 ? 3.94 : .775 - .586 * this.wind + 2.14*(1-strength)**2;
        passed %= this.stroke + this.dwell;
      }
      this.phase = passed / this.stroke;
    }
    const a = park + (reach - park) * .5 * (1 - Math.cos(2 * Math.PI * Math.min(this.phase, 1)));
    this.left.rotation.z = a;
    this.right.rotation.z = -a;
    const u = this.glass.material.uniforms;
    u.seconds.value = reduced ? 0 : time;
    // Use road time, not the record playhead. The last sheet of water
    // can drain off the glass while the blade finishes parking.
    const wet=rain ? .41+.59*strength : 0;
    if (blend && !reset && !reduced) {
      this.film += clamp(wet - this.film, -dt * .65, dt * 1.63);
      this.crystals += clamp(Number(snow) - this.crystals, -dt * 1.3, dt * 1.8);
    } else {
      this.film = wet;
      this.crystals = Number(snow);
    }
    u.freeze.value=this.crystals;
    u.amount.value = (reduced ? .28 : .8) * this.film;
    u.wind.value = reduced ? 0 : this.wind;
    u.motor.value.set(reduced ? 1 : !active && this.phase===0 ? 9 : this.phase, this.stroke, this.dwell / this.stroke);
    const side = this.window.material.uniforms;
    side.seconds.value = u.seconds.value;
    side.wind.value = u.wind.value;
    side.amount.value = u.amount.value * .444;
    side.freeze.value=u.freeze.value;
    this.window.visible = this.glass.visible = this.film>.001;
  }
}
