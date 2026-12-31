import * as T from 'three'
import type {BusPhysics} from '../bus/physics'
import {Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import {destinations,type Place} from './atlas'
import {illumination} from './weather'

// A seamless sheet of four different spatial frequencies. Mip levels
// matter from the bus since the same detail is seen at less than a metre
// and at the vanishing point of a three-kilometre avenue.
export function noiseField(){
  const n=256,rng=new Rng(13796)
  const data=new Uint8Array(n*n*4)
  const ease=(f:number)=>f*f*(3-2*f)
  for(const [channel,scale] of [32,8,3,1].entries()){
    const m=Math.ceil(n/scale)
    const layer=Uint8Array.from({length:m*m},()=>rng.next()*256)
    for(let i=0;i<n;i++){
      const y=i*m/n,v=Math.floor(y),u=ease(y-v)
      const a=m*v,b=m*((v+1)%m)
      for(let j=0;j<n;j++){
        const x=j*m/n,k=Math.floor(x),l=(k+1)%m,t=ease(x-k)
        const up=layer[a+k]*(1-t)+layer[a+l]*t
        const down=layer[b+k]*(1-t)+layer[b+l]*t
        data[(i*n+j)*4+channel]=up*(1-u)+down*u
      }
    }
  }
  const field=new T.DataTexture(data,n,n)
  field.wrapS=field.wrapT=T.RepeatWrapping
  field.generateMipmaps=true
  field.minFilter=T.LinearMipmapLinearFilter
  field.magFilter=T.LinearFilter
  field.needsUpdate=true
  return field
}

type Prepare=(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,eco:boolean)=>void

/** One resource owner per visit. World detail, the sky and any reflection
 * share a presentation clock. There is no second animation loop. */
export class Site {
  readonly root=new T.Group()
  readonly light
  readonly u
  readonly move: (()=>void)[]=[]
  readonly view: ((frustum:T.Frustum,layers:T.Layers)=>void)[]=[]
  readonly prepare:Prepare[]=[]
  readonly cleanup:(()=>void)[]=[]
  readonly focus=new T.Vector3()
  readonly paint=new T.MeshLambertMaterial({vertexColors:true})
  readonly lit=new T.MeshBasicMaterial({vertexColors:true})
  private maps=new Set<T.Texture>()
  private uploaded=new Set<T.Texture>()
  private preview?:T.WebGLRenderTarget
  private queued=0
  private pending:T.WebGLProgram[]=[]
  private casters=new Set<T.Material>()
  private device?:T.WebGLInfo
  private completion?:number
  private eco=false
  private materials=new Set<T.Material>()
  time=0
  reduced=false
  small=false
  constructor(readonly place:Place,readonly mode:number){
    this.root.name=destinations[place]
    // Three visits this controller before collecting the draw list and
    // uploading instance data for each camera.
    const selector=new T.LOD()
    selector.name='View ranges'
    selector.layers.enableAll()
    const frustum=new T.Frustum(),projection=new T.Matrix4()
    selector.update=camera=>{
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      frustum.setFromProjectionMatrix(projection.multiply(this.root.matrixWorld))
      for(const f of this.view)f(frustum,camera.layers)
    }
    this.root.add(selector)
    this.light=illumination(place,mode)
    const L=this.light
    this.u={
      field:{value:this.texture(noiseField())},
      seconds:{value:0},
      dark:{value:L.dark},
      storm:{value:mode===1?1:0},
      highSky:{value:L.zenith},
      skyline:{value:L.horizon},
      fogTone:{value:L.fog.clone()},
      fogRate:{value:L.density},
      solar:{value:L.direction},
      glowTint:{value:L.glow},
      cloud:{value:0},
      cabin:{value:new T.Vector4()},
      focus:{value:this.focus},
      lightBudget:{value:1},
    }
    this.material(this.paint)
    this.material(this.lit)
  }

  texture<Tex extends T.Texture>(tex:Tex){this.maps.add(tex);return tex}
  material<M extends T.Material>(mat:M){this.materials.add(mat);return mat}

  // Linking is asynchronous where supported. Three defers the first
  // location queries until getUniforms, so compile alone would still
  // charge every shader to the first frame on the new road. Pick up
  // only programs made for this visit, a couple per approach frame.
  private resolve(renderer:T.WebGLRenderer){
    const gl=renderer.getContext()
    const until=performance.now()+1.23
    // A large shader can be queued in front of several cheaper ones.
    // Rotate still-linking programs without spending a completion slot.
    // Keep both the wall-time and the number of actual lookups bounded.
    const n=Math.min(16,this.pending.length)
    let ready=0
    for(let i=0;i<n&&ready<2;i++){
      const q=this.pending.shift()!
      if(!q.program||!renderer.info.programs?.includes(q))continue
      if(this.completion&&!gl.getProgramParameter(q.program as WebGLProgram,this.completion)){
        this.pending.push(q)
      }else{
        q.getUniforms()
        ready++
      }
      if(performance.now()>=until)break
    }
  }

  // Shade displaced leaves and fabric with their own depth shaders.
  // The shadow pass uses the same lights but has no scene fog. Probe
  // just the newly introduced caster types without drawing any pixels.
  private shadows(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,scene:T.Scene){
    const probes:T.InstancedMesh[]=[]
    this.root.traverse(o=>{
      if(!o.castShadow||!(o instanceof T.InstancedMesh)||Array.isArray(o.material))return
      const depth=o.customDepthMaterial
      if(!(depth instanceof T.MeshDepthMaterial)||this.casters.has(depth))return
      this.casters.add(depth)
      const m=o.material as T.Material & {map?:T.Texture}
      depth.map=m.map??null
      depth.alphaTest=m.alphaTest
      const same=m.side===T.DoubleSide||renderer.shadowMap.type===T.VSMShadowMap
      depth.side=m.shadowSide??(same?m.side:m.side===T.FrontSide?T.BackSide:T.FrontSide)
      const probe=new T.InstancedMesh(o.geometry,depth,1)
      if(o.instanceColor)probe.setColorAt(0,new T.Color())
      probes.push(probe)
    })
    if(!probes.length)return
    const fog=scene.fog
    try{
      scene.fog=null
      renderer.compile(new T.Group().add(...probes),camera,scene)
    }finally{
      scene.fog=fog
      for(const probe of probes)probe.dispose()
    }
  }

  // Queue compilation against the duty lights and the real output colour
  // space while the build is still hidden. One map per frame and no
  // extra animation loop. Compilation uses Three's regular program cache.
  preload(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,scene:T.Scene,eco:boolean){
    if(this.device!==renderer.info){
      // The renderer replaces its WebGLInfo on context restoration.
      this.device=renderer.info
      this.completion=renderer.getContext().getExtension('KHR_parallel_shader_compile')?.COMPLETION_STATUS_KHR
      this.uploaded.clear()
      this.casters.clear()
      this.pending.length=this.queued=0
    }
    if(this.eco!==eco){
      this.eco=eco
      this.queued=0
    }
    if(this.pending.length)this.resolve(renderer)
    for(const map of this.maps){
      if(this.uploaded.has(map))continue
      renderer.initTexture(map)
      this.uploaded.add(map)
      break
    }
    if(this.queued===this.root.children.length)return
    const saved=renderer.getRenderTarget()
    try{
      if(!eco&&!this.preview)this.preview=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType})
      renderer.setRenderTarget(eco?null:this.preview!)
      const programs=renderer.info.programs
      const first=programs?.length??0
      renderer.compile(this.root,camera,scene)
      if(!eco&&renderer.shadowMap.enabled)this.shadows(renderer,camera,scene)
      if(programs)for(let i=first;i<programs.length;i++)this.pending.push(programs[i])
      // Offscreen passes do not guarantee a frame boundary. Submit new
      // link jobs now so the driver can work while the bus approaches.
      if(programs && programs.length>first)renderer.getContext().flush()
      this.queued=this.root.children.length
    }finally{
      renderer.setRenderTarget(saved)
    }
  }

  update(bus:BusPhysics,seconds:number,small:boolean,reduced:boolean,eye:{x:number;z:number}=bus){
    this.reduced=reduced
    this.small=small
    this.time=this.u.seconds.value=reduced?0:seconds
    this.u.lightBudget.value=small?0:1
    this.focus.set(eye.x,elevation(eye.z),eye.z)
    this.u.cabin.value.set(bus.x,bus.z,Math.cos(bus.yaw),Math.sin(bus.yaw))
    for(const f of this.move)f()
  }

  dispose(){
    this.pending.length=0
    this.casters.clear()
    this.device=undefined
    this.preview?.dispose()
    this.root.removeFromParent()
    for(const free of this.cleanup)free()
    this.root.traverse(o=>{
      if(o instanceof T.InstancedMesh)o.dispose()
      if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Line){
        o.geometry.dispose()
        for(const mat of Array.isArray(o.material)?o.material:[o.material])this.material(mat)
      }
    })
    for(const tex of this.maps)tex.dispose()
    for(const mat of this.materials)mat.dispose()
    this.root.clear()
  }
}
