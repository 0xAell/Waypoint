import * as T from 'three'
import {Rng} from '../core/math'
import {elevation,FIFTH,MADISON} from '../manhattan/line'
import {pin,scatter,type Pin} from './props'
import {blocks} from './surface'
import {scattering} from './scattering'
import type {Site} from './site'

function falloff(){
  const n=64,data=new Uint8Array(n*n*4)
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const d=Math.max(0,1-((i+.5)/32-1)**2-((j+.5)/32-1)**2)
    data.set([255,255,255,Math.round(255*d*d*d)],(i*n+j)*4)
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

function drop(p:Pin,x:number,z:number,w:number,h:number,ground=.17){
  const item=pin(x,elevation(z)+ground+.009,z)
  item.box=p.box
  const tilt=Math.atan2(elevation(z-1)-elevation(z+1),2)
  item.matrix.multiply(new T.Matrix4().makeRotationX(tilt))
  item.matrix.scale(new T.Vector3(w,1,h))
  return item
}

export function lightOnStreet(site:Site,lamps:Pin[],footings:Pin[]){
  const map=site.texture(falloff())
  const dark=new T.MeshBasicMaterial({map,color:0x152332,transparent:true,depthWrite:false,opacity:.71,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  const light=new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,opacity:(site.mode===1?.163:.251),blending:T.AdditiveBlending,
    color:site.place==='tide'||site.place==='future'?0x86f8ff:0xffbb5f,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  })
  site.material(light)
  site.material(dark)
  const pools:Pin[]=[],contacts:Pin[]=[]
  for(const lamp of lamps){
    const a=lamp.matrix.elements
    const x=a[12],z=a[14]
    const k=x<(x<80?FIFTH:MADISON)?1:-1
    contacts.push(drop(lamp,x,z,2.13,2.71))
    if(site.mode){
      pools.push(drop(lamp,x+k*1.86,z,9.2,12.18,.02))
      pools.push(drop(lamp,x-k*.74,z,4.16,8.87))
    }
  }
  for(const p of footings){
    const e=p.matrix.elements,r=p.box?.hx??.24
    contacts.push(drop(p,e[12],e[14],r*6.51,r*6.94))
  }
  const plane=()=>new T.PlaneGeometry(1,1).rotateX(-Math.PI*.5)
  function shadows(pins:Pin[],w:number,h:number){
    const spots=pins.map(p=>{
      const e=p.matrix.elements
      return drop(p,e[12],e[14],w,h)
    })
    scatter(site,'Foot shadow',plane(),dark,spots,{far:127})
  }
  scatter(site,'Lamp bases',plane(),dark,contacts,{far:121})
  scatter(site,'Pools of light',plane(),light,pools,{far:162})
  return shadows
}

/** Beams are slanted, finite columns positioned in the street. Their
 * cross section faces the eye around the axis of the light. Geometry
 * between the viewer and the beam occludes the scattered light. */
export function shafts(site:Site){
  scattering(site)
  const rng=new Rng(963712)
  const geo=new T.PlaneGeometry(2,1,1,3)
  const mat=new T.ShaderMaterial({
    uniforms:site.u,
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:/*glsl*/`
      uniform vec3 solar;
      uniform vec3 glowTint;
      uniform float cloud,dark,seconds;
      varying vec2 along;
      varying vec3 energy;
      varying vec3 base;
      void main(){
        vec3 p=instanceMatrix[3].xyz;
        vec3 sight=normalize(p-cameraPosition);
        vec3 side=normalize(cross(solar,sight)+vec3(.00001));
        float w=instanceMatrix[0][0];
        float up=position.y+.5;
        float tall=instanceMatrix[1][1];
        float phase=max(0.,dot(solar,sight));
        float reach=tall*up;
        vec3 edge=(side*position.x*(1.-.44*up))*w;
        vec3 world=p+solar*reach+edge;
        float away=length(world-cameraPosition);
        float grain=.84+.16*sin(seconds*.117+p.z*.0174);
        float punch=.046+.178*pow(phase,5.);
        float fall=smoothstep(4.,36.,away)*(1.-smoothstep(210.,493.,away));
        energy=glowTint*(1.-cloud)*(.86-.48*dark)*fall*punch*grain;
        along=vec2(position.x,up);
        base=p+edge;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      uniform sampler2D field;
      uniform float seconds;
      varying vec2 along;
      varying vec3 energy;
      varying vec3 base;
      void main(){
        float edge=1.-along.x*along.x;
        float envelope=smoothstep(.0,.14,along.y)*(1.-smoothstep(.52,1.,along.y));
        vec4 air=texture2D(field,base.xz*.017+vec2(seconds*.0012,.09));
        float motes=.31+.56*air.x+.14*air.y;
        gl_FragColor=vec4(energy,motes*edge*edge*envelope);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  mat.forceSinglePass=true
  const places:Pin[]=[]
  for(const {z} of blocks()){
    for(const x of [FIFTH,MADISON]){
      if(rng.chance(.31))continue
      const origin=x+rng.range(-38,32)
      const height=elevation(z)
      for(let j=0;j<5;j++){
        const w=j===0?24:rng.range(.95,6.72)
        const dx=j===0?0:rng.range(-12,15)
        places.push(pin(origin+dx,height-5,z+rng.range(-16,16),0,[w,rng.range(97,164),1]))
      }
    }
  }
  const mesh=scatter(site,'Sun through an opening',geo,mat,places,{far:427,receive:false})
  site.move.push(()=>{mesh.visible=!site.small&&mesh.count>0})
}
