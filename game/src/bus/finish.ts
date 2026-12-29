import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Rng } from '../core/math';
import { canvasTexture, enamel, softenHeadlights } from '../core/builder';
import { PlanarCapture } from '../world/planarCapture';
import { claret, type Metalwork } from './coachwork';
import { pack } from './packing';
import { WingMirror } from './mirror';
import { streetLit } from './passingLamps';
import { abraded, Scuffs, scuffUniforms } from './scuffs';

const varyings = `
varying vec3 vCoatLocal;
varying vec3 vCoatWorld;
varying vec3 vCoatNormal;
varying vec4 vCoatProject;
#ifdef COACH_PAINT
  varying float vAlloy;
#else
  varying float vWithin;
#endif
`;
const uniforms = `
uniform sampler2D uCoatReflection;
uniform sampler2D uCoatFinish;
uniform vec4 uCoatPlane;
uniform float uCoatWet;
uniform float uCoatEnabled;
uniform float uCoatNight;
`;
const wear = `
vec2 enamelUV = abs(vCoatLocal.x) > 1.15 ? vCoatLocal.zy : vCoatLocal.xy;
enamelUV = vCoatLocal.y > 2.94 ? vCoatLocal.xz : enamelUV;
vec4 grain = texture2D(uCoatFinish, enamelUV * .51);
float spray = 1. - smoothstep(.29, .95, vCoatLocal.y + grain.b * .13);
float water = uCoatWet * grain.g;
#ifdef COACH_PAINT
  float plate = max(0.,vAlloy);
  float gasket = max(0.,-vAlloy);
  vec4 broad = texture2D(uCoatFinish, enamelUV * vec2(.114,.169));
  float y = vCoatLocal.y;
  float rim = abs(vCoatLocal.x);
  // On older enamel the streaks are strongest under the rain channel
  // and waist rail. Dust sits at the feet of the roof fittings too.
  float waist = smoothstep(.85,1.13,y) * (1. - smoothstep(1.12,1.148,y));
  float channel = smoothstep(2.25,2.728,y) * (1. - smoothstep(2.741,2.772,y));
  float drain = smoothstep(2.839,2.962,y) * (1. - smoothstep(.024,.123,abs(rim - .901)));
  float wash = (.18 * waist + .135 * channel + .168 * drain) * (.29 + .52 * grain.b + .47 * broad.b);
  float grime = (wash + spray * (.198 + .26 * grain.b + .31 * broad.b)) * (1. - .63 * plate);
  // Most of the rub-throughs are on sill edges and the older brass.
  float scuff = (1. - grain.a) * (.21 + .39 * plate + .74 * spray) * (1. - gasket);
  float brushing = .976 + .169 * (grain.r - .5) + .068 * (broad.r - .5);
  diffuseColor.rgb *= brushing * (1. - grime * .84);
  diffuseColor.rgb += vec3(.051,.034,.022) * grime;
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.382,.256,.159),scuff);
  float polish = .413 + .094 * (grain.r - .5) + .184 * grime - uCoatWet * .084;
  roughnessFactor = clamp(polish - .097 * plate + .321 * gasket + .148 * scuff, .2, .89);
  metalnessFactor = .078 + .453 * plate - .073 * gasket;
  ${abraded}
#else
  roughnessFactor += .13 * water;
#endif
`;
const shine = `
#ifdef COACH_PAINT
  // A broad sky strip is still visible in the rounded nickel when the
  // side capture is off. Keep the lower hemisphere warm from the road.
  vec3 viewRay = normalize(vViewPosition);
  vec3 ray = transformDirectionByInverseViewMatrix(reflect(-viewRay,normal),viewMatrix);
  float edge = 1. - clamp(dot(viewRay,normal),0.,1.);
  float grazing = edge * edge * edge;
  float band = max(0.,1. - 8. * abs(ray.y - .073));
  float lit = smoothstep(-.09,.48,ray.y);
  vec3 tint = mix(vec3(1.0,.9,.68),vec3(.56,.69,.91),uCoatNight);
  vec3 sky = tint * (.045 + .26 * lit) + vec3(.968,.76,.5) * band * band * .37;
  vec3 alloy = (vec3(.14) + .86 * sqrt(max(diffuseColor.rgb,vec3(0.)))) * sky;
  outgoingLight += alloy * plate * (.485 + .68 * edge) * (.94 + .22 * (grain.b - .5) - .55 * scuff);
  outgoingLight += sky * grazing * (.123 + uCoatWet * .205) * (1. - .82 * gasket);
  outgoingLight += sky * water * (.22 + grazing * .631) * (1. - .82 * gasket);
#endif
float side = dot(vec4(vCoatWorld, 1.), uCoatPlane);
if (uCoatEnabled > .0 && vCoatProject.w > .02 && abs(side) < .26) {
  vec2 uv = .5 * (vCoatProject.xy / vCoatProject.w + 1.);
  vec2 fade = smoothstep(vec2(.0), vec2(.05), min(uv, 1. - uv));
  vec3 facing = normalize(cameraPosition - vCoatWorld);
  float fresnel = pow(1. - min(1., abs(dot(facing, vCoatNormal))), 3.);
  float align = smoothstep(.76, .98, abs(dot(vCoatNormal, uCoatPlane.xyz)));
  float facingMask = fade.x * fade.y * align * uCoatEnabled;
  vec2 ripple = vec2(grain.r - .5, grain.b - .5);
  vec2 at = uv + ripple * (.003 + water * .019);
  vec3 reflected = texture2D(uCoatReflection, at).rgb;
  reflected /= 1. + .23 * reflected;
  #ifdef COACH_PAINT
    vec3 softness = texture2D(uCoatReflection, at + vec2(.0025, .006)).rgb +
      texture2D(uCoatReflection, at - vec2(.0025, .006)).rgb;
    reflected = .53 * reflected + .235 * softness / (1. + .16 * softness);
    float amount = facingMask * (.051 + .15 * fresnel + .046 * uCoatWet + .127 * plate)
      * (1. - spray * .63) * (1. - gasket * .91);
    outgoingLight = mix(outgoingLight, reflected, amount);
  #else
    // Reflection brightens seen glass without obscuring the passengers.
    float amount = (.29 + .48 * fresnel) * facingMask;
    outgoingLight = mix(outgoingLight, reflected * .95, amount);
    diffuseColor.a += amount * .35 + .035 * water;
  #endif
}
#ifndef COACH_PAINT
  // Clear laminated glazing. At a seat, retain only the sheen of real
  // fixtures and the stronger reflection at a grazing angle. Diffuse
  // light on the outside must not turn into a milky wash across a view.
  vec3 sight = normalize(cameraPosition-vCoatWorld);
  float edge = 1.-clamp(abs(dot(sight, vCoatNormal)),0.,1.);
  float edge2 = edge * edge;
  float skim = edge2 * edge2 * edge;
  vec3 glint = totalSpecular/(1.+totalSpecular*.029);
  outgoingLight = mix(outgoingLight, glint + .081*totalDiffuse + .046*totalEmissiveRadiance, vWithin);
  diffuseColor.a *= mix(1.,.283 + .652*skim + .126*water, vWithin);
#endif
`;

function finishMap() {
  const rng = new Rng(1671);
  const tex = canvasTexture(512, 512, (g, w, h) => {
    // Separate noise, beads of water and fine vertical streaks in RGB.
    const pixels = g.createImageData(w, h);
    for (let i = 0; i < w; i++) {
      let run = rng.range(0, 220);
      for (let j = 0; j < h; j++) {
        const k = (i + j * w) * 4;
        if (rng.chance(.025)) run = rng.range(0, 200);
        pixels.data[k] = rng.next() * 255;
        pixels.data[k + 2] = run + rng.range(0, 54);
        pixels.data[k + 3] = 255;
      }
    }
    g.putImageData(pixels, 0, 0);
    for (let k = 0; k < 2200; k++) {
      const size = rng.range(.3, 1.5);
      const x = rng.next() * w, y = rng.next() * h;
      g.fillStyle = '#d6e7a4';
      g.fillRect(x, y, size, size * rng.range(1, 2));
      g.fillStyle = '#173a2c';
      g.fillRect(x, y - .6, size, .8);
    }
    // The alpha channel carries the broken edges of short horizontal
    // scuffs. Each cluster has its own grain and angle of travel.
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 146; i++) {
      g.save();
      g.translate(rng.range(14, w - 14), rng.range(4, h - 4));
      g.rotate(rng.range(-.35, .35));
      for (let j = 0; j < 6; j++) {
        g.globalAlpha = rng.range(.18, .711);
        g.fillRect(rng.range(-8, 8), rng.range(-2, 2), rng.range(.5, 5.5), rng.range(.3, 1.3));
      }
      g.restore();
    }
  }, false);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** One clipped, reduced-resolution view of the street opposite the coach,
 * shared between all the side glass and paint. The light interior and
 * headlamps are excluded with the bus to avoid mirror feedback. */
export class CoachFinish {
  readonly scuffs = new Scuffs();
  readonly wing = new WingMirror();
  readonly curb = new WingMirror(1);
  inCab = false;
  private capture = new PlanarCapture();
  private readonly coat = enamel.clone();
  private panels: THREE.BufferGeometry[] = [];
  private green = false;
  private point = new THREE.Vector3();
  private normal = new THREE.Vector3();
  private options = {
    uCoatImage: { value: this.capture.image },
    uCoatReflection: { value: null as THREE.Texture | null },
    uCoatFinish: { value: finishMap() },
    uCoatPlane: { value: new THREE.Vector4() },
    uCoatWet: { value: 0 },
    uCoatEnabled: { value: 0 },
    uCoatNight: { value: 1 },
  };

  constructor(private readonly carriage = new THREE.Matrix4()) {
    this.decorate(this.coat, true);
  }

  /** Carry surface identity on the vertices. The paint, rubber and plated
   * fixtures stay in a single draw and bend together during an impact. */
  assemble({ paint, metal, dark }: Metalwork) {
    const pieces = [paint.geometry(), metal.geometry(), dark.geometry()];
    const combined = mergeGeometries(pieces, false);
    if (!combined) throw Error('Coach geometry');
    const type = new Int8Array(combined.attributes.position.count);
    type.fill(1, pieces[0].attributes.position.count);
    type.fill(-1, type.length - pieces[2].attributes.position.count);
    combined.setAttribute('alloy', new THREE.BufferAttribute(type, 1));
    for (const g of pieces) g.dispose();
    const mesh = new THREE.Mesh(pack(combined), this.coat);
    this.panels.push(mesh.geometry);
    mesh.name = 'Coach panels and fittings';
    mesh.receiveShadow = mesh.castShadow = true;
    return mesh;
  }

  /** The municipal works repaint only the enamel and its narrow reveals.
   * Match the mixed paint before lighting, leaving all the impact vertices,
   * stop lights, upholstery and burnished metal alone. Door leaves move
   * independently of the shell but come out of the same paint shop. */
  harbourCoat(on: boolean) {
    if (this.green === on) return;
    const tin = (tone: string) => new THREE.Color(tone).toArray().map(Math.fround);
    const palette = [
      [tin(claret), tin('#17776a')],
      [tin('#873127'), tin('#135548')],
      [tin('#8d3127'), tin('#185c50')],
    ];
    for (const {attributes: {color, alloy}} of this.panels) {
      let changed = false;
      for (let i = 0; i < color.count; i++) {
        if (alloy.getX(i) !== 0) continue;
        const red = color.getX(i);
        for (const pair of palette) {
          const from = pair[+this.green];
          if (red !== from[0] || color.getY(i) !== from[1] || color.getZ(i) !== from[2]) continue;
          const rgb = pair[+on];
          color.setXYZ(i, rgb[0], rgb[1], rgb[2]);
          changed = true;
          break;
        }
      }
      if (changed) color.needsUpdate = true;
    }
    this.green = on;
    this.forget();
  }

  lighting(night: number, dt: number) {
    this.wing.advance(dt);
    this.curb.advance(dt);
    this.options.uCoatNight.value = night;
  }

  decorate(mat: THREE.MeshStandardMaterial, paint: boolean) {
    softenHeadlights(mat);
    const standard = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader, renderer) => {
      standard.call(mat, shader, renderer);
      Object.assign(shader.uniforms, this.options);
      if (paint) Object.assign(shader.uniforms, this.scuffs.uniforms);
      else shader.uniforms.uCarriage = { value: this.carriage };
      shader.vertexShader = (paint ? '#define COACH_PAINT\nattribute float alloy;\n' : 'uniform mat4 uCarriage;\n') +
        varyings + 'uniform mat4 uCoatImage;\n' +
        shader.vertexShader.replace('#include <project_vertex>', `
          #include <project_vertex>
          vCoatWorld = (modelMatrix * vec4(transformed, 1.)).xyz;
          vCoatNormal = normalize(mat3(modelMatrix) * normal);
          vCoatLocal = position;
          #ifdef COACH_PAINT
            vAlloy = alloy;
          #else
            // Camera in the common body frame, including moving door lights.
            // Evaluate per view so a mirror, platform shot or outside camera
            // sees the exterior finish even if the player is in a seat.
            vec3 pEye = abs((cameraPosition-uCarriage[3].xyz)*mat3(uCarriage));
            vec3 inside = 1.-smoothstep(vec3(1.19,2.74,5.39),vec3(1.36,3.,5.73),pEye);
            vWithin = inside.x*inside.y*inside.z;
          #endif
          vCoatProject = uCoatImage * vec4(vCoatWorld, 1.);
        `);
      shader.fragmentShader = (paint ? '#define COACH_PAINT\n' + scuffUniforms : '') + varyings + uniforms +
        shader.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + wear)
          .replace('#include <opaque_fragment>', shine + '\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = () => paint ? 'coach-skin' : 'coach-glass';
    if (paint) streetLit(mat, 'coach');
  }

  forget() { this.capture.forget(); this.wing.advance(1); this.curb.advance(1); }

  begin(wet: boolean, reflection = 1) {
    this.wing.prepare(reflection);
    this.curb.prepare(reflection);
    this.options.uCoatWet.value = Number(wet);
    this.options.uCoatEnabled.value = 0;
  }

  private firstLeft=true
  traffic(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera,
    body: THREE.Group,root: THREE.Group, compact:boolean) {
    // Share one capture slot when possible. A fresh turn or first
    // sight of a mirror still renders immediately on either side.
    const a=this.firstLeft?this.wing:this.curb, b=this.firstLeft?this.curb:this.wing
    const used=a.render(renderer,scene,camera,body,root,true,compact)
    const other=b.render(renderer,scene,camera,body,root,true,compact,used)
    if(used&&!other)this.firstLeft=!this.firstLeft
  }

  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera,
    body: THREE.Group, root: THREE.Group, time=NaN) {
    if (this.inCab) {
      this.wing.render(renderer, scene, camera, body, root);
      return;
    }
    const local = body.worldToLocal(this.point.copy(camera.position));
    const exposure = Math.abs(local.x) - 1.26;
    const edge = exposure - Math.max(0, Math.abs(local.z) - 6) * .35;
    if (edge < .28 || Math.abs(local.z) > 19) return;
    const n = this.normal.set(Math.sign(local.x), 0, 0).transformDirection(body.matrixWorld);
    const p = this.point.set(Math.sign(local.x) * 1.25, 1.66, 0).applyMatrix4(body.matrixWorld);
    this.options.uCoatPlane.value.set(n.x, n.y, n.z, -n.dot(p));
    const texture = this.capture.render(renderer, scene, camera, n, p, 414, root, time);
    if (!texture) return;
    this.options.uCoatReflection.value = texture;
    this.options.uCoatEnabled.value = Math.min(1, (edge - .28) * 1.15);
  }
}
