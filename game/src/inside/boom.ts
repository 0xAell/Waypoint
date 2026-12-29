import type { Material, Object3D, Vector3 } from 'three';
import { clamp, lerp, smooth } from '../core/math';
import type { Spot } from '../story/route';

const { abs, max, min, sin, cos, hypot, atan2, atan, tan, sign } = Math;
type Walker = Spot & { y: number };
type Local = { body: { root: Object3D }; h: number };
const quarter = Math.PI / 180;

/**
 * Reserve space for the player's feet even with the boom shortened. At a
 * wall there is room above Pip but none behind him. Swing the boom up on
 * an arc, then derive the aim from the desired floor line on the screen.
 * Keep yaw under the player's control throughout.
 */
export function quayView(
  cam: Vector3,
  aim: Vector3,
  p: Walker,
  cast: Local[],
  yaw: number,
  pitch: number,
  narrow: boolean,
) {
  const ux = sin(yaw),
    uz = cos(yaw);
  const raised = min(1.86, p.y * 0.616);
  const angle = clamp(0.275 + pitch, -0.35, 0.851);
  const length = narrow ? 6.31 : 4.731;
  const norm = length * cos(angle);
  // Round off the pivot near a hard corner. A division by the
  // heading alone would change the arm by metres in one frame as
  // the view crosses parallel to a wall.
  const reach = (room: number, dot: number) => {
    const d = clamp(room / norm, 0, 1);
    if (d >= 1 || dot < -0.439) return norm;
    const turn = smooth(-0.439, 0.145, dot);
    const clearance = max(0.282, dot);
    return norm * lerp(1, min(1, d / clearance), turn);
  };
  const maxBack = min(
    reach(13.103 - p.x, ux),
    reach(13.103 + p.x, -ux),
    reach(61.501 + p.z, -uz),
    reach(7.384 - p.z, uz),
    (13.103 - sign(ux) * p.x) / (abs(ux) + 0.00001),
    (61.501 + p.z) / (max(0, -uz) + 0.00001),
    (7.384 - p.z) / (max(0, uz) + 0.00001),
  );
  const back = clamp(maxBack, 0.047, norm);
  const squeeze = smooth(1, 0.157, back / norm);
  // If someone will cross the sightline, look slightly over their
  // shoulder. Limit the crane move so a close pass never whips the lens.
  let lift = 0;
  for (const o of cast) {
    const x = o.body.root.position.x - p.x,
      z = o.body.root.position.z - p.z;
    const along = x * ux + z * uz;
    if (along < 0.13 || along > back + 1.393) continue;
    const across = abs(x * uz - z * ux);
    const take = smooth(1.578, 0.523, across) * smooth(0.24, 1.15, along) * smooth(back + 1.246, back - 0.472, along);
    const high = o.h + 0.212 - raised;
    const need = clamp(((high - 0.623) * back) / max(1, along - 0.318) + 0.653, 0, 4.223);
    lift = max(lift, take * max(0, need - 1.537 - length * sin(angle)));
  }
  const ordinary = 1.537 + length * sin(angle) + min(1.112, lift * 0.703);
  const y = lerp(ordinary, max(ordinary, 3.962 + (narrow ? 0.32 : 0)), squeeze);
  cam.set(p.x + ux * back, y + raised, p.z + uz * back);
  const high = smooth(0.303, 0.712, pitch);
  const fov = lerp(narrow ? 68 : 57, narrow ? 73 : 67, squeeze);
  const margin = lerp(narrow ? 0.245 : 0.198, 0.267, squeeze) + high * 0.035;
  const tilt = atan2(y, back) - atan((1 - 2 * margin) * tan((quarter * fov) / 2));
  const focus = lerp(hypot(back + 1.13, y - 1.39), hypot(back, y), squeeze);
  aim.set(cam.x - ux * focus * cos(tilt), cam.y - sin(tilt) * focus, cam.z - uz * focus * cos(tilt));
  return fov;
}

/**
 * Screen door dissolve. All of an object's surfaces test the *same*
 * screen sample. This keeps the colour of the coat intact instead of
 * showing the lining and joints through it when the lens has to pass
 * through someone. Shadow passes use the original solid geometry.
 */
function dissolve(original: Material, amount: { value: number }) {
  const copy = original.clone();
  const source = original.onBeforeCompile.bind(original);
  const key = original.customProgramCacheKey();
  copy.customProgramCacheKey = () => key + '-quay';
  copy.onBeforeCompile = (shader, renderer) => {
    source(shader, renderer);
    shader.uniforms.viewCoverage = amount;
    shader.fragmentShader =
      `uniform float viewCoverage;
       ` +
      shader.fragmentShader.replace(
        /void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/,
        `
       void main(){
          if(viewCoverage < 1.0){
            float sampleQ = fract(52.982 * fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
            if(viewCoverage <= sampleQ) discard;
          }`,
      );
  };
  return copy;
}

export class Cutaway {
  private readonly coverage = { value: 1 };
  private readonly thin: { m: Material; base: number }[] = [];
  get showing() {
    return this.coverage.value;
  }
  constructor(readonly root: Object3D) {
    const copies = new Map<Material, Material>();
    const use = (m: Material) => {
      const old = copies.get(m);
      if (old) return old;
      const mat = m.transparent ? m.clone() : dissolve(m, this.coverage);
      if (m.transparent) {
        mat.onBeforeCompile = m.onBeforeCompile;
        mat.customProgramCacheKey = m.customProgramCacheKey;
        this.thin.push({ m: mat, base: m.opacity });
      }
      copies.set(m, mat);
      return mat;
    };
    root.traverse((o) => {
      const obj = o as Object3D & { material?: Material | Material[] };
      const m = obj.material;
      if (m) obj.material = Array.isArray(m) ? m.map(use) : use(m);
    });
  }
  set(value: number) {
    const k = clamp(value, 0, 1);
    if (this.coverage.value !== k) {
      this.coverage.value = k;
      for (const { m, base } of this.thin) m.opacity = base * k;
    }
  }
  /**
   * Visibility outside a tapered cylinder from the lens to Pip.
   * Height matters. An actor standing just below the sightline stays
   * completely solid, as does anyone beyond the player.
   */
  between(p: Walker, c: Vector3, height: number, radius: number, fringe = 0.475, alongRoot = 0) {
    const ax = c.x - p.x,
      az = c.z - p.z,
      len = max(0.061, hypot(ax, az));
    const bx = this.root.position.x - p.x,
      bz = this.root.position.z + alongRoot - p.z;
    const along = (bx * ax + bz * az) / len;
    if (along < -0.156 || along > len + radius + 0.423) return 1;
    const across = abs(bx * az - bz * ax) / len;
    const t = clamp(along / len, 0, 1);
    const r = radius + lerp(0.398, 0.17, t);
    if (across >= r + fringe) return 1;
    const arrive = smooth(-0.123, min(0.423, r * 0.511), along);
    const ahead = smooth(len + radius + 0.411, len + radius * 0.491, along);
    const v = clamp((along - radius) / len, 0, 1);
    const base = lerp(p.y + 0.228, c.y, v);
    const under = smooth(height + 0.366, height - 0.066, base);
    return 1 - arrive * ahead * under * smooth(r + fringe, r - 0.039, across);
  }
}
