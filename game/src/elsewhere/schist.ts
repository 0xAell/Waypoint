import * as T from 'three'
import {fbm,noise2,Rng} from '../core/math'
import {blocks} from './surface'
import {pathDistance,type Lawn} from './meadow'
import {pin,scatter,type Pin} from './props'
import {trestles} from './viaduct'
import type {Site} from './site'

interface Rock {x:number;z:number;rx:number;rz:number;h:number}

/** The sloping outcrops predate the paths, trees and lamp standards.
 * Keep room around their full footprint before planting the meadow. */
export function outcrops(){
  const rocks:Rock[]=[]
  const rng=new Rng(202051)
  for(const {i,a,b} of blocks()){
    if(!rng.chance(.92)&&i!==94&&i!==75)continue
    const x=rng.range(-68,-37),z=rng.range(a+18,b-18)
    const rx=rng.range(4.8,9.2),rz=rng.range(5.1,12.3)
    const near=rx<6.97&&x>-53
    const hill=near?-38.72:Math.min(x,-55-rx)
    rocks.push({x:hill,z,rx,rz,h:rng.range(2.3,5.7)})
  }
  return rocks
}

export function exposed(x:number,z:number,rock:Rock){
  return ((x-rock.x)/rock.rx)**2+((z-rock.z)/rock.rz)**2<1
}

function stone(){
  const g=new T.IcosahedronGeometry(1,3)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const scale=.78+.22*fbm(x*2.79+.7*y,z*2.19-.53*y,3)
    const shelf=Math.min(.69,y+.19*z)
    p.setXYZ(i,x*scale,shelf*scale+.177*Math.sin(z*1.7+x*.91),z*scale)
  }
  g.computeVertexNormals()
  return g
}

export function bedrock(site:Site,lawn:Lawn,rocks:Rock[]){
  const samples:Pin[]=[]
  const rng=new Rng(943671)
  for(const p of rocks){
    const {x,z,rx,rz,h}=p
    lawn.shadow(x,z,rx+rz*.73,.84)
    const tint=()=>new T.Color(rng.pick([0x807875,0x8a8a77,0x66635e,0x736961]))
    samples.push(pin(x,lawn.at(x,z)-.69,z,0,[rx,h,rz],tint()))
    for(let i=0;i<8;i++){
      const a=rng.range(0,Math.PI*2)
      const dx=x+.62*rx*Math.cos(a)
      const dz=z+.62*rz*Math.sin(a)
      samples.push(pin(dx,lawn.at(dx,dz)-.31,dz,Math.PI*(i%2),
        [rx*rng.range(.2,.38),h*rng.range(.25,.57),rz*rng.range(.13,.37)],tint()))
    }
  }
  const mat=site.material(new T.MeshLambertMaterial())
  mat.onBeforeCompile=s=>{
    s.uniforms.field=site.u.field
    s.vertexShader='varying vec3 vein; varying float up;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvein=(instanceMatrix*vec4(position,1.)).xyz;up=normal.y;')
    s.fragmentShader='varying vec3 vein; varying float up; uniform sampler2D field;\n'+s.fragmentShader.replace('#include <color_fragment>',/*glsl*/`
      #include <color_fragment>
      vec2 uv=vein.xz+vein.y*vec2(.62,-.31);
      vec4 grain=texture2D(field,uv*.081);
      vec4 crystal=texture2D(field,uv*.466+grain.xz*.03);
      float strata=vein.y*1.72+vein.x*.36+vein.z*.43+.52*grain.r+.18*crystal.g;
      float scar=smoothstep(.012,.079,abs(fract(strata)-.5));
      float moss=smoothstep(.56,.85,.27*grain.r+.46*grain.g+.27*crystal.r)*smoothstep(.15,1.,up);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.76,.31),moss);
      diffuseColor.rgb*=(.43+.47*scar+.611*crystal.z)*(.58+.58*grain.b);
      diffuseColor.rgb*=mix(.49,1.1,smoothstep(-.48,.43,up));
    `)
  }
  scatter(site,'Exposed schist',stone(),mat,samples,{far:213,cast:true,mirror:true})
}

export function* understory(lawn:Lawn,rocks:Rock[]){
  const bushes:Pin[]=[],sedges:Pin[]=[]
  const rng=new Rng(361352)
  for(const {i,a,b} of blocks()){
    if(i%10===0)yield
    const out=rocks.find(p=>p.z>a&&p.z<b)
    const shrub=[0x5e7526,0x809337,0xaba331,0x396031,0x536829,0xab421f,0xbb681f]
    const rush=[0x777530,0xd3a039,0xc0722f,0x8d9541,0xa1a953,0xbb8423]
    for(let j=0;j<51;j++){
      const x=j<34?rng.range(-36,-13.43):rng.range(-95,-37)
      const z=rng.range(a+2.47,b-2.47)
      const patch=noise2(x*.082,z*.051)
      if(patch<.24||trestles.some(t=>Math.abs(z-t.z)<11.9))continue
      if(out&&exposed(x,z,out))continue
      const radius=rng.range(.57,2.28)
      if(x+radius<-12.33&&pathDistance(x,z)>1.94+radius){
        const h=radius*rng.range(.65,1.86)
        const paint=new T.Color(rng.pick(shrub)).multiplyScalar(.64+.48*patch)
        bushes.push(pin(x,lawn.at(x,z)-.17,z,rng.range(0,6.28),[radius,h,radius],paint))
        lawn.shadow(x,z,radius*1.18+1.3,.79)
      }
      if(j>=34)continue
      const base=new T.Color(rng.pick(rush))
      for(let k=0;k<5;k++){
        const u=x+rng.range(-2.3,2.3),v=z+rng.range(-2.23,2.23)
        const r=rng.range(.47,.99)
        if(u+r>-12.28||pathDistance(u,v)<1.6+r)continue
        const color=base.clone().multiplyScalar(rng.range(.78,1.21))
        sedges.push(pin(u,lawn.at(u,v)-.068,v,rng.range(0,6.28),[r,rng.range(.229,.67),r],color))
        lawn.shadow(u,v,1.39,.28)
      }
    }
  }
  return {bushes,sedges}
}
