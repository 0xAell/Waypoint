import * as T from 'three';
import { smooth } from '../core/math';

// Only the avenue scene owns these lamps. The same coat, seats and faces
// also appear in the depot, the Long Aisle and several offscreen cameras.
const streets = new WeakMap<T.Scene, PassingLamps>();
const slots = 4;
const points = () => Array.from({ length: slots }, () => new T.Vector3());

export class PassingLamps {
  private readonly poles: T.Vector3[] = [];
  readonly local = points();
  readonly inverse = new T.Matrix4();
  power = 0;
  count = 0;

  constructor(scene: T.Scene) {
    streets.set(scene, this);
  }

  add(x: number, y: number, z: number) {
    this.poles.push(new T.Vector3(x, y, z));
  }

  // The lamp heads on each avenue come in pairs. At most two rows fit
  // within 20 m of the coach. Beyond this, even the nearest
  // bumper is outside the range of the fixture. No timers or random phase.
  follow(body: T.Matrix4, twilight: number, reduced: boolean) {
    this.count = 0;
    this.power = smooth(0.27, 0.94, twilight) * (reduced ? 0.32 : 1);
    if (this.power === 0) return;
    this.inverse.copy(body).invert();
    const x = body.elements[12],
      z = body.elements[14];
    for (const source of this.poles) {
      const dx = x - source.x,
        dz = z - source.z;
      if (dx * dx + dz * dz >= 400) continue;
      this.local[this.count++].copy(source).applyMatrix4(this.inverse);
      if (this.count === slots) break;
    }
  }
}

// Intersect a ray from each lit surface toward the lamp with the
// side or end glazing in carriage coordinates. Soften the rails and
// stiles by the apparent width of the luminaire. Directly overhead the
// roof shades the cabin. Only bounced light should reach the occupants.
const aperture = /* glsl */ `
float throughWindow(vec3 p, vec3 ray) {
  vec2 reach = (vec2(1.225, 5.52) - sign(ray.xz)*p.xz) / max(vec2(.0001),abs(ray.xz));
  float t = max(0.,min(reach.x,reach.y));
  vec3 hit = p + t * ray;
  float blur = .045 + .33*min(1.,t);
  float rail = 1. - smoothstep(.53 - blur,.53 + blur,abs(hit.y - 1.84));
  float edge;
  if(reach.x < reach.y) {
    float z = hit.z;
    // Six panes along the driver's side. Opposite, two and three
    // separated by the exit. Soft light also crosses the door leaves.
    float bay = hit.x < 0. ? (z + 3.22) / 1.50 :
                z > 0. ? (z - 1.53)/1.48 : (z + 3.03)/1.50;
    edge = min(5.17 - abs(z), .676 - abs(fract(bay + .5) - .5)*1.5);
    if(z < -4. && hit.x < 0.) edge = .55 - abs(z + 4.65);
  } else {
    edge = (hit.z < 0. ? 1.13 : .97) - abs(hit.x);
  }
  return rail * smoothstep(-blur,blur,edge);
}
`;

const light = (bodywork: boolean) => /* glsl */ `
uniform vec3 uAvenueLamp[${slots}];
uniform mat4 uAvenueCar;
uniform int uAvenueCount;
uniform float uAvenuePower;
${aperture}
vec3 amberSweep(vec3 eyePoint, vec3 surface, vec3 dye, float sheen) {
  vec3 p = (uAvenueCar * vec4(-eyePoint,1.)).xyz;
  vec3 viewDir = normalize(mat3(uAvenueCar)*eyePoint);
  vec3 n = mat3(uAvenueCar)*surface;
  bool insideCar = ${bodywork ? 'false' : 'abs(p.x)<1.26 && abs(p.z)<5.56 && p.y<2.77 && p.y>.3'};
  vec3 total = vec3(0.);
  for(int i=0;i<${slots};i++){
    if(i>=uAvenueCount) break;
    vec3 ray = uAvenueLamp[i]-p;
    float d2 = dot(ray,ray);
    float fade = 1. - smoothstep(63.,198.,d2);
    if(fade > .0) {
      vec3 l = ray * inversesqrt(max(.0001,d2));
      float opening = insideCar ? throughWindow(p,ray) : 1.;
      float top = max(0.,dot(n,l));
      float broad = .119 + .881*opening;
      vec3 halfway = l+viewDir;
      float polish = clamp(dot(n,halfway)*inversesqrt(max(.0001,dot(halfway,halfway))),0.,1.);
      polish *= polish; polish *= polish; polish *= polish;
      polish *= polish; polish *= polish;
      float power = 59. * fade * max(0.,l.y) / (8.+d2);
      total += power * (dye * (broad * top + .069) + vec3(sheen * opening * polish * top));
    }
  }
  return total * uAvenuePower * vec3(1.,.597,.266);
}
`;

const finishes = {
  coach: '.196 + .29 * plate',
  seats: '.044',
  leather: '.187',
  brass: '.369',
  wheel: '.277',
  wood: '.084',
  rider: '.335 * clamp(vFinish.x,.027,1.)',
};

// One program per existing finish. The lamps stay put as we switch
// between a driver's eye, the raised follow camera and either mirror.
export function streetLit(material: T.Material, finish: keyof typeof finishes) {
  const glint = finishes[finish];
  const uniforms = {
    uAvenueCar: { value: new T.Matrix4() },
    uAvenueLamp: { value: points() },
    uAvenueCount: { value: 0 },
    uAvenuePower: { value: 0 },
  };
  const previous = material.onBeforeCompile;
  const variant = material.customProgramCacheKey() + '/avenue/' + finish;
  material.customProgramCacheKey = () => variant;
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader =
      light(finish === 'coach') +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(uAvenueCount > 0) outgoingLight += amberSweep(vViewPosition, normal, diffuseColor.rgb, ${glint});
      #include <opaque_fragment>`,
      );
  };
  material.onBeforeRender = (_renderer, scene, camera) => {
    const lamps = streets.get(scene);
    uniforms.uAvenueCount.value = lamps?.count ?? 0;
    if (!lamps?.count) return;
    uniforms.uAvenuePower.value = lamps.power;
    uniforms.uAvenueCar.value.multiplyMatrices(lamps.inverse, camera.matrixWorld);
    uniforms.uAvenueLamp.value = lamps.local;
  };
}
