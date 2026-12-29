import * as T from 'three'
import {clamp,noise2,Rng} from '../core/math'
import {blocks} from './surface'
import {pin,scatter,type Pin} from './props'
import {seaLevel,waveField} from './water'
import {vapour} from './air'
import type {Site} from './site'

export type Ledge={x:number;y:number;z:number}
export interface SeaStack {x:number;z:number;r:number;h:number;variant:number;yaw:number}
export const windward=[92,86,81,75,69,62]
export const leeward=[95,89,83,77,72,65,60]

/** Scattered hills shelter the quay. Retain gaps in the nearest row for
 * the tidal engines and the low eastern transit of the two moons. */
export function shoals(){
  const rng=new Rng(553178)
  const list:SeaStack[]=[]
  const set=(x:number,z:number,r:number,h:number)=>list.push({x,z,r,h,variant:rng.int(0,4),yaw:rng.range(0,6.28)})
  for(const {i,z,a,b} of blocks()){
    if(windward.includes(i)){
      set(-rng.range(116,151),z+34,43,rng.range(42,92))
    }else if(rng.chance(.74)){
      const x=-rng.range(58,99)
      set(x,z,rng.range(16,31),rng.range(22,97))
      if(rng.chance(.79))set(x+21,z-16,rng.range(9,18),rng.range(9,33))
    }
    const cap=Math.min(22,(b-a)*.5-7.8)
    if(i%4!==2)set(rng.range(64,100),z,cap,rng.range(29,72))
    if(!leeward.includes(i)&&rng.chance(.61)){
      set(rng.range(195,213),z,cap*.86,rng.range(14,63))
    }
    if(rng.chance(.52))set(rng.range(299,369),z,36,rng.range(53,99))
    for(const x of [25,126,182]){
      if(rng.chance(.58))continue
      const r=rng.range(3,8.8)
      set(x,z+.39*cap,r,rng.range(2,21))
    }
  }
  for(let j=0;j<91;j++){
    const side=j%2?1:-1
    const x=side<0?-rng.range(192,593):rng.range(389,713)
    const z=rng.range(-3456,681)
    set(x,z,rng.range(24,87),rng.range(23,165))
    if(rng.chance(.54))set(x+rng.range(-48,66),z+rng.range(-38,67),31,rng.range(19,111))
  }
  for(const z of [-3362,427])for(let i=0;i<13;i++){
    set(rng.range(-171,336),z+rng.range(-103,119),rng.range(24,68),rng.range(27,131))
  }
  return list
}

/** Axial hex coordinates give each crop a continuous group of columns.
 * Top triangles keep fractured lips while each side has a flat joint. */
export function cluster(variant:number,ledges?:Ledge[],close=false){
  const rng=new Rng(652921+variant)
  const vertices:number[]=[],color:number[]=[],triangles:number[]=[]
  const steps=variant%2===0?3:2
  const u=1/(Math.sqrt(3)*steps+1.28)
  const angle=Math.PI/3
  function place(x:number,y:number,z:number,c:number){
    vertices.push(x,y,z)
    color.push(c,c,c)
  }
  for(let v=-steps;v<=steps;v++)for(let q=-steps;q<=steps;q++){
    if(Math.abs(v+q)>steps)continue
    const x=Math.sqrt(3)*u*(q+v*.5),z=1.5*u*v
    const d=Math.hypot(x,z)
    const n=noise2(x*1.83+variant,z*1.76+4)
    const mesa=variant===1||variant===4
    const fall=mesa?1-.68*d**2:1-.94*d
    const h=d<.001?1:clamp(fall*(1.13+.75*(n-.5))*rng.range(mesa?.82:.53,1.14),.077,.987)
    const lean=(1-d)*h*(variant-2)*.081,shift=h*(1-d)*.074
    const k=rng.range(.77,1.26),r=u*rng.range(.958,1.074)
    const top=vertices.length/3
    place(x+lean,h,z+shift,k*1.57)
    ledges?.push({x:x+lean,y:h,z:z+shift})
    const bevel=rng.range(.8,.94)
    const dy=.017+.016*rng.next()
    const cracks=Array.from({length:6},()=>rng.range(-.007,.007))
    const faults=close?(h<.387?1:2):0
    const stride=3+faults*3
    // A narrow undercut in each joint, bounded by chipped lips. Tilt
    // each plane around the column independently. Both levels of detail
    // share the exact bevel, ledge and footing.
    const cut=(j:number,theta:number,tx:number,tz:number)=>{
      const layer=faults===1?.39:.297+.427*j
      const at=layer+.124*(tx*Math.cos(theta)+tz*Math.sin(theta))/r
      const span=.018+.029*noise2(x*17+4*tx,z*17+4*tz)
      const notch=.047+.112*noise2(x*17+tx,z*11+tz)
      return [at,span,notch]
    }
    const tilt=5.41*(n+variant+3*x-11*z)
    for(let j=0;j<6;j++){
      const start=vertices.length/3
      for(const a of [j,(j+1)%6]){
        const tx=Math.sin(a*angle)*r,tz=Math.cos(a*angle)*r
        place(x+tx,-.02,z+tz,k*.55)
        const level=h-dy+cracks[a]
        for(let i=0;i<faults;i++){
          const [at,span,notch]=cut(i,tilt+i*2.68,tx,tz)
          const band=(t:number,radius:number,luma:number)=>
            place(x+tx*radius+lean*t,(level+.02)*t-.02,z+tz*radius+shift*t,k*luma)
          band(at-span,1,.83)
          band(at,1-notch,.31)
          band(at+span*.714,.968+.033*n,1.107)
        }
        place(x+tx+lean,level,z+tz+shift,k)
        place(x+tx*bevel+lean,h+cracks[a],z+tz*bevel+shift,k*1.36)
      }
      for(let i=0;i<stride-1;i++){
        const left=start+i,right=left+stride
        triangles.push(left,right,left+1,left+1,right,right+1)
      }
      triangles.push(start+stride-1,start+2*stride-1,top)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setIndex(triangles)
  g.computeVertexNormals()
  return g
}

function wetStone(site:Site){
  const mat=site.material(new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.13}))
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u)
    s.vertexShader='varying vec3 face;\n'+s.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      #include <project_vertex>
      face=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    `)
    s.fragmentShader=/*glsl*/`
      uniform sampler2D field;
      uniform float dark,seconds;
      varying vec3 face;
      ${waveField}
    `+s.fragmentShader.replace('#include <color_fragment>',/*glsl*/`
      #include <color_fragment>
      vec3 plane=normalize(cross(dFdx(face),dFdy(face)));
      vec2 a=vec2(face.x-face.z*.69,face.y+face.z*.061);
      vec2 b=vec2(face.z+face.x*.79,face.y-face.x*.137);
      vec4 stain=texture2D(field,a*vec2(.081,.023));
      vec4 layer=texture2D(field,b*vec2(.043,.081));
      float cap=smoothstep(.27,.903,plane.y+.21*(layer.x-.5));
      vec2 facet=mix(vec2(a.x+b.x*.189,b.y),face.xz,cap);
      vec4 chips=texture2D(field,facet*.269+.039*layer.xy);
      vec4 grit=texture2D(field,mix(b,face.zx,cap)*.843+.037*chips.rg);
      vec4 salt=texture2D(field,a*vec2(.319,.079)+layer.gb*.029);
      float wash=.381*stain.y+.241*stain.r+.378*layer.x;
      float speckle=.331*grit.g+.38*chips.b+.289*layer.z;
      float serration=stain.x*.241+chips.y*.323+grit.b*.149+salt.g*.287;
      float mica=smoothstep(.569,.831,speckle);
      float fissure=abs(chips.x-.429+.127*(layer.g-.58)+.077*(grit.y-.5));
      float line=1.-smoothstep(.007,.048,fissure);
      float column=1.-smoothstep(.004,.036,abs(salt.r-.41+.081*(chips.r-.51)));
      float split=abs(sin(.81*b.y+1.88*stain.r+.734*layer.g+.297*grit.r));
      float joint=1.-smoothstep(.0,.142,split);
      float crack=min(.738,.377*line+.581*joint+.371*column);
      float crust=smoothstep(.58,.797,serration+.063*salt.y);
      float seam=.21*line*crust+.52*joint*mica;
      vec3 rock=mix(vec3(.023,.027,.054),vec3(.137,.169,.267),wash);
      rock*=.371+.693*serration+.61*speckle;
      rock=mix(rock,vec3(.329,.244,.241),crust*.49);
      rock+=mica*.063;
      rock*=1.-crack;
      float moss=smoothstep(.327,.636,layer.r*.41+chips.g*.32+stain.y*.27);
      rock=mix(rock,rock*1.27+vec3(-.011,.113,.039)*moss,cap);
      float sea=face.y-${seaLevel};
      if(sea<4.11)sea-=swell(face.xz).x;
      float wet=1.-smoothstep(.371,2.219,sea-.613*chips.r-.373*stain.g);
      float wetLine=1.-smoothstep(.036,.239,abs(sea-.22*layer.r-.159*grit.r));
      float lichen=smoothstep(.411,.753,.39*stain.z+.313*layer.r+.29*chips.g);
      float brine=1.-smoothstep(.041,.69,abs(sea-.874-.34*layer.r)+.441*(.53-grit.g));
      rock=mix(rock,rock*vec3(.46,.67,.77)+vec3(.004,.081,.076)*lichen,wet);
      rock+=vec3(.136,.181,.149)*brine*(.197+.631*crust+.339*grit.r);
      diffuseColor.rgb*=rock;
      float thread=smoothstep(.639,.783,.37*layer.y+.39*stain.z+.24*stain.x);
      float veined=thread*(.191+.487*chips.g+.485*line+.41*mica)+seam;
      float pulse=.791+.209*cos(.7*seconds-face.y*.34+layer.r);
      float light=veined*(.617+dark)+wetLine*(.411+.53*grit.y)+wet*(.039+.33*lichen);
      totalEmissiveRadiance+=vec3(.013,.601,.524)*light*pulse;
    `).replace('#include <roughnessmap_fragment>',/*glsl*/`
      float roughnessFactor=.824-.397*wet+.136*crack-.161*mica;
    `).replace('#include <normal_fragment_maps>',/*glsl*/`
      vec3 bevel=vec3(chips.gb-.5,salt.z-.5)*.327+vec3(grit.bgr-.5)*.206;
      bevel+=vec3((layer.bg-.5)*.251,(stain.x-.5)*.19);
      normal=normalize(normal+mat3(viewMatrix)*bevel);
    `)
  }
  return mat
}

export function* reefs(site:Site){
  const ledges=Array.from({length:5},()=>[] as Ledge[])
  const stone=wetStone(site)
  const sets=Array.from({length:5},()=>[] as Pin[])
  const cloud:Pin[]=[]
  const islands=shoals()
  for(const [k,{x,z,yaw,h,r,variant}] of islands.entries()){
    const c=new T.Color().setScalar(.76+.4*noise2(x,z))
    sets[variant].push(pin(x,seaLevel-1.13,z,yaw,[r,h+1.13,r],c))
    if(k%3===2&&h>28)cloud.push(pin(x+r*.69,seaLevel,z-r*.41,0,[r*.85,9.2,1]))
  }
  for(const [i,pins] of sets.entries()){
    yield
    scatter(site,'Sea stacks',cluster(i,ledges[i]),stone,pins,{near:151,far:639,mirror:true})
    scatter(site,'Close sea stacks',cluster(i,undefined,true),stone,pins,{far:151,mirror:true})
  }
  vapour(site,'Sea mist',cloud,'steam')
  return {islands,ledges}
}
