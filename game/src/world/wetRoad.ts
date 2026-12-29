import * as THREE from 'three';
import { lampSpread } from '../core/pigment';
import { PlanarCapture } from './planarCapture';
import type { Route } from './route';

const vertex = `
attribute vec3 lane;
varying vec3 vRoad;
varying vec3 vLane;
varying vec4 vImage;
uniform mat4 uImage;
`;
const fragment = `
varying vec3 vRoad;
varying vec3 vLane;
varying vec4 vImage;
uniform sampler2D uGlaze;
uniform float uWet;
uniform float uMirror;
uniform vec4 uPlane;
uniform float uSeconds;
`;

// A thin wet film has long blurred highlights. The deepest puddles are
// smoother than the surrounding aggregate. Use view-space vertical taps
// so a window or headlamp can streak towards the driver on both bends.
const sheen = `
// Grazing headlamp highlights can be hundreds of times brighter than
// the adjacent paint. Roll off that narrow peak before mixing the
// reflected street, so the puddles keep their surface and direction.
float peak = max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
float high = max(0.,peak - .37);
outgoingLight *= min(1., (.37 + high / (1. + .867 * high)) / max(.001,peak));
if (uMirror > 0. && vImage.w > 0.) {
  vec2 uv = .5 * (vImage.xy / vImage.w + 1.);
  vec3 toEye = cameraPosition - vRoad;
  float dist = length(toEye);
  float fall = 1. - smoothstep(24., 95., dist);
  fall *= 1. - smoothstep(.13, 1.35, abs(dot(vec4(vRoad,1.), uPlane)));
  vec2 edges = smoothstep(vec2(0.), vec2(.068), min(uv, 1. - uv));
  float facing = clamp(dot(normalize(toEye), uPlane.xyz), 0., 1.);
  float fresnel = .26 + .69 * pow(1. - facing, 3.);
  float smoothWater = 1. - smoothstep(.33, .75, roadGrain);
  float grit = texture2D(map, vMapUv * 1.47).g * 13.5 - .6;
  vec2 warp = texture2D(roughnessMap, vRoughnessMapUv * 12.).rg - .46;
  vec2 flow = texture2D(roughnessMap, vRoughnessMapUv * 3.5 + vec2(0., .015 * uSeconds)).rg - .42;
  float blur = (1. - .75 * smoothWater) * (.016 + .021 * fresnel);
  uv += vec2((warp.x + grit * .22) * .32, flow.x * .9 + grit + warp.y * .38) * blur;
  vec2 delta = vec2(.0006, 1.25 * blur);
  vec3 refl = texture2D(uGlaze, uv).rgb * .32;
  refl += .22 * (texture2D(uGlaze, uv + delta * .42).rgb + texture2D(uGlaze, uv - delta * .42).rgb);
  refl += .12 * (texture2D(uGlaze, uv + delta).rgb + texture2D(uGlaze, uv - delta).rgb);
  float amount = uMirror * edges.x * edges.y * fall * fresnel;
  amount *= (.19 + .51 * smoothWater) * (.8 + grit * .22);
  // Protect the ground detail below intense light sources.
  refl = refl / (1. + .22 * refl);
  outgoingLight = mix(outgoingLight, refl, clamp(amount, 0., .68));
}
`;

/** Single half-resolution render of the grade beneath the bus. Partial
 * coverage on crests is faded out rather than projecting through a hill. */
export class WetRoad {
  private capture = new PlanarCapture();
  private uniforms = {
    uImage: { value: this.capture.image },
    uGlaze: { value: null as THREE.Texture | null },
    uPlane: { value: new THREE.Vector4() },
    uWet: { value: 0 },
    uMirror: { value: 0 },
    uSeconds: { value: 0 },
  };
  private surface!: THREE.Mesh;
  private point = new THREE.Vector3();
  private normal = new THREE.Vector3();

  attach(mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>) {
    this.surface = mesh;
    mesh.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = vertex + shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        vLane = lane;
        vRoad = (modelMatrix * vec4(transformed, 1.)).xyz;
        vImage = uImage * vec4(vRoad, 1.);
      `);
      const lights = lampSpread(92);
      shader.fragmentShader = fragment + shader.fragmentShader
        .replace('#include <lights_pars_begin>', lights)
        .replace('#include <aomap_fragment>', `
          #include <aomap_fragment>
          vec3 gleam = reflectedLight.directSpecular;
          reflectedLight.directSpecular /= 1. + max(max(gleam.r,gleam.g),gleam.b) * 1.44;
        `)
        .replace('#include <roughnessmap_fragment>', `
          #include <roughnessmap_fragment>
          float grain = roughnessFactor;
          float drift = texture2D(roughnessMap,vRoughnessMapUv*2.57).r - .47;
          float toGutter = min(vLane.y,vLane.z);
          float edge = 1. - smoothstep(.05, .74, toGutter + drift*.37);
          float lat = abs(vLane.x) + .07*drift;
          float rut = abs(abs(mod(lat,4.2)-2.1)-.95);
          float track = 1. - smoothstep(.02,.46,rut);
          // The gutter darkens where water settles. The dry shoulder
          // retains fine umber dust and the tyre track polishes to slate.
          float roadGrain = clamp(grain + .24*drift - .116*track - .23*edge,.12,.93);
          roughnessFactor = mix(.654 + roadGrain * .29, .235 + roadGrain * .56, uWet);
          vec3 fines=mix(vec3(.091,.009,-.087),vec3(-.072,-.016,.011),uWet);
          vec3 polish=vec3(.193,.167,.129)*track;
          diffuseColor.rgb *= mix(1.56, .97, uWet) * (.991 + .381*drift - polish - (.371-fines)*edge);
        `)
        .replace('#include <opaque_fragment>', sheen + '\n#include <opaque_fragment>');
    };
    mesh.material.customProgramCacheKey = () => 'waypoint-road-film-4';
  }

  // The road under the rear camera cannot sample a reflection captured
  // from the opposite direction. Keep local wet highlights in that pass.
  withoutReflection(render: () => void) {
    const mirror = this.uniforms.uMirror;
    const saved = mirror.value;
    mirror.value = 0;
    try { render(); } finally { mirror.value = saved; }
  }

  forget() { this.capture.forget(); }

  get reflected() { return this.uniforms.uMirror.value > 0; }

  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, eye: THREE.PerspectiveCamera,
    route: Route, s: number, wet: number, time: number, enable: boolean, small: boolean) {
    const u = this.uniforms;
    u.uWet.value = wet;
    u.uSeconds.value = time;
    u.uMirror.value = 0;
    u.uGlaze.value = null;
    if (!enable || wet < .15) {
      this.capture.forget();
      return;
    }
    const p = route.at(s);
    const grade = (route.at(s + 6).y - route.at(s - 6).y) / 12;
    const n = this.normal.set(-p.tx * grade, 1, -p.tz * grade).normalize();
    const level = this.point.set(p.x, p.y + .022, p.z);
    u.uPlane.value.set(n.x, n.y, n.z, -n.dot(level));
    const image = this.capture.render(renderer, scene, eye, n, level, small ? 440 : 790, this.surface, time);
    if (!image) return;
    u.uGlaze.value = image;
    u.uMirror.value = Math.min(1, wet * 1.6);
  }
}
