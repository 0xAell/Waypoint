import * as T from 'three'
import {fbm,lerp,smooth} from '../core/math'
import {elevation,latitude,width} from '../manhattan/line'
import {blocks,parkRoads} from './surface'
import {margins,trackDistance} from './bridle'
import {normals,strips} from './terrain'
import type {Site} from './site'

const cuts=parkRoads.map(i=>[latitude(i),width(i)])
export const parkEntrances=Array.from(blocks()).filter(row=>row.i%3===1).map(row=>row.z)
function toGate(z:number){
  let closest=Infinity
  for(const door of parkEntrances)closest=Math.min(closest,Math.abs(z-door))
  return closest
}
export function pathDistance(x:number,z:number){
  const profile=margins(z)
  const walk=trackDistance(x,z,profile)
  return x<profile.inner?walk:Math.min(walk,toGate(z))
}

export function parkHeight(x:number,z:number,profile=margins(z)){
  let edge=Infinity
  for(const [c,w] of cuts)edge=Math.min(edge,Math.abs(z-c)-w)
  const hill=fbm(x*.026,z*.029,3)*4.48
  const green=hill*smooth(-12,-34,x)
  const roll=.038*Math.max(0,-x-12)
  const ground=lerp(roll,green,smooth(3.1,7.67,trackDistance(x,z,profile)))
  return elevation(z)-.38+smooth(0,4.7,edge)*(.578+ground)
}

function below(values:number[],value:number){
  let a=0,b=values.length-1
  while(b-a>1){
    const mid=(a+b)>>1
    if(value>=values[mid])a=mid
    else b=mid
  }
  return a
}

export interface Lawn{
  g:T.BufferGeometry
  nx:number
  at:(x:number,z:number)=>number
  shadow:(x:number,z:number,r:number,strength:number)=>void
}

/** The stone and plants use exactly the same triangulation as the grass.
 * Bake the shade of each planting into the nearby knots of the surface. */
export function* meadow():Generator<void,Lawn>{
  const xlist=[-270,-201,-172,-154,-138,-120,-101,-94,-88,-81,-73,-66,-59,-55,-53,-51,-49,-47,-45,-42,-39,-36,-33,-30,
    -28,-26,-24,-22.5,-21,-19.5,-18,-16.5,-15,-13.5,-12.04]
  const top=latitude(97),bottom=latitude(57)
  const n=Math.ceil((bottom-top)/2.2)
  const rows=new Set(Array.from({length:n+1},(_,i)=>lerp(top,bottom,i/n)))
  for(const [z,w] of cuts){
    if(z-w>=top)rows.add(z-w)
    rows.add(z+w)
  }
  for(const z of parkEntrances)rows.add(z)
  const zs=Array.from(rows).sort((a,b)=>a-b)
  const nx=xlist.length,nz=zs.length
  const points=new Float32Array(3*nx*nz)
  const track=new Float32Array(3*nx*nz)
  const cover=new Float32Array(2*nx*nz)
  const indices=new Uint16Array(6*(nx-1)*(nz-1))
  for(let j=0;j<nz;j++){
    if(j%157===156)yield
    const z=zs[j],gate=toGate(z),profile=margins(z)
    for(let k=0;k<nx;k++){
      const i=j*nx+k,low=i+nx,x=xlist[k]
      points[3*i]=x
      points[3*i+1]=parkHeight(x,z,profile)
      track[3*i]=profile.outer
      track[3*i+1]=profile.inner
      track[3*i+2]=profile.center
      points[3*i+2]=z
      cover[2*i]=gate
      if(k===nx-1||j===nz-1)continue
      const f=(j*(nx-1)+k)*6
      indices[f]=i;indices[f+1]=low;indices[f+2]=i+1
      indices[f+3]=i+1;indices[f+4]=low;indices[f+5]=low+1
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(points,3))
  g.setAttribute('track',new T.BufferAttribute(track,3))
  g.setAttribute('cover',new T.BufferAttribute(cover,2))
  g.setIndex(new T.BufferAttribute(indices,1))
  yield* normals(g)
  const at=(x:number,z:number)=>{
    const j=below(zs,z),k=below(xlist,x)
    const u=(x-xlist[k])/(xlist[k+1]-xlist[k])
    const v=(z-zs[j])/(zs[j+1]-zs[j])
    const a=3*(j*nx+k)+1,b=a+3*nx
    return u+v<=1?(1-u-v)*points[a]+u*points[a+3]+v*points[b]:
      (u+v-1)*points[b+3]+(1-u)*points[b]+(1-v)*points[a+3]
  }
  const shadow=(x:number,z:number,r:number,strength:number)=>{
    const lo=below(xlist,x-r),end=below(zs,z+r)
    for(let j=below(zs,z-r);j<=end;j++){
      const dy=zs[j]-z
      for(let k=lo;k<nx&&xlist[k]<x+r;k++){
        const dx=xlist[k]-x
        const shade=Math.max(0,1-(dx*dx+dy*dy)/(r*r))
        const i=(nx*j+k)*2+1
        cover[i]=Math.min(.93,cover[i]+strength*shade*shade)
      }
    }
  }
  return {g,nx,at,shadow}
}

export function* grass(site:Site,lawn:Lawn){
  const mat=site.material(new T.MeshLambertMaterial())
  mat.onBeforeCompile=s=>{
    s.uniforms.field=site.u.field
    s.vertexShader='attribute vec2 cover; attribute vec3 track; varying vec3 way; varying vec4 park;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\npark=vec4(position.xz,cover);way=track;')
    s.fragmentShader='varying vec3 way; varying vec4 park; uniform sampler2D field;\n'+s.fragmentShader.replace('#include <color_fragment>',/*glsl*/`
      vec4 under=texture2D(field,park.xy*.043);
      vec4 tuft=texture2D(field,park.xy*.59,-.54);
      vec4 seed=texture2D(field,park.xy*.16+tuft.zx*.002);
      float root=park.w;
      float leaf=under.r*.31+seed.g*.31+tuft.x*.21+tuft.z*.17;
      vec3 grass=mix(vec3(.043,.067,.022),vec3(.297,.234,.052),smoothstep(.19,.76,leaf));
      float maple=smoothstep(.66,.89,tuft.g*.46+seed.z*.22+under.b*.32+.21*root);
      grass=mix(grass,vec3(.57,.18,.013),maple*.9);
      vec2 toTrack=park.xy-vec2((way.x+way.y)*.5,way.z);
      float walk=abs(length(toTrack)-(way.y-way.x)*.5);
      float gate=park.z*(1.-.4*smoothstep(-16.,-12.,park.x));
      float path=min(walk,max(gate,way.y-park.x));
      float sand=1.-smoothstep(1.38,1.86,path+.32*leaf+.23*tuft.g-.19*seed.z);
      vec3 gravel=mix(vec3(.282,.194,.103),vec3(.57,.429,.244),seed.y*.63+tuft.z*.37);
      vec4 grit=texture2D(field,park.xy*.142,-1.);
      float trail=abs(path-.72-.28*under.x);
      gravel*=1.-.18*smoothstep(.49,1.54,path)-.14*(1.-smoothstep(.011,.227,trail));
      float grain=grit.a+.39*grit.b+.22*tuft.y-.805;
      vec3 soil=mix(grass,gravel,sand)*(.716+.56*tuft.w+.691*grain)*(1.-.74*root);
      // A scatter of leaves, bright stalks and dry serrated edges.
      vec2 square=park.xy*4.18+vec2(.71,.23);
      vec4 seedling=texture2D(field,(floor(square)+.5)/256.,-8.);
      vec2 blade=fract(square)-.5-.11*(seedling.rg-.5);
      float cc=cos(seedling.b*6.28),ss=sin(seedling.b*6.28);
      blade=mat2(cc,ss,-ss,cc)*blade;
      blade.x+=.069*cos(29.*blade.y);
      float shape=length(blade*vec2(2.39,1.1));
      float gap=seedling.a+.085*root-.14*sand;
      float petals=(1.-smoothstep(.258,.396,shape))*smoothstep(.822,.935,gap);
      vec3 fallen=mix(vec3(.22,.053,.007),vec3(.93,.44,.04),seedling.b);
      float nearby=1.-smoothstep(14.,39.,length(vViewPosition));
      diffuseColor.rgb=mix(soil,fallen*(1.-.51*root),petals*nearby);
    `)
  }
  site.root.add(yield* strips(lawn.g,mat,lawn.nx,'Autumn meadow'))
}
