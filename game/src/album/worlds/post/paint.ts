import * as T from 'three';
import { pigment } from '../pigment';
import { pin, type World } from '../world';
import { desk, front, point, sill } from './grounds';

// Local coordinates of the timbers. +Z looks out towards the bus.
const origin = point(desk, front);
export function postPin(x = 0, y = 0, z = 0, yaw = 0) {
  return pin(origin.x + z, sill + y, origin.z - x, Math.PI / 2 + yaw);
}

export const cream = 0xf7d8ab,
  gold = 0xe3ad5e,
  brass = 0xb6793b,
  tea = 0x613326,
  plum = 0x712935,
  rust = 0x9c4030,
  pitch = 0x271820,
  forest = 0x153637,
  fir = 0x26504a,
  ice = 0xe6ecff,
  slate = 0x252e45,
  warm = 0xffdfa0,
  pearl = 0xffefc8;

// Fixed pools of warm light under the roof. The four moving street-light
// slots can switch to the garden without making the windows go dark.
// Lit positions are anchored to the site rather than to the viewer.
export function timber(w: World) {
  const mat = pigment(w, 'wood');
  const base = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => 'post-walnut-1';
  mat.onBeforeCompile = (s, r) => {
    base.call(mat, s, r);
    s.uniforms.officeOrigin = { value: new T.Vector3(origin.x, sill, origin.z) };
    s.fragmentShader =
      /*glsl*/ `
      uniform vec3 officeOrigin;
      float poolAt(vec3 loc,vec3 nm,vec3 source,float distance2){
        vec3 v=source-loc;
        float r=dot(v,v);
        float k=max(.0,1.-r/distance2);
        return k*k*(.19+.81*max(.0,dot(v,nm)*inversesqrt(.003+r)));
      }
    ` +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        /*glsl*/ `
        vec3 block=location-officeOrigin;
        vec3 desk=vec3(-block.z,block.y,block.x);
        vec3 faceN=transpose(mat3(viewMatrix))*normal;
        vec3 face=vec3(-faceN.z,faceN.y,faceN.x);
        vec3 arch=abs(desk-vec3(0.,1.67,-3.15))-vec3(5.04,1.78,3.15);
        float distanceWall=max(arch.x,max(arch.y,arch.z));
        float house=1.-smoothstep(-.1,.21,distanceWall);
        float lintel=1.-smoothstep(2.81,3.73,desk.y);
        float porch=lintel*smoothstep(-.35,.29,desk.z)*(1.-smoothstep(3.61,6.14,desk.z));
        float grate=poolAt(desk,face,vec3(-4.31,.64,-4.9),11.);
        float pool=poolAt(desk,face,vec3(-2.44,2.47,-2.7),32.)+
                   poolAt(desk,face,vec3(2.44,2.47,-2.7),32.);
        vec3 amber=vec3(1.,.524,.249),cream=vec3(1.,.718,.485);
        vec3 lamp=house*(vec3(.302,.178,.097)+amber*pool*1.41+vec3(1.,.261,.068)*grate*3.);
        lamp+=porch*(.13*cream+
                 amber*1.59*(poolAt(desk,face,vec3(-2.8,2.68,2.84),29.)
                     +poolAt(desk,face,vec3(1.82,2.65,2.84),29.)));
        lamp+=poolAt(desk,face,vec3(0.,3.88,4.09),19.)*cream*1.32;
        lamp+=poolAt(desk,face,vec3(1.82,1.42,5.08),15.)*amber*.53;
        vec3 seam=1.-smoothstep(vec3(.0),vec3(.42),abs(arch));
        float corner=max(seam.x*seam.z,max(seam.x,seam.z)*seam.y);
        float glaze=clamp(.93-.19*min(1.,abs(desk.y)),.55,1.);
        float kneel=.87+.13*smoothstep(0.,.59,abs(desk.y));
        outgoingLight=outgoingLight*(1.-.57*house)+diffuseColor.rgb*lamp
          +.037*rim*rim*sqrt(lamp)*glaze;
        outgoingLight*=kneel*(1.-.53*corner);
        #include <opaque_fragment>
    `,
      );
  };
  return mat;
}
