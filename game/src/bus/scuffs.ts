import * as T from 'three';
import { clamp, Rng } from '../core/math';
import type { Surface } from '../world/colliders';
import type { Crease } from './dents';

const transfer: Record<Surface, string> = {
  car: '#bcac98', glass: '#cde2de', masonry: '#d6c0a0', metal: '#b3afa3',
  rail: '#b8ab91', rubber: '#352d27', timber: '#bd8352',
};

export const scuffUniforms = `
  uniform sampler2D uScuffs;
  uniform float uScuffed;
`;
export const abraded = `
if (uScuffed > .5 && y < 1.24 && y > .15) {
  vec3 p = vCoatLocal;
  bool endCap = abs(p.z) > 5.447;
  vec2 panelUV = endCap ? vec2((p.z > 0. ? .75 : .25) + p.x / 5.6, p.y / 2.48)
    : vec2(.5 + p.z / 11.6, (p.x > 0. ? .5 : .75) + p.y / 4.96);
  vec4 hit = texture2D(uScuffs, panelUV);
  float rub = hit.a * (1. - .77 * gasket) * (endCap ? 1. : smoothstep(1.195, 1.211, abs(p.x)));
  if (p.z < -5.447) {
    // The face of the lamp may break away. The socket remains shielded.
    float ring = length(vec2(abs(p.x) - .88, p.y - .8));
    rub *= smoothstep(.164, .188, ring);
  }
  rub *= clamp(.32 + grain.r + .41 * broad.r, .36, 1.);
  diffuseColor.rgb = mix(diffuseColor.rgb, hit.rgb, rub);
  roughnessFactor = mix(roughnessFactor, .62, rub);
  metalnessFactor = mix(metalnessFactor, .21, rub);
  scuff = min(1., scuff + rub);
}
`;

/** Scraped primer, transferred paint and a few bright gouges in the
 * exposed metal. Coordinates and stroke widths here are in metres. */
function scrape(g: CanvasRenderingContext2D, rng: Rng, force: number, along: number, material: Surface) {
  const width = (.13 + force * .28) * along;
  g.save();
  g.rotate(rng.range(-.106, .106));
  g.save();
  g.scale(width * 1.46, .059 + force * .167);
  const stain = g.createRadialGradient(0, 0, .03, 0, 0, 1);
  stain.addColorStop(0, '#2e2119cf');
  stain.addColorStop(.6, '#372a1c57');
  stain.addColorStop(1, '#211e2100');
  g.fillStyle = stain;
  g.globalAlpha = .24 + .57 * force;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
  // Several glancing contacts share one direction. Split each into
  // short irregular strokes so that the edges of the enamel flake away.
  for (let i = 0; i < 4 + force * 8; i++) {
    g.save();
    g.translate(rng.range(-.8, .8) * width, rng.range(-1, 1) * (.015 + .13 * force));
    g.rotate(rng.range(-.039, .039) * (along > 1.3 ? 1 : 5));
    const span = width * rng.range(.116, .472);
    const thick = rng.range(.005, .023);
    for (let n = 0; n < 13; n++) {
      const x = rng.range(-span, span), y = rng.range(-thick, thick);
      const h = rng.range(.0013, n < 5 ? .0107 : .0048);
      const len = n ? span * rng.range(.021, .358) : span * .584;
      g.beginPath();
      g.moveTo(x - len, y);
      g.lineTo(x - len * .13, y - h);
      g.lineTo(x + len * .81, y - h * .72);
      g.lineTo(x + len, y + h * .3);
      g.lineTo(x + len * .3, y + h * .9);
      g.lineTo(x - len * .78, y + h * .37);
      g.closePath();
      g.globalAlpha = rng.range(.46, .94) * (.38 + force * .62);
      g.fillStyle = n < 5 ? '#2f211c' : n > 9 ? '#f9deb2' : transfer[material];
      g.fill();
      if (n === 0) {
        g.strokeStyle = '#523625';
        g.lineWidth = .009;
        g.stroke();
      }
    }
    g.restore();
  }
  g.restore();
}

/** A single lazily allocated texture covers both sides above two end
 * panels. The doors are authored in the closed frame and carry their
 * own marks away with them. No damage mesh floats over the coach. */
export class Scuffs {
  readonly uniforms = {
    uScuffs: { value: null as T.CanvasTexture | null },
    uScuffed: { value: 0 },
  };
  private seed = 94;

  sign(material: T.MeshLambertMaterial) {
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.fragmentShader = scuffUniforms + shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        if (uScuffed > .5) {
          vec2 at = (vMapUv - .5) * vec2(4.45, .663);
          vec2 panelUV = vec2(.5 + at.x / 11.6, .75 + (at.y + .724) / 4.96);
          diffuseColor.a *= 1. - texture2D(uScuffs, panelUV).a;
        }
      `);
    };
    material.customProgramCacheKey = () => 'rubbed-letters';
  }

  mark(load: Crease, surface: Surface) {
    if (!this.uniforms.uScuffs.value) {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 512;
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      this.uniforms.uScuffs.value = map;
    }
    const map = this.uniforms.uScuffs.value;
    const g = (map.image as HTMLCanvasElement).getContext('2d')!;
    const rng = new Rng(this.seed++);
    const height = rng.range(.62, .881);
    const imprint = (end: boolean) => {
      const x = end && load.z > 0 ? 512 : 0, y = end ? 256 : load.x > 0 ? 128 : 0;
      const w = end ? 512 : 1024, h = end ? 256 : 128;
      const offset = end ? clamp(load.x, -1.21, 1.21) : clamp(load.z, -5.405, 5.405);
      g.save();
      g.beginPath();
      g.rect(x + 1, y + 1, w - 2, h - 2);
      g.clip();
      g.translate(x + w / 2, y + h);
      g.scale(w / (end ? 2.8 : 11.6), -h / 1.24);
      g.translate(offset, height);
      scrape(g, rng, load.force, end ? 1 : 1.56, surface);
      g.translate(0, .412 - height);
      scrape(g, rng, load.force * .93, end ? 1.24 : 1.69, surface);
      g.restore();
    };
    if (Math.abs(load.x) > 1.093) imprint(false);
    if (Math.abs(load.z) > 5.26) imprint(true);
    map.needsUpdate = true;
    this.uniforms.uScuffed.value = 1;
  }

  reset() {
    if (!this.uniforms.uScuffed.value) return;
    this.uniforms.uScuffed.value = 0;
    this.seed = 94;
    const canvas = this.uniforms.uScuffs.value!.image as HTMLCanvasElement;
    canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
  }
}
