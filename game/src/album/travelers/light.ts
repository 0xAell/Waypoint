import {
  Color, LatheGeometry, Mesh, MeshPhongMaterial, ShaderMaterial, SkinnedMesh, Vector2, Vector3, Vector4, type Bone,
} from 'three';
import type { Figure } from '../../passengers/figure';
import type { Part, Moment } from './part';

// Transmission and narrow reflected strips along each shaped vessel.
// The interior and every moving part stay on the knitted skin.
function chimney(drawing: NonNullable<Part['glass']>) {
  const profile = drawing === true ? [
    [.067, -.069], [.072, -.061], [.075, -.041], [.076, -.018], [.076, .044],
    [.074, .062], [.069, .073], [.065, .081],
  ] : drawing.profile;
  const g = new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), 32);
  const shell = new Mesh(g, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 face;
      varying vec3 view;
      varying vec3 vessel;
      void main(){
        vec4 p = modelViewMatrix * vec4(position, 1.);
        view = -p.xyz;
        face = normalMatrix * normal;
        vessel = position;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 face;
      varying vec3 view;
      varying vec3 vessel;
      void main(){
        vec3 eye = normalize(view);
        vec3 n = normalize(face);
        vec3 reflection = reflect(-eye,n);
        float rim = pow(1.-clamp(dot(eye,n), 0., 1.), 2.7);
        float band = 1.-smoothstep(.002,.038,abs(reflection.x-.87));
        band *= .9+.1*sin(39.*vessel.y);
        float ring = 1.-smoothstep(.001,.007,abs(vessel.y-.068));
        float stain = smoothstep(.022,.073,abs(vessel.y));
        gl_FragColor = vec4(mix(vec3(1.,.53,.19),vec3(.92,1.,1.),max(rim,band)),
          min(.68,.033+.45*rim+.21*band+.14*ring+.066*stain));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  shell.name = drawing === true ? 'Hurricane glass' : drawing.name;
  shell.layers.enable(1);
  shell.renderOrder = 2;
  return shell;
}

/** Warm spill from the actual hand prop and cool fill from the receiver.
 * Restrict both to this one painted skin. Extra scene lights would force
 * every bus, street and sky material to recompile whenever someone boards. */
export class Light {
  private readonly source = new Vector4();
  private readonly second = new Vector4(0, 0, 0, 0);
  private readonly window = new Vector3();
  private readonly point = new Vector3();
  private readonly glass?: ReturnType<typeof chimney>[];
  private readonly finish: MeshPhongMaterial;
  private readonly light: Color;
  private readonly other: Color;
  private readonly secondOrigin?: Bone;
  private readonly paint?: (m: Moment) => void;

  constructor(private readonly f: Figure, part: Part) {
    if (part.glass) {
      const model = chimney(part.glass);
      const mounts = part.glass === true ? ['item'] : part.glass.joints ?? ['item'];
      this.glass = mounts.map((joint, index) => {
        const shell = index === 0 ? model : model.clone();
        f.extras[joint].add(shell);
        return shell;
      });
    }
    this.light = new Color(part.lamp ?? '#000000');
    this.other = new Color(part.secondLamp?.[1] ?? '#000000');
    if (part.secondLamp) this.secondOrigin = f.extras[part.secondLamp[0]];
    const skin = f.root.getObjectByProperty('isSkinnedMesh', true) as SkinnedMesh;
    this.paint = part.paint?.(f, skin);
    const original = skin.material as MeshPhongMaterial;
    const finish = this.finish = original.clone();
    finish.customProgramCacheKey = () => 'passenger-light-v2';
    finish.onBeforeCompile = (shader, renderer) => {
      original.onBeforeCompile(shader, renderer);
      shader.uniforms.keepsake = { value: this.source };
      shader.uniforms.sill = { value: this.window };
      shader.uniforms.lampDye = { value: this.light };
      shader.uniforms.secondLamp = { value: this.second };
      shader.uniforms.secondDye = { value: this.other };
      shader.fragmentShader = /* glsl */ `
        uniform vec4 keepsake;
        uniform vec3 sill;
        uniform vec3 lampDye;
        uniform vec4 secondLamp;
        uniform vec3 secondDye;
      ` + shader.fragmentShader.replace('#include <opaque_fragment>', /* glsl */ `
        vec3 reflected = (viewMatrix * vec4(sill, 1.)).xyz + vViewPosition;
        float cool = max(0.,dot(normal,normalize(reflected)));
        vec3 beam = (viewMatrix * vec4(keepsake.xyz, 1.)).xyz + vViewPosition;
        float warm = max(0.,dot(normal,normalize(beam)));
        float intensity = keepsake.w * .142 / (.058 + dot(beam,beam));
        vec3 light = vec3(.81,.89,1.) * (.052 + .22*cool);
        light += lampDye * (.124 + warm) * intensity;
        if (secondLamp.w > 0.) {
          vec3 other = (viewMatrix * vec4(secondLamp.xyz, 1.)).xyz + vViewPosition;
          float facing = max(0.,dot(normal,normalize(other)));
          light += secondDye * (.124 + facing) * secondLamp.w * .142 / (.058 + dot(other,other));
        }
        outgoingLight += diffuseColor.rgb * light;
        #include <opaque_fragment>
      `);
    };
    skin.material = finish;
  }

  step(m: Moment) {
    this.paint?.(m);
    const { f, point, source } = this;
    (f.extras.spark ?? f.extras.item).getWorldPosition(point);
    const gain = .16 + m.strength * (.61 + .21 * m.lift + .094 * m.energy);
    source.set(point.x, point.y, point.z, gain * m.emission);
    if (this.secondOrigin) {
      this.secondOrigin.getWorldPosition(point);
      this.second.set(point.x, point.y, point.z, gain * (m.secondEmission ?? m.emission));
    }
    this.window.set((f.seatSide || -1) * .58, 1.984, -.913).applyMatrix4(f.root.matrixWorld);
  }

  dispose() {
    this.finish.dispose();
    if (this.glass) {
      for (const shell of this.glass) shell.removeFromParent();
      this.glass[0].geometry.dispose();
      this.glass[0].material.dispose();
    }
  }
}
