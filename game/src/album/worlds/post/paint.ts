import * as T from 'three';
import type { Fixtures } from './items';
import { pigment } from '../pigment';
import { pin, type World } from '../world';
import { desk, front, point, sill, weave } from './grounds';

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
export function timber(w: World, items: Fixtures) {
  const heat = { value: items.ember };
  w.site.move.push(() => {
    heat.value = items.ember;
  });
  const mat = pigment(w, 'wood');
  const base = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => 'post-walnut-2';
  mat.onBeforeCompile = (s, r) => {
    base.call(mat, s, r);
    s.uniforms.rugBounds = {
      value: new T.Vector4(weave.x, weave.z, weave.width / 2, weave.length / 2),
    };
    s.uniforms.firebox = heat;
    s.uniforms.officeOrigin = { value: new T.Vector3(origin.x, sill, origin.z) };
    s.fragmentShader =
      /*glsl*/ `
      uniform vec3 officeOrigin;
      uniform float firebox;
      uniform vec4 rugBounds;
      float blanket(vec2 delta, vec2 wh, float edge){
        vec2 q=abs(delta)-wh;
        float d=length(max(q,0.))+min(0.,max(q.x,q.y));
        return 1.-smoothstep(-.47*edge,edge,d);
      }
      float contact(vec2 p){
        vec2 parcel=p-vec2(1.82,-5.41);
        vec2 drawers=abs(parcel)-vec2(1.073,0.);
        vec2 cart=p-vec2(-4.111,-1.141);
        vec2 seat=p.x>2.63?(p-vec2(4.417,-2.36)).yx:p-vec2(-2.66,.694);
        vec2 plate=p-vec2(-4.15,-4.90);
        vec2 hearth=mat2(.757,.653,-.653,.757)*plate;
        float chair=.34*blanket(seat,vec2(1.3,.33),.38)+
                    .41*blanket(abs(seat)-vec2(1.211,.283),vec2(.09,.08),.115);
        float wheels=.47*blanket(cart,vec2(.59,.97),.34)+
                     .35*blanket(abs(cart)-vec2(.435,.663),vec2(.078,.11),.116);
        float table=.34*blanket(parcel,vec2(1.45,.65),.36)+.45*blanket(drawers,vec2(.38,.50),.19);
        float bins=.74*blanket(p-vec2(-1.65,-5.89),vec2(1.67,.33),.29);
        float fire=.54*blanket(hearth,vec2(.642),.12);
        float pile=.4*blanket(p-rugBounds.xy,rugBounds.zw,.039);
        return 1.-max(max(max(bins,fire),max(table,pile)),max(chair,wheels));
      }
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
        vec3 lamp=house*(vec3(.302,.178,.097)+amber*pool*1.41+vec3(1.,.261,.068)*grate*(.35+2.89*firebox));
        lamp+=porch*(.13*cream+
                 amber*1.59*(poolAt(desk,face,vec3(-2.8,2.68,2.84),29.)
                     +poolAt(desk,face,vec3(1.82,2.65,2.84),29.)));
        lamp+=poolAt(desk,face,vec3(.71,1.338,-5.499),1.69)*amber*1.37;
        lamp+=poolAt(desk,face,vec3(0.,3.88,4.09),19.)*cream*1.32;
        lamp+=poolAt(desk,face,vec3(1.82,1.42,5.08),15.)*amber*.53;
        vec3 seam=1.-smoothstep(vec3(.0),vec3(.42),abs(arch));
        float corner=max(seam.x*seam.z,max(seam.x,seam.z)*seam.y);
        float glaze=clamp(.93-.19*min(1.,abs(desk.y)),.55,1.);
        float kneel=.87+.13*smoothstep(0.,.59,abs(desk.y));
        outgoingLight=outgoingLight*(1.-.57*house)+diffuseColor.rgb*lamp
          +.037*rim*rim*sqrt(lamp)*glaze;
        outgoingLight*=kneel*(1.-.53*corner);
        if(abs(desk.y)<.02 && face.y>.8)outgoingLight*=contact(desk.xz);
        #include <opaque_fragment>
    `,
      );
  };
  return mat;
}
