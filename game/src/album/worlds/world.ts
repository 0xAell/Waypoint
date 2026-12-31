import * as T from 'three'
import {Builder} from '../../core/builder'
import {Rng,clamp01,smooth} from '../../core/math'
import {FIFTH,MADISON,elevation,half} from '../../manhattan/line'
import {blocks} from '../../elsewhere/surface'
import {Site} from '../../elsewhere/site'
import {pin,scatter,type Pin as Position,type V} from '../../elsewhere/props'
import {reflect} from '../../elsewhere/film'
import type {AlbumFrame} from '../types'
import {pigment} from './pigment'

export type {V}
export type Pin=Position&{assembly?:{base:T.Matrix4;far:number}}
export {pin}
export const tau=Math.PI*2

/** Integral of a four-second smoothstep from rest to one unit per
 * second. A direct seek gives the same distance as continuous motion. */
export function rampDistance(t:number){
  if(t<=0)return 0
  if(t>=4)return t-2
  return t*t*t*(8-t)/128
}

export const up:V=[Math.PI/2,0,0]
export const across:V=[0,0,Math.PI/2]
export const turn=(n:number):V=>[0,n,0]
export const tilt=(n:number):V=>[0,0,n]

/** One direction for each lot. All sculptures face +Z in their own
 * coordinates, even on Madison, and X increases to a passenger's right. */
export class Lot {
  readonly centre:number
  readonly sign:number
  readonly outer:boolean
  readonly yaw:number
  readonly block:number
  readonly span:number
  readonly phase:number
  readonly group:number
  readonly z:number
  constructor(readonly i:number,readonly lane:number,a:number,b:number){
    this.centre=lane<2?FIFTH:MADISON
    this.sign=lane%2?1:-1
    this.outer=lane===0||lane===3
    this.yaw=-this.sign*Math.PI/2
    this.block=i-57
    this.span=b-a
    this.z=(a+b)*.5
    this.phase=(this.block*1.78191+lane*.9811)%tau
    this.group=(this.block+(lane===0?2:lane===1?0:lane===2?3:1))
  }
  /** Space major landmarks evenly. Both departure blocks on Fifth
   * are included, with a half-step offset for Madison on the way back. */
  feature(every=3,slot=0){
    const a=78+(this.lane<2?0:Math.floor(every*.5))+slot
    const period=17/Math.round(17/every)
    return this.i===Math.round(a+Math.round((this.i-a)/period)*period)
  }
  /** D is measured *from the kerb*, along is measured from the block
   * midpoint. Sample height here rather than at the end of a block. */
  at(d:number,along=0,scale:number|V=1,lift=0,twist=0,tint?:T.Color){
    const z=this.z+this.sign*along
    const x=this.centre+this.sign*(half(this.centre)+d)
    return pin(x,elevation(z)+.17+lift,z,this.yaw+twist,scale,tint)
  }
}

export const plots:readonly Lot[]=Array.from(blocks()).flatMap(({i,a,b})=>[0,1,2,3].map(l=>new Lot(i,l,a,b)))

export type LightKey=readonly [
  zenith:number, horizon:number, mist:number, light:number, night:number, height:number
]
export type Relief='folds'|'spires'|'mesa'|'sound'|'city'|'islands'|'forest'|'ridge'|'dunes'|'works'|'caldera'|'shelf'
export type Soil='sod'|'sea'|'river'|'basalt'|'sand'|'snow'|'ice'|'garden'|'paving'|'yard'|'reed'|'desert'|'moor'
export type Lamp='copper'|'lantern'|'dock'|'bough'|'platform'|'hoop'|'mast'|'boulevard'|'relay'|'frost'|'gas'|'arc'
export type Weather='snow'|'ash'|'seeds'|'motes'|'leaves'|'petals'|'spray'|'rain'|'embers'|'stars'|'fireflies'|'mist'
export type Dome='sun'|'moon'|'crescent'|'aurora'|'eclipse'|'binary'|'planet'|'nebula'|'corona'|'comet'|'storm'
export interface Setting {
  /** Key colours are sRGB. Luminance is interpolated in linear space. */
  light:readonly [LightKey,LightKey,LightKey]
  ground:readonly [Soil,number,number]
  horizon:readonly [Relief,number,number]
  air:Weather
  lamps:Lamp
  sky:Dome
  /** Heading from +Z in radians. */
  bearing?:number
  disc?:number
  /** Exponential atmospheric extinction per kilometre. */
  haze?:number
  overcast?:number
  wet?:number
  scale?:number
  /** A non-uniform four-point time mapping for the two light transitions. */
  changes?:readonly [number,number,number,number]
}
export interface Place {
  number:number
  id:string
  name:string
  description:string
  accent:string
  /** Nominal duration is just for adjusting explicitly timed art in a
   * silent preview. Loaded performances always supply their own clock. */
  duration?:number
  setting:Setting
  build:(w:World)=>Generator<void>|void
}

export type Motion=(w:World,transform:T.Object3D,phase:number,index:number,pin:Pin)=>void
export type Paint=(body:Builder,light:Builder)=>void
export interface Options {
  far?:number
  near?:number
  reflect?:boolean|'only'
  cast?:boolean
  receive?:boolean
  pigment?:T.Material
  emission?:T.Material
  motion?:Motion
  /** Bounding margin for the movement in metres. */
  margin?:number
}

type Install=(lot:Lot,rng:Rng)=>Pin|Pin[]|undefined|false|null

/** A strip through the avenue is an upper bound for the number of
 * pins in range, including the motion allowance. Allocate for the
 * densest strip instead of every pose along a three-kilometre route. */
function capacity(pins:Pin[],far:number){
  if(pins.length<12)return Math.max(1,pins.length)
  let reach=far
  const levels=pins.map(p=>{
    if(!p.assembly)return p.matrix.elements[14]
    reach=Math.max(reach,p.assembly.far)
    return p.assembly.base.elements[14]
  }).sort((a,b)=>a-b)
  let start=0,largest=1
  for(let end=0;end<levels.length;end++){
    while(levels[end]-levels[start]>2*reach+.001)start++
    largest=Math.max(largest,end-start+1)
  }
  return largest
}

/** Independent static details use the existing frustum batches. Moving
 * assemblies share a visible transform bank. Every pose is a function
 * of the recording instant and its permanent address. */
function animate(w:World,name:string,shapes:[T.BufferGeometry,T.Material,boolean][],pins:Pin[],options:Options){
  const site=w.site
  const far=options.far??284
  const near=options.near??0
  const motion=options.motion
  const slots=capacity(pins,far+(options.margin??0))
  const white=new T.Color(),colours=pins.some(p=>p.tint)?new Array<T.Color>(slots):undefined
  const meshes=shapes.map(([g,m,solid])=>{
    const mesh=new T.InstancedMesh(g,m,slots)
    if(colours){
      mesh.setColorAt(0,white)
      mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
    }
    mesh.name=name+(solid?'':' · lamps')
    mesh.castShadow=solid&&(options.cast??true)
    mesh.receiveShadow=solid&&(options.receive??true)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    site.root.add(options.reflect===false?mesh:reflect(mesh))
    if(options.reflect==='only')mesh.layers.set(27)
    return mesh
  })
  const pose=new T.Object3D(),at=new T.Matrix4()
  const phases=pins.map(p=>Math.abs(p.matrix.elements[14]*.063277+p.matrix.elements[12]*.11753)%tau)
  const sphere=new T.Sphere(),bounds=new T.Sphere()
  for(const [g] of shapes){
    if(!g.boundingSphere)g.computeBoundingSphere()
    bounds.union(g.boundingSphere!)
  }
  const matrices=Array.from({length:slots},()=>new T.Matrix4())
  const boxes=Array.from({length:slots},()=>new T.Sphere())
  let full=0,front=0
  const draw=(frustum?:T.Frustum)=>{
    let n=0,tail=full
    for(let i=0;i<full;i++){
      const at=frustum&&!frustum.intersectsSphere(boxes[i])?--tail:n++
      for(const m of meshes){
        m.setMatrixAt(at,matrices[i])
        if(colours)m.setColorAt(at,colours[i])
      }
    }
    front=n
    for(const m of meshes){
      const attr=m.instanceMatrix
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,full*16)
      attr.needsUpdate=true
      if(m.instanceColor){
        m.instanceColor.clearUpdateRanges()
        m.instanceColor.addUpdateRange(0,full*3)
        m.instanceColor.needsUpdate=true
      }
    }
  }
  site.move.push(()=>{
    full=0
    const precision=site.small?.69:1
    const r=far*precision+(options.margin??0)
    const inner=near*precision
    for(let i=0;i<pins.length;i++){
      const p=pins[i],unit=p.assembly
      const e=(unit?.base??p.matrix).elements
      const d=(e[12]-site.focus.x)**2+(e[14]-site.focus.z)**2
      const range=unit?unit.far*precision:r
      if(p.box?.disabled||d>range*range||d<inner*inner)continue
      if(motion){
        pose.position.set(0,0,0)
        pose.scale.setScalar(1)
        pose.rotation.set(0,0,0)
        motion(w,pose,phases[i],i,p)
        if(pose.scale.x<=0||pose.scale.y<=0||pose.scale.z<=0)continue
        pose.updateMatrix()
        at.multiplyMatrices(p.matrix,pose.matrix)
        if(!unit&&options.margin){
          const e=at.elements
          if((e[12]-site.focus.x)**2+(e[14]-site.focus.z)**2>(far*precision)**2)continue
        }
      }else at.copy(p.matrix)
      if(colours)colours[full]=p.tint??white
      matrices[full].copy(at)
      sphere.copy(bounds).applyMatrix4(at)
      boxes[full++].copy(sphere)
    }
    for(const m of meshes){
      m.count=full
      m.visible=full>0
    }
    if(full)draw()
  })
  site.view.push((frustum,layers)=>{
    if(full&&meshes[0].layers.test(layers))draw(frustum)
  })
  for(const m of meshes){
    m.onBeforeRender=()=>{m.count=front}
    m.onAfterRender=()=>{m.count=full}
  }
}

export class World {
  outing?:import('./platform').Outing
  film?:import('./ground').ReflectionPlane
  readonly site:Site
  readonly setting:Setting
  readonly rng:Rng
  readonly accent:T.Color
  readonly body:T.MeshLambertMaterial
  readonly brush
  readonly paint
  /** Reused by the pavement pass. Each trading pitch has two soft contacts. */
  readonly stallCast={
    castFoot:{value:[new T.Vector4(),new T.Vector4()]},
    castWeight:{value:0},
  }
  private readonly sources:{point:T.Vector4,light:T.Color,power:(w:World)=>number}[]=[]
  private readonly scripts:((w:World)=>void)[]=[]
  /** A presentation clock for motion, normalized light curves and time
   * cues are separate so reduced motion keeps the story and the colours. */
  t=0
  p=0
  seconds=0
  strength=0
  preview=false
  reduced=false
  constructor(readonly place:Place,readonly mode:number){
    this.setting=place.setting
    this.rng=new Rng(17941+place.number*719)
    this.accent=new T.Color(place.accent)
    this.site=new Site('tide',mode)
    this.site.root.name=place.name
    this.brush={
      ...this.site.u,
      nearby:{value:Array.from({length:4},()=>new T.Vector4(0,0,0,0))},
      radiance:{value:Array.from({length:4},()=>new T.Color(0))},
      passage:{value:0},pressure:{value:0},accent:{value:this.accent},
      overcast:{value:this.setting.overcast??.34},
      winterStop:{value:new T.Vector4(0,0,0,0)},
      officeCover:{value:new T.Vector4(0,0,0,0)},roofHeight:{value:0},
      breeze:{value:1},shine:{value:1},sparks:{value:1}
    }
    const nearest=[-1,-1,-1,-1,-1],range=[0,0,0,0,0]
    this.site.move.push(()=>{
      if(!this.sources.length)return
      nearest.fill(-1)
      range.fill(103*103)
      const eye=this.site.focus
      for(let j=0;j<this.sources.length;j++){
        const v=this.sources[j].point
        const d=(eye.x-v.x)**2+(eye.z-v.z)**2
        if(d>range[4])continue
        let i=4
        while(i>0&&d<range[i-1]){
          nearest[i]=nearest[i-1]
          range[i]=range[i-1]
          i--
        }
        nearest[i]=j
        range[i]=d
      }
      for(let i=0;i<4;i++){
        const spot=this.brush.nearby.value[i],hue=this.brush.radiance.value[i]
        const light=this.sources[nearest[i]]
        if(!light){spot.w=0;hue.set(0);continue}
        spot.copy(light.point)
        const fade=(1-smooth(52*52,102*102,range[i]))*(1-smooth(.83*range[4],range[4],range[i]))
        hue.copy(light.light).multiplyScalar(Math.max(0,light.power(this))*fade)
      }
    })
    this.body=pigment(this)
    this.paint=this.site.material(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  }

  row(make:Install){
    const pins:Pin[]=[]
    for(const p of plots){
      const item=make(p,this.rng)
      if(!item)continue
      if(Array.isArray(item))pins.push(...item)
      else pins.push(item)
    }
    return pins
  }

  /** Follow the avenue grade with long porches, rails and sets of
   * benches. Preserve plumb columns by tilting the horizontal basis. */
  grade(pins:Pin[]){
    for(const p of pins){
      const e=p.matrix.elements,z=e[14]
      const slope=(elevation(z+1)-elevation(z-1))*.5
      e[1]+=e[2]*slope
      e[9]+=e[10]*slope
    }
    return pins
  }

  /** Attach the complete mechanism to a single sightline per lot.
   * Use before making offsets or repeated limb pins. Static bodywork
   * and animated parts then enter and leave together on every screen. */
  assembly(pins:Pin[],far:number){
    for(const p of pins)p.assembly??={base:p.matrix,far}
    return pins
  }

  /** Offset an existing batch in the coordinate space of the motif. */
  offset(pins:Pin[],x:number,y:number,z:number,scale=1,yaw=0){
    const local=pin(x,y,z,yaw,scale).matrix
    return pins.map(p=>({matrix:p.matrix.clone().multiply(local),box:p.box,assembly:p.assembly}))
  }

  play(f:(w:World)=>void){this.scripts.push(f)}
  clouds(level:(w:World)=>number){this.scripts.unshift(w=>{w.brush.overcast.value=clamp01(level(w))})}

  /** Warmth on nearby steps, grass and walls. The closest four bulbs
   * have a fixed shader budget regardless of how many streets are lit. */
  glow(pins:Pin[],colour:T.ColorRepresentation,reach:number,power:(w:World)=>number){
    const light=new T.Color(colour)
    for(const p of pins){
      const v=p.matrix.elements
      const size=Math.max(.01,Math.hypot(v[0],v[1],v[2])*reach)
      this.sources.push({point:new T.Vector4(v[12],v[13],v[14],1/(size*size)),light,power})
    }
  }

  /** Dedicated bulbs can fade through a verse without material rebuilds. */
  lens(power:(w:World)=>number,color:T.ColorRepresentation=0xffffff){
    const mat=this.site.material(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
    const base=new T.Color(color)
    this.play(w=>mat.color.copy(base).multiplyScalar(Math.max(0,power(w))))
    return mat
  }

  piece(name:string,pins:Pin[],draw:Paint,opt:Options={}){
    const body=new Builder('indexed'),light=new Builder('indexed')
    draw(body,light)
    const shapes:[T.BufferGeometry,T.Material,boolean][]=[]
    if(!body.empty)shapes.push([body.geometry(),opt.pigment??this.body,true])
    if(!light.empty)shapes.push([light.geometry(),opt.emission??this.paint,false])
    if(!shapes.length)throw new Error('No geometry in '+name)
    if(opt.motion||pins.some(p=>p.assembly)){animate(this,name,shapes,pins,opt);return}
    for(const [g,m,solid] of shapes){
      const mesh=scatter(this.site,name+(solid?'':' · lamps'),g,m,pins,{
        far:opt.far??284,near:opt.near,cast:solid&&(opt.cast??true),receive:solid&&(opt.receive??true),mirror:opt.reflect!==false,
      })
      if(opt.reflect==='only')mesh.layers.set(27)
    }
  }

  read(frame:AlbumFrame,reduced:boolean,ambient=frame.time){
    this.reduced=reduced
    this.preview=frame.preview
    this.p=this.brush.passage.value=clamp01(frame.progress)
    this.seconds=frame.preview&&this.place.duration?this.p*this.place.duration:frame.time
    this.t=reduced?0:ambient
    this.strength=this.brush.pressure.value=reduced?0:clamp01(frame.energy)
    for(const script of this.scripts)script(this)
  }
  rise(start:number,end:number){return smooth(start,end,this.p)}
  cue(start:number,end:number){return smooth(start,end,this.seconds)}
  arc(start:number,up:number,down:number,end:number){
    return this.rise(start,up)*(1-this.rise(down,end))
  }
}
