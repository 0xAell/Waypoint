import * as T from 'three';
import { SideFare } from './taxiFare';
import { openCab, partDoor } from './taxiDoor';
import type { Springs } from './runningGear';
import { TownCars, hired } from './townCar';
import { streetCar } from './sheetmetal';
import { PAINTS, distantCar } from '../world/coachwork';
import { carPaint, tyreContact } from '../world/fleetFinish';
import { Rng } from '../core/math';
import type { Kind, CarState } from './flow';

const paints = PAINTS.map((s) => new T.Color(s));
const limit = 90;
type Mesh = T.InstancedMesh<T.BufferGeometry, T.Material>;

/** Unbroken cars share geometry. Change only the painted panels, registration
 * swatch and the sign on a van. Glass and chrome retain the same response as
 * the fully deformable model that takes over at an impact. */
function enamel(weather: { value: T.Vector2 }) {
  const original = carPaint();
  const mat = original.clone();
  mat.onBeforeCompile = (shader, renderer) => {
    original.onBeforeCompile(shader, renderer);
    shader.uniforms.streetWeather = weather;
    // Broad, view-dependent sky and road highlights without another
    // camera pass for every moving car. Keep the salt line below the sills.
    shader.fragmentShader =
      'uniform vec2 streetWeather; varying float fleetCoat; varying vec3 fleetLocal;\n' +
      shader.fragmentShader.replace(
        'float peak = max(max(outgoingLight.r',
        `
        if (fleetCoat>.5) {
          vec3 eye=normalize(vViewPosition);
          vec3 reflected=transformDirectionByInverseViewMatrix(reflect(-eye,normal),viewMatrix);
          float high=smoothstep(-.085,.615,reflected.y);
          float glancing=1.-min(1.,abs(dot(normal,eye)));
          float shine=glancing*glancing*glancing;
          float horizon=max(0.,1.-8.4*abs(reflected.y-.13));
          float dark=streetWeather.x,rain=streetWeather.y;
          float grime=1.-smoothstep(.21,.596,fleetLocal.y+.014*sin(fleetLocal.z*17.));
          float warm=pow(max(0.,dot(normalize(vec3(-.62,.64,.528)),reflected)),16.);
          vec3 day=mix(vec3(.093,.068,.045),vec3(.292,.467,.613),high);
          vec3 sky=mix(day,vec3(.031,.058,.081)*high,dark);
          sky+=vec3(1.,.756,.443)*(horizon*.297+warm*.44*(1.-dark));
          outgoingLight*=1.-.21*grime;
          outgoingLight+=sky*(.059+.28*shine+.094*rain)*(.86-.474*grime);
          outgoingLight+=grime*vec3(.016,.012,.007)*(1.-dark);
        }
        float peak = max(max(outgoingLight.r`,
      );
    shader.vertexShader =
      `
    attribute vec4 motorTag;
    attribute float motorPanel;
    varying float fleetCoat;
    varying vec3 fleetLocal;
   ` +
      shader.vertexShader
        .replace(
          '#include <uv_vertex>',
          `
    #include <uv_vertex>
    #ifdef USE_MAP
     float plate=mod(motorTag.w,40.);
     if(motorPanel==2.) vMapUv+=vec2(mod(plate,5.)*156.,-floor(plate*.2)*44.)/1024.;
     if(motorPanel==3.){
       float job=mod(plate,3.);
       vec2 uv=vMapUv*vec2(1024.,-1024.)+vec2(0.,1024.);
       if(job>0.){
         vec2 p=(uv-vec2(275.,451.))/vec2(474.,202.);
         vec2 q=p*vec2(218.,95.)+vec2(795.,(job<2.?674.:788.));
         vMapUv=vec2(q.x,1024.-q.y)/1024.;
       }
     }
    #endif
   `,
        )
        .replace(
          '#include <color_vertex>',
          `
     #include <color_vertex>
     fleetLocal=position;
     fleetCoat=(motorPanel==1.||motorPanel==5.)?1.:0.;
     if(motorPanel==1.) vColor.xyz=motorTag.xyz;
     if(motorPanel==4.&&motorTag.w>=40.)vColor.xyz*=vec3(.26,.25,.213);
   `,
        );
  };
  mat.customProgramCacheKey = () => 'fifth-fleet-paint-1';
  return mat;
}
function lamps() {
  const mat = new T.MeshBasicMaterial({ vertexColors: true });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec4 motorTag;\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        `
    #include <color_vertex>
    if(color.r>.84 && color.g>.19 && color.g<.36 && color.b<.045) {
      vColor.xyz*=sign(position.x)==motorTag.y?vec3(4.5,3.75,1.35):vec3(.18);
    }else if(position.z>1.45){
      vColor.xyz*=motorTag.x;
    }else if(position.z< -1.45) vColor.xyz*=motorTag.z;
   `,
      );
  };
  mat.customProgramCacheKey = () => 'fifth-fleet-lights-2';
  return mat;
}
function shared(g: T.BufferGeometry, m: T.Material, name: string) {
  const tag = new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4).setUsage(T.DynamicDrawUsage);
  g.setAttribute('motorTag', tag);
  const o = new T.InstancedMesh(g, m, limit);
  o.name = name;
  o.count = 0;
  o.frustumCulled = false;
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return o;
}

function shell(g: T.BufferGeometry, m: T.Material, kind: Kind) {
  const { color, uv } = g.attributes;
  const red = paints[0],
    taxiPaint = new T.Color('#eda527');
  const part = new Uint8Array(color.count);
  for (let i = 0; i < part.length; i++) {
    const x = uv.getX(i) * 1024,
      y = (1 - uv.getY(i)) * 1024;
    if (kind === 'taxi' && x > 768 && y > 448 && y < 535) part[i] = 4;
    else if (
      kind === 'taxi' &&
      Math.abs(color.getX(i) - taxiPaint.r) < 0.00004 &&
      Math.abs(color.getY(i) - taxiPaint.g) < 0.00004
    )
      part[i] = 5;
    else if (y > 666 && y < 710 && x < 156) part[i] = 2;
    else if (x > 272 && x < 752 && y > 448 && y < 656) part[i] = 3;
    else if (
      kind !== 'taxi' &&
      Math.abs(color.getX(i) - red.r) + Math.abs(color.getY(i) - red.g) + Math.abs(color.getZ(i) - red.b) < 0.00001
    )
      part[i] = 1;
  }
  g.setAttribute('motorPanel', new T.BufferAttribute(part, 1));
  const o = shared(g, m, kind + ' · body');
  o.castShadow = o.receiveShadow = true;
  return o;
}

export class Motorpool {
  readonly cabs: TownCars;
  readonly hail: SideFare;
  readonly shells = {} as Record<Kind, Mesh>;
  readonly far = {} as Record<Kind, Mesh>;
  readonly lamps = {} as Record<Kind, Mesh>;
  readonly contact: Mesh;
  readonly door!: Mesh;
  private readonly doorGlass!: Mesh;
  readonly beams: Mesh;
  private readonly all: Mesh[] = [];
  private readonly shadeLift = new T.Matrix4().makeTranslation(0, 0.04, 0);
  private readonly lightLift = new T.Matrix4().makeTranslation(0, 0.086, -4.62);
  private readonly basis = new T.Matrix4();
  private readonly pose = new T.Object3D();
  private night = 0;
  private weather = { value: new T.Vector2() };
  constructor(root: T.Group, shadow: T.BufferGeometry, shade: T.Material, pool: T.BufferGeometry, light: T.Material) {
    this.cabs = new TownCars(root);
    this.hail = new SideFare(root);
    const rng = new Rng(84355),
      coat = enamel(this.weather),
      glow = lamps();
    for (const kind of ['car', 'taxi', 'van'] as const) {
      const { b, l } = streetCar(rng, kind, 0, true);
      let body = b.geometry();
      if (kind === 'taxi') {
        const cut = partDoor(body, true);
        body = cut.body;
        this.doorGlass = this.cabs.installDoor(cut.leaf);
        this.door = shell(cut.leaf, coat, kind);
        this.door.name = 'Taxi · rear door';
        this.all.push(this.door);
      }
      this.cabs.install(kind, body);
      this.shells[kind] = shell(body, coat, kind);
      this.lamps[kind] = shared(l.geometry(), glow, kind + ' · lamps');
      const far = (this.far[kind] = shell(distantCar(rng, kind), coat, kind));
      far.name = kind + ' · distant';
      this.all.push(this.shells[kind], this.lamps[kind], far);
    }
    this.contact = shared(shadow, shade, 'Traffic · tyre contact');
    tyreContact(this.contact);
    this.beams = shared(pool, light, 'Traffic · dipped beams');
    this.all.push(this.contact, this.beams);
    root.add(...this.all);
  }
  begin(night: number, rain = false) {
    this.weather.value.set(night, rain ? 1 : 0);
    this.night = night;
    this.cabs.begin(night);
    this.hail.begin();
    for (const m of this.all) m.count = 0;
  }
  put(c: CarState, height: number, grade: number, time: number, range: number, springs?: Springs) {
    const close = range < 57 * 57;
    const o = (close ? this.shells : this.far)[c.kind],
      light = this.lamps[c.kind];
    const i = o.count++,
      tag = c.badge ?? 0,
      paint = paints[tag % paints.length];
    const instance = this.pose;
    instance.position.set(c.x, height + (springs?.rise ?? 0), c.z);
    instance.rotation.set(grade + (springs?.pitch ?? 0), c.yaw, springs?.heel ?? 0, 'YXZ');
    instance.updateMatrix();
    const basis = instance.matrix;
    if (close) this.cabs.put(c, basis, time, c.trip ? this.hail.pose(c.trip, time, range) : false);
    o.setMatrixAt(i, basis);
    o.geometry.attributes.motorTag.setXYZW(i, paint.r, paint.g, paint.b, tag + (hired(c) ? 40 : 0));
    if (close && c.kind === 'taxi') {
      const j = this.door.count++;
      const move = openCab(this.basis, basis, c);
      this.door.setMatrixAt(j, move);
      this.doorGlass.setMatrixAt(this.doorGlass.count++, move);
      this.door.geometry.attributes.motorTag.setXYZW(j, paint.r, paint.g, paint.b, tag);
    }
    const li = light.count++;
    light.setMatrixAt(li, basis);
    const on = !!c.speed,
      turn = on && c.indicating && (time * 1.48 + tag * 0.722) % 1 < 0.5 ? c.indicating : 0;
    light.geometry.attributes.motorTag.setXYZW(
      li,
      on ? (c.braking ? 2.25 : 0.82) : 0.064,
      turn,
      on ? 0.63 + this.night * 0.54 : 0.08,
      0,
    );
    if (range < 119 * 119) {
      this.contact.setMatrixAt(this.contact.count++, this.basis.multiplyMatrices(basis, this.shadeLift));
      if (on && this.night > 0.02)
        this.beams.setMatrixAt(this.beams.count++, this.basis.multiplyMatrices(basis, this.lightLift));
    }
    return close;
  }
  finish(eye?: { x: number; z: number }, time = 0) {
    this.cabs.finish();
    this.hail.finish(eye, time);
    for (const m of this.all) {
      m.visible = !!m.count;
      if (!m.count) continue;
      const a = m.instanceMatrix;
      a.clearUpdateRanges();
      a.addUpdateRange(0, m.count * 16);
      a.needsUpdate = true;
      m.geometry.attributes.motorTag.needsUpdate = true;
    }
  }
}
