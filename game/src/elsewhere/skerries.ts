import * as T from 'three'
import {noise2,Rng,smooth} from '../core/math'
import {elevation,latitude} from '../manhattan/line'
import {reflect} from './film'
import {pin,scatter,type Pin} from './props'
import {shore} from './surface'
import type {Site} from './site'

export const lakeLevel=11.6
export const skerries=[
  {x:-110,z:latitude(93)+21,rx:13.6,rz:21.4,height:6.74},
  {x:-96,z:latitude(74)+23,rx:18.7,rz:24.1,height:4.22},
  {x:-113,z:latitude(63)-33,rx:13.3,rz:16.1,height:8.13},
] as const
type Island=typeof skerries[number]

export function shelf(isle:Island,u:number,v:number){
  const d=Math.hypot(u,v)
  const fault=.177*(noise2(u*2.1,v*2.16)-.5)+.085*(noise2(u*7.1,v*6.1)-.5)
  const slope=smooth(.348,1.037,d+fault*smooth(.22,.48,d))
  return lakeLevel+isle.height-(isle.height+1.82)*slope
}

function grid(w:number,h:number,point:(i:number,j:number)=>[number,number,number]){
  const p=new Float32Array(w*h*3),faces=new Uint16Array((w-1)*(h-1)*6)
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){
    const index=j*w+i
    p.set(point(i,j),3*index)
    if(j===h-1||i===w-1)continue
    faces[k++]=index;faces[k++]=index+w;faces[k++]=index+1
    faces[k++]=index+1;faces[k++]=index+w;faces[k++]=index+w+1
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('cover',new T.BufferAttribute(new Float32Array(w*h),1))
  g.setIndex(new T.BufferAttribute(faces,1))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

export function shoal(isle:Island){
  return grid(39,45,(i,j)=>{
    const u=(i-19)*.071,v=(j-22)*.061
    return [isle.x+u*isle.rx,shelf(isle,u,v),isle.z+v*isle.rz]
  })
}

const wall=shore('alpine').left
const cut=(z:number)=>11.4+3*Math.sin(z*.0365)+1.14*Math.cos(z*.175)

export function embankment(){
  const n=latitude(97),s=latitude(57)
  return grid(9,1255,(i,j)=>{
    const z=n+(s-n)*j/1254
    const fraction=i/8,x=wall+.012-(1-fraction)*cut(z)
    const carve=.35*(noise2(x*.291,z*.167)-.5)*Math.sin(fraction*Math.PI)
    const y=lakeLevel-2+(elevation(z)-lakeLevel+2.104)*smooth(.0,1.,fraction+carve)
    return [x,y,z]
  })
}

function shale(site:Site){
  const material=new T.MeshLambertMaterial()
  material.customProgramCacheKey=()=>'lake-shore'
  material.onBeforeCompile=s=>{
    s.uniforms.field=site.u.field
    const vary='varying vec3 strata, bankNormal; varying float shade;\n'
    s.vertexShader='attribute float cover;\n'+vary+s.vertexShader.replace('#include <project_vertex>',`
      vec4 pos=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        pos=instanceMatrix*pos;
      #endif
      strata=(modelMatrix*pos).xyz;
      shade=cover;
      bankNormal=transpose(mat3(viewMatrix))*transformedNormal;
      #include <project_vertex>
    `)
    s.fragmentShader=vary+'uniform sampler2D field;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      vec3 p=strata;
      p.y+=.138*p.x-.073*p.z;
      vec2 uv=p.xz+vec2(1.41,.49)*p.y;
      vec4 broad=texture2D(field,uv*vec2(.023,.019));
      vec4 crag=texture2D(field,uv*vec2(.135,.17)+.212*broad.g);
      float mineral=.43*broad.g+.37*crag.x+.2*crag.z;
      float wet=1.-smoothstep(11.61,12.49,strata.y+.42*mineral);
      float fold=fract(p.y*1.38+.17*broad.b+.057*crag.x);
      float cleft=smoothstep(.032,.152,min(fold,1.-fold));
      float slope=normalize(bankNormal).y;
      float powder=smoothstep(.517,.721,slope+.24*(mineral-.5));
      vec3 stone=mix(vec3(.073,.084,.102),vec3(.267,.226,.206),mineral);
      stone*=.61+.37*cleft+.13*crag.g;
      vec3 ice=mix(vec3(.463,.641,.786),vec3(.983,.96,.892),mineral);
      diffuseColor.rgb=mix(stone,ice,powder*(1.-wet))*(1.-.49*wet)*(1.-shade);
    `)
  }
  return material
}

/** Stone shelves taper below the water and leave a whole navigation
 * channel on each side. The trees use the same grade as their rocks. */
export function* coast(site:Site){
  const rock=shale(site),rng=new Rng(876632)
  const slope=new T.Mesh(embankment(),rock)
  slope.name='Embankment below the pass'
  site.root.add(reflect(slope))
  site.move.push(()=>{
    const row=(site.focus.z-latitude(97))*1254/(latitude(57)-latitude(97))
    const start=Math.max(0,Math.floor(row-188))
    slope.geometry.setDrawRange(48*start,48*378)
  })
  yield
  const trees:Pin[]=[],boulders:Pin[]=[]
  for(const isle of skerries){
    const hill=new T.Mesh(shoal(isle),rock)
    hill.name='Skerry'
    site.root.add(reflect(hill))
    site.move.push(()=>{hill.visible=Math.abs(site.focus.z-isle.z)<(site.small?391:687)})
    for(let k=0;k<106;k++){
      const a=rng.next()*Math.PI*2,r=rng.range(.72,1.105)
      const u=Math.cos(a)*r,v=Math.sin(a)*r
      const x=isle.x+u*isle.rx,z=isle.z+v*isle.rz
      if(u>0&&Math.abs(z-isle.z)<3.67)continue
      const y=Math.max(lakeLevel-.52,shelf(isle,u,v)-.44)
      const size=rng.range(.44,2.81)
      boulders.push(pin(x,y,z,a,[size,rng.range(.36,.94)*size,rng.range(.7,1.66)*size]))
    }
    const origins=trees.length
    for(let k=0;k<56;k++){
      const a=rng.range(.48,5.8),r=rng.range(.46,.811)
      const u=Math.cos(a)*r,v=Math.sin(a)*r
      if(u>.05&&Math.abs(v)<.41)continue
      const y=shelf(isle,u,v)-.4
      if(y<lakeLevel+.28)continue
      const size=rng.range(.49,1.341)
      trees.push(pin(isle.x+u*isle.rx,y,isle.z+v*isle.rz,a,[size,size*rng.range(.84,1.34),size]))
    }
    const {position:p,cover}=hill.geometry.attributes
    for(let k=0;k<p.count;k++){
      const x=p.getX(k),z=p.getZ(k)
      const closest=(x-isle.x)**2+(z-isle.z)**2
      let shade=.59*(1-smooth(5,41,closest))
      for(let j=origins;j<trees.length;j++){
        const m=trees[j].matrix.elements
        const d=(x-m[12])**2+(z-m[14])**2
        if(d<6.1)shade=Math.max(shade,.61*(1-smooth(.09,6.1,d)))
      }
      cover.setX(k,shade)
    }
  }
  yield
  for(let z=latitude(97);z<latitude(57);z+=rng.range(.77,3.23)){
    const x=wall-cut(z)*rng.range(.66,.94)
    const size=rng.range(.58,2.71)
    boulders.push(pin(x,lakeLevel-.193,z,rng.next()*Math.PI,[size,.67*size,size*.82]))
  }
  const block=new T.IcosahedronGeometry(1,1)
  const p=block.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const d=.691+.56*noise2(2.43*x-y,z-1.49*y)
    p.setXYZ(i,x*d,y*d,z*d)
  }
  block.computeVertexNormals()
  block.setAttribute('cover',new T.BufferAttribute(new Float32Array(p.count),1))
  scatter(site,'Boulders at the waterline',block,rock,boulders,{far:313,mirror:true})
  return trees
}
