import * as T from 'three';
import { Rng, noise2 } from '../core/math';
import { bark, sway, twig, treePicture, summerCrown, type Layer } from '../park/hardwood';
import { streetLevel } from '../borough/streets';

type Uniforms = Record<string, T.IUniform>;
type Material = T.MeshLambertMaterial;
type Bank = T.InstancedMesh<T.BufferGeometry, Material>;

// The tree base is fixed in the survey. Match the shadows to the swaying
// branches, even from the lower convex mirror and a high passenger seat.
function standing(bank: Bank, u: Uniforms, layer: Layer) {
  const outer = layer === 'crown',
    stem = layer === 'trunk',
    m = bank.material;
  bank.name = 'London planes · ' + (outer ? 'distance' : stem ? 'limbs' : 'twigs');
  // The wind and species shaders can carry a tip outside the source
  // bounds. Enlarge them before the mirror and shadow frusta prune rows.
  bank.geometry.computeBoundingSphere();
  bank.geometry.boundingSphere!.radius += 1.05;
  bank.instanceMatrix.setUsage(T.DynamicDrawUsage);
  bank.receiveShadow = true;
  bank.castShadow = !outer;
  if (!outer) {
    const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    depth.customProgramCacheKey = () => 'fifth-branches-depth-' + layer;
    depth.onBeforeCompile = (s) => sway(u, s, layer);
    bank.customDepthMaterial = depth;
  }
  m.customProgramCacheKey = () => 'fifth-branches-' + layer;
  m.onBeforeCompile = (s) => {
    sway(u, s, layer);
    if (stem) bark(s);
    // A short screen-door fade rather than two whole crowns for one tree.
    // Every view, including mirrors, uses the walker's distance to the trunk.
    s.vertexShader =
      'uniform vec3 focus;uniform float canopyLimit;varying float transition;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        /*glsl*/ `
      float lodge=length(focus.xz-root);
      transition=smoothstep(canopyLimit-9.,canopyLimit+9.,lodge);
      #include <project_vertex>`,
      );
    s.fragmentShader =
      'varying float transition;\n' +
      s.fragmentShader.replace(
        '#include <alphatest_fragment>',
        /*glsl*/ `
        #include <alphatest_fragment>
        float coverage=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
        if(coverage ${outer ? '>=' : '<'} transition)discard;
    `,
      );
    if (stem) return;
    s.fragmentShader =
      'uniform float dark;uniform vec3 solar;\n' +
      s.fragmentShader
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal*=faceDirection;')
        .replace(
          '#include <opaque_fragment>',
          /*glsl*/ `
         vec3 looking=-normalize(inverseTransformDirection(vViewPosition,viewMatrix));
         float through=pow(max(0.,dot(looking,solar)),4.);
         outgoingLight+=diffuseColor.rgb*(.11+.61*through)*(1.-.96*dark);
         #include <opaque_fragment>
       `,
        );
  };
}

// Maples, elms and a narrower upright crown. Patches of colour run along a
// hillside. A second, finer noise field changes the individual leaf tones.
const colours = [0x648442, 0x72924c, 0x82944a, 0x9ca245, 0xc59632, 0xdd982c, 0xda681f, 0xb8461b];
export function streetTrees(light: Uniforms) {
  const limit = { value: 60 };
  const u = { ...light, canopyLimit: limit };
  const branch = twig();
  const ink = treePicture(branch.image);
  let page = ink.next();
  while (!page.done) page = ink.next();
  const tree = summerCrown();
  const blade = new T.MeshLambertMaterial({
    map: branch,
    alphaTest: 0.375,
    vertexColors: true,
    side: T.DoubleSide,
    shadowSide: T.DoubleSide,
  });
  const spine = new T.MeshLambertMaterial({ vertexColors: true });
  const paper = new T.MeshLambertMaterial({ map: page.value, alphaTest: 0.339, side: T.DoubleSide });
  const card = new T.PlaneGeometry(7.48, 9.8, 2, 2).translate(0, 4.9, 0),
    normal = card.attributes.normal;
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, ((i % 3) - 1) * 0.43, 0.94, 0.22);
  const limbs = new T.InstancedMesh(tree.trunk.geometry(), spine, 296);
  const tips = new T.InstancedMesh(tree.leaves, blade, 296);
  const long = new T.InstancedMesh(card, paper, 1500);
  standing(limbs, u, 'trunk');
  standing(tips, u, 'leaves');
  standing(long, u, 'crown');
  const instances = [limbs, tips, long];
  const rng = new Rng(92618),
    trs = new T.Object3D();
  const spots: { x: number; z: number; mat: T.Matrix4; ink: T.Color; late: T.Color; garden: boolean }[] = [];
  return {
    instances,
    tree(x: number, z: number, r: number, garden = false) {
      trs.position.set(x, streetLevel(x, z) - 0.06, z);
      trs.rotation.y = rng.next() * 6.28;
      // Keep the drip line above the passenger side of the curb. Near the
      // walks and ponds the broadest specimens are more than 18 m tall.
      trs.scale.set(r * rng.range(0.636, 0.801), r * rng.range(0.671, 0.825), r * 0.676);
      trs.updateMatrix();
      const f = noise2(x * 0.031, z * 0.03) * 0.68 + noise2(x * 0.17, z * 0.179) * 0.32;
      const tone = Math.max(0, Math.min(colours.length - 1, Math.floor(9.7 * f + rng.range(-3.83, 0.412))));
      const ink = new T.Color(colours[tone]).multiplyScalar(rng.range(0.91, 1.39));
      spots.push({ x, z, mat: trs.matrix.clone(), ink, late: ink.clone().multiplyScalar(0.747), garden });
    },
    move(x: number, z: number, small: boolean) {
      limit.value = small ? 36 : 60;
      const near = (limit.value + 16) ** 2,
        far = (limit.value - 16) ** 2;
      const garden = small ? 133 ** 2 : 179 ** 2,
        street = small ? 230 ** 2 : 314 ** 2;
      for (const a of instances) a.count = 0;
      for (const p of spots) {
        const d = (x - p.x) ** 2 + (z - p.z) ** 2;
        if (d > (p.garden ? garden : street)) continue;
        if (d <= near && limbs.count < limbs.instanceMatrix.count) {
          limbs.setMatrixAt(limbs.count++, p.mat);
          tips.setMatrixAt(tips.count, p.mat);
          tips.setColorAt(tips.count++, p.ink);
        }
        if (d >= far && long.count < long.instanceMatrix.count) {
          long.setMatrixAt(long.count, p.mat);
          long.setColorAt(long.count++, p.late);
        }
      }
      for (const q of instances) {
        q.visible = !!q.count;
        q.instanceMatrix.needsUpdate = true;
        if (q.instanceColor) q.instanceColor.needsUpdate = true;
        q.computeBoundingSphere();
      }
    },
  };
}
