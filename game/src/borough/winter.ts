import * as T from 'three'
import {matte} from '../core/builder'
import {Rng} from '../core/math'
import {lots,type Point} from './addresses'
import {canopy,type Journal} from './journal'
import {Grit} from './tracks'
import {elevationOf} from './awning'

// Only register fabric, masonry and exterior fittings. A passenger's coat
// and the inside of a shop can share the very same base material.
const outside=new WeakSet<T.Object3D>()
const shelters=new WeakSet<T.Object3D>()
export function roofOnly<M extends T.Object3D>(mesh:M){
  shelters.add(mesh)
  return exposed(mesh)
}
export function exposed<M extends T.Object3D>(mesh:M){
  outside.add(mesh)
  return mesh
}

const grain=`
  float driftSeed(vec2 q){
    vec3 s=fract(q.xyx*.1031);
    s+=dot(s,s.yzx+33.33);
    return fract((s.x+s.y)*s.z);
  }
  float driftSnow(vec2 p){
    vec2 a=floor(p),b=fract(p);
    b=b*b*(3.-2.*b);
    return mix(mix(driftSeed(a),driftSeed(a+vec2(1.,0.)),b.x),
      mix(driftSeed(a+vec2(0.,1.)),driftSeed(a+vec2(1.)),b.x),b.y);
  }
`

// Most of the snow lies on horizontal faces. Wind exposes the warmer
// edges of the metalwork. Evaluate the grain in world space so the same
// flakes remain in place when the batched frontage becomes a detailed one.
export function snowOn(surface:T.MeshLambertMaterial,area:'street'|'roof'|'display'='street'){
  const base=surface.onBeforeCompile.bind(surface)
  const key=surface.customProgramCacheKey()
  surface.onBeforeCompile=(shader,renderer)=>{
    base(shader,renderer)
    shader.vertexShader='varying vec4 driftPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 driftWorld=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        driftWorld=instanceMatrix*driftWorld;
      #endif
      driftPoint=vec4((modelMatrix*driftWorld).xyz,position.y);`)
    shader.fragmentShader='varying vec4 driftPoint;\n'+grain+
      shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      float facingUp=dot(normal,mat3(viewMatrix)*vec3(0.,1.,0.));
      vec2 driftUv=driftPoint.xz+driftPoint.y*vec2(.397,.693);
      float gust=driftSnow(driftUv*1.782);
      float crisp=1.-smoothstep(.007,.058,length(fwidth(driftUv)));
      float salt=mix(.5,driftSnow(driftUv*31.27),crisp);
      float slope=smoothstep(.428,.917,facingUp+gust*.118);
      float frost=slope*(.244+.718*smoothstep(.1,.615,gust*.668+.332*salt));
      ${area==='roof'?'frost*=smoothstep(2.37,2.44,driftPoint.w);':area==='display'?
        'frost*=mix(.145,.98,smoothstep(.14,2.43,driftPoint.w));':''}
      vec3 powder=vec3(.758,.836,.928)*(.91+.169*salt);
      diffuseColor.rgb=mix(diffuseColor.rgb,powder,frost);`)
  }
  surface.customProgramCacheKey=()=>'december-1-'+area+key
  return surface
}

// Duty owns a short-lived set of materials. The scenery outlives it, so
// restore the original references before another season can begin.
export class Winter {
  private readonly clean=new Map<T.Mesh,T.MeshLambertMaterial>()
  private readonly finishes=new Map<T.MeshLambertMaterial,T.MeshLambertMaterial>()
  private shelter?:T.MeshLambertMaterial
  private display?:T.MeshLambertMaterial
  readonly edges:SnowEdges
  private readonly grit:Grit
  constructor(scene:T.Scene,root:T.Object3D=scene){
    this.edges=new SnowEdges(root)
    this.grit=new Grit(root)
    scene.traverse(o=>{
      if(!outside.has(o)||!(o instanceof T.Mesh)||!o.material.isMeshLambertMaterial)return
      this.clean.set(o,o.material)
      o.material=shelters.has(o)?this.shelter??=this.tint(o.material,'roof'):this.finish(o.material)
    })
  }
  private tint(source:T.MeshLambertMaterial,area:'street'|'roof'|'display'){
    const frost=source.clone()
    const key=source.customProgramCacheKey()
    frost.customProgramCacheKey=()=>key
    frost.onBeforeCompile=(shader,renderer)=>source.onBeforeCompile(shader,renderer)
    return snowOn(frost,area)
  }
  stalls(){return this.display??=this.tint(matte,'display')}
  finish(source:T.MeshLambertMaterial){
    let frost=this.finishes.get(source)
    if(!frost){
      frost=this.tint(source,'street')
      this.finishes.set(source,frost)
    }
    return frost
  }
  dispose(){
    for(const [o,original] of this.clean)o.material=original
    for(const material of this.finishes.values())material.dispose()
    this.shelter?.dispose()
    this.display?.dispose()
    this.edges.dispose()
    this.grit.dispose()
    this.clean.clear()
    this.finishes.clear()
  }
}

// A shallow ragged roll of snow along the lip is visible from below.
// All canopies nearby share one cross-section and a single instanced draw.
function drift(){
  const section=[[-.003,-.109],[.027,-.077],[.047,-.028],[.039,.008],[.013,.024],[-.019,.017],[-.009,-.027]]
  const count=38,n=section.length,rng=new Rng(4813)
  const xyz:number[]=[],tri:number[]=[],rgb:number[]=[]
  for(let j=0;j<=count;j++){
    const k=j*n
    const wave=.71+.19*Math.sin(.632*j)+rng.range(-.116,.318)
    const lip=rng.chance(.24)?rng.range(-.024,-.011):0
    for(const [i,[y,z]] of section.entries()){
      const c=(.751+.229*Math.max(0,y/.036))*rng.range(.928,1.041)
      rgb.push(.758*c,.841*c,.979*c)
      xyz.push(j/count-.5,wave*y+(i===5?lip:0),z*wave)
      if(!j)continue
      const v=k+i,l=k+(i+1)%n
      tri.push(v-n,l-n,l,v-n,l,v)
    }
    if(!j||j===count)for(let i=1;i<n-1;i++)tri.push(k,k+i+(j?0:1),k+i+(j?1:0))
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(tri)
  geometry.computeVertexNormals()
  return geometry
}

class SnowEdges {
  readonly mesh=new T.InstancedMesh(drift(),new T.MeshLambertMaterial({vertexColors:true,emissive:0x435067}),96)
  private readonly pose=new T.Object3D()
  constructor(root:T.Object3D){
    this.mesh.name='Snow · awnings'
    this.mesh.receiveShadow=true
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.clear()
    root.add(this.mesh)
  }
  sync(eye:Point,log:Journal,small:boolean){
    const range=small?34:58,mesh=this.mesh,p=this.pose
    this.clear()
    for(const {entry:e} of lots){
      if(Math.abs(e.z-eye.z)>range||Math.abs(e.x-eye.x)>range)continue
      if((e.x-eye.x)**2+(e.z-eye.z)**2>range*range||log.damage(e.id)&canopy)continue
      if(mesh.count>=mesh.instanceMatrix.count)break
      const {h,caption,overhang,cut}=elevationOf(e)
      const rise=cut==='cornice'?.083:cut==='blade'?.108:cut==='hood'||cut==='vault'?.006:.036
      const z=overhang+(cut==='cornice'?.017:.007)
      p.position.set(e.x+z*e.nx,e.y+caption+h*.5+rise,e.z+z*e.nz)
      p.rotation.y=e.yaw
      p.scale.set(e.width+.022,.86+.164*Math.sin(e.id*2.13),1)
      p.updateMatrix()
      mesh.setMatrixAt(mesh.count++,p.matrix)
    }
    if(mesh.count){
      mesh.visible=true
      mesh.instanceMatrix.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  }
  clear(){this.mesh.visible=false;this.mesh.count=0}
  dispose(){
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.mesh.dispose()
  }
}
