import * as T from 'three';
import { painted } from '../core/pigment';
import { FIFTH, MADISON } from './line';

type Finish = 'footpath' | 'tarmac' | 'paint' | 'leaf' | 'lawn' | 'car' | 'coach';

const vertex = `
  vec4 dustPos = vec4(transformed,1.);
  vec3 driftAxis = normal;
  #ifdef USE_INSTANCING
     dustPos = instanceMatrix * dustPos;
     driftAxis = mat3(instanceMatrix) * driftAxis;
  #endif
  snowPos = (modelMatrix * dustPos).xyz;
  crown = normalize(mat3(modelMatrix) * driftAxis).y;
`;
const road = `
    // A regular run of hot tyres wears away the salted snow faster
    // than fresh flakes can settle. Clear two furrows in each lane.
    float fifth=step(snowPos.x,70.);
    float center=mix(${MADISON.toFixed(2)},${FIFTH.toFixed(2)},fifth);
    float offset=(snowPos.x-center)*(1.-2.*fifth);
    float halfWidth=8.-fifth;
    float margin=halfWidth-abs(offset);
    float wobble=sin(snowPos.z*.138)*.054+sin(snowPos.z*.063-.4)*.088;
    float fromLane=abs(mod(offset-halfWidth+1.96+1.725+wobble,3.45)-1.725);
    float groove=abs(fromLane-.944);
    float furrow=1.-smoothstep(.073,.355,groove + .12*fine);
    float ridge=1.-smoothstep(.017,.168,abs(groove-.31));
    float verge=1.-smoothstep(.12,.93,margin+.46*coarse+.12*fine);
    float churn=step(-.008,margin);
    float salted=.175+.27*coarse+.285*fine+.089*ridge;
    float packed=max(salted,.49*verge+.284*coarse+.09*fine);
    float slush=mix(.135+.27*coarse+.17*fine, packed*(1.-.93*furrow),churn);
    slush*=smoothstep(.22,.85,crown);
    vec3 muddy=mix(vec3(.27,.265,.252),snowCap,smoothstep(.04,.47,slush+coarse*.2));
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.21*furrow*churn),muddy,clamp(slush,0.,.96));
`;
const roof = `
     // The roof holds a crust between its raised ribs. Salty wheel spray
     // dries behind the arches. Both masks travel with the body shell.
     float face=smoothstep(.65,.92,crown+.18*coarse+.26*fine);
     float wind=sin(24.*snowPos.x+sin(4.1*snowPos.z)+coarse*2.);
     float mass=clamp(.67+.19*wind+.72*coarse+.25*fine,.035,.98);
     float crust=face*roofline*mass;
     float dirty=skirts*(1.-smoothstep(.20,.78,snowPos.y+.29*coarse+.16*fine))*.37;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.19,.15),snowLevel*dirty);
     diffuseColor.rgb=mix(diffuseColor.rgb,snowCap,snowLevel*crust);
     roughnessFactor=mix(roughnessFactor,.913,snowLevel*max(dirty,crust));
`;
const coats: Record<Finish, string> = {
  tarmac: road + ' roughnessFactor=mix(roughnessFactor,.91,clamp(1.7*slush,0.,1.));',
  paint: road,
  footpath: `
    float fall=smoothstep(.22,.69,.54+coarse+.4*fine);
    float stone=smoothstep(.1,.41,diffuseColor.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,snowCap,(.52+.37*fall)*(.44+.56*stone));
 `,
  leaf: `
    float cover=smoothstep(.085,.745,crown+.24*coarse+.415*fine);
    vec3 bough=vec3(.059,.053,.055)+.355*diffuseColor.rgb;
    diffuseColor.rgb=mix(bough,snowCap*(.87+.14*crown),cover);
 `,
  lawn: `
    float cleared=smoothstep(.02,.18,diffuseColor.b-diffuseColor.g*.18);
    float cover=smoothstep(-.06,.78,.57+coarse+.56*fine);
    diffuseColor.rgb=mix(diffuseColor.rgb,snowCap,(.65+.31*cover)*(.99-.26*cleared));
 `,
  car: 'float roofline=smoothstep(1.16,1.37,snowPos.y);float skirts=smoothstep(.66,.88,abs(snowPos.x));' + roof,
  coach: 'float roofline=smoothstep(2.93,3.06,snowPos.y);float skirts=smoothstep(1.,1.21,abs(snowPos.x));' + roof,
};

/** Ground and foliage keep their own maps, bump, light response and
 * shadows. Dusting uses the same tile across material and block seams. */
export class Snowpack {
  readonly layer = { value: 0 };
  private vehicles = { value: 0 };
  transit(root: T.Object3D) {
    root.traverse((o) => {
      if (!(o instanceof T.Mesh) || Array.isArray(o.material) || this.materials.has(o.material)) return;
      const key = o.material.customProgramCacheKey();
      // Passing lamps append their finish to the cache key. Keep that
      // stage when glazing the shell and leave windows and fabric alone.
      if (key === 'coach-skin' || key.startsWith('coach-skin/avenue/')) this.glaze(o.material, 'coach');
      if (key === 'fifth-fleet-paint-1') this.glaze(o.material, 'car');
    });
  }
  away(blend: number, alpine: boolean) {
    this.vehicles.value = this.layer.value + (Number(alpine) - this.layer.value) * blend;
  }
  readonly paint = new T.MeshLambertMaterial({ vertexColors: true });
  private materials = new Set<T.Material>();
  constructor(private field: T.Texture) {
    painted(this.paint);
    this.glaze(this.paint, 'paint');
  }
  load(winter: boolean) {
    this.vehicles.value = this.layer.value = winter ? 1 : 0;
  }
  park(root: T.Group) {
    root.traverse((o) => {
      if (!(o instanceof T.Mesh) || Array.isArray(o.material) || this.materials.has(o.material)) return;
      const key = o.material.customProgramCacheKey();
      if (['west-weather', 'viburnum'].includes(key) || key.startsWith('fifth-branches-'))
        this.glaze(o.material, 'leaf');
      if (key === 'pond-thatch') this.glaze(o.material, 'lawn');
    });
  }
  glaze(material: T.Material, kind: Finish) {
    if (this.materials.has(material)) return;
    this.materials.add(material);
    const key = material.customProgramCacheKey();
    const assemble = material.onBeforeCompile;
    material.customProgramCacheKey = () => 'snowpack-2-' + kind + '-' + key;
    material.onBeforeCompile = (shader, renderer) => {
      assemble.call(material, shader, renderer);
      const moving = kind === 'car' || kind === 'coach';
      shader.uniforms.snowLevel = moving ? this.vehicles : this.layer;
      shader.uniforms.snowTile = { value: this.field };
      const shared = 'varying vec3 snowPos;varying float crown;\n';
      shader.vertexShader =
        shared +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          (moving ? 'snowPos=position;crown=normal.y;' : vertex) + '\n#include <project_vertex>',
        );
      shader.fragmentShader =
        shared +
        'uniform float snowLevel;uniform sampler2D snowTile;\n' +
        shader.fragmentShader.replace(
          '#include <normal_fragment_begin>',
          `
       #include <normal_fragment_begin>
       if(snowLevel>.001){
         vec2 nearField=snowPos.xz+snowPos.y*vec2(.493,.41);
         vec3 pattern=texture2D(snowTile,nearField*.0437).rgb-.5;
         float coarse=dot(pattern,vec3(.71,.34,.21));
         float fine=texture2D(snowTile,nearField.yx*.328).g-.5;
         vec3 snowCap=vec3(.78,.831,.908)*(1.+.24*coarse+.16*fine);
         ${coats[kind]}
       }`,
        );
    };
  }
}
