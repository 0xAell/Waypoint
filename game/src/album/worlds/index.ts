import * as T from 'three'
import type {District} from '../../manhattan/district'
import type {BusPhysics} from '../../bus/physics'
import {clamp01,lerp,smooth} from '../../core/math'
import {crosswind} from '../../elsewhere/crosswind'
import {shafts} from '../../elsewhere/light'
import {platformLevel,type SceneryFrame} from './platform'
import {elevation} from '../../manhattan/line'
import {Tracks} from '../../borough/tracks'
import {World,type Place} from './world'
import {air} from './air'
import {kerbs} from './kerbs'
import {pavement} from './pavement'
import {ground} from './ground'
import {relief} from './relief'
import {sky} from './sky'
import {places} from './places'

export {places}
export type {Place}
const byId=new Map(places.map(p=>[p.id,p]))
const home={name:'Manhattan',description:'The coach stays on its ordinary route.',accent:'#e6bf83'}
export function worldFor(id:string):Pick<Place,'name'|'description'|'accent'>{
  return byId.get(id)??home
}

/** Batches attach as they are constructed. Leaving during a build is
 * identical to leaving after arrival, including reflection disposal. */
function* arrive(w:World,d:District){
  sky(w)
  yield
  ground(w)
  yield
  kerbs(w,d.col.all)
  yield
  shafts(w.site)
  air(w)
  yield
  yield* relief(w)
  const work=w.place.build(w)
  if(work)yield* work
  yield
  pavement(w,d.col.all)
}

class Forecast {
  private direction=new T.Vector3()
  private light=new T.Color()
  private sky=new T.Color()
  private earth=new T.Color()
  private mist=new T.Color()
  private sun=1
  private fill=1
  private night=0
  private density=.003
  take(d:District){
    const {sky:{sun,hemi,fog,night}}=d
    this.direction.copy(sun.position).sub(sun.target.position)
    this.light.copy(sun.color)
    this.sky.copy(hemi.color)
    this.earth.copy(hemi.groundColor)
    this.mist.copy(fog.color)
    this.sun=sun.intensity
    this.fill=hemi.intensity
    this.night=night
    this.density=fog.density
  }
  /** The sky controller writes once per simulation step. On draws between
   * steps (seeking, photo mode, quitting), peel off the record's last
   * weather pass field by field. Never overwrite an intervening host edit. */
  restore(d:District,paint:Forecast){
    const {sky:{sun,hemi,fog}}=d
    const a=sun.position,b=sun.target.position,v=paint.direction
    if(v.x===a.x-b.x&&v.y===a.y-b.y&&v.z===a.z-b.z)a.copy(b).add(this.direction)
    if(paint.light.equals(sun.color))sun.color.copy(this.light)
    if(paint.sun===sun.intensity)sun.intensity=this.sun
    if(paint.sky.equals(hemi.color))hemi.color.copy(this.sky)
    if(paint.earth.equals(hemi.groundColor))hemi.groundColor.copy(this.earth)
    if(paint.fill===hemi.intensity)hemi.intensity=this.fill
    if(paint.mist.equals(fog.color))fog.color.copy(this.mist)
    if(paint.density===fog.density)fog.density=this.density
    if(paint.night===d.sky.night)d.sky.night=this.night
  }
}

/** One visit, one resource owner, no independent animation loop. The
 * driver and the vehicle remain in District.scene through the weather. */
export class AlbumWorlds {
  private world?:World
  private steps?:Generator<void>
  private saved=new Forecast()
  private local=new Forecast()
  private hidden:{node:T.Object3D;visible:boolean}[]=[]
  private clear=1
  private visited=false
  private marks?:Tracks

  constructor(private readonly district:District){}
  get substituted(){return !!this.world?.site.root.visible}
  get name(){return this.world?.place.name}
  get visibility(){return this.clear}
  get outing(){return this.substituted?this.world?.outing:undefined}
  // The route is known before the weather clears. Only the driver may
  // use this address early. Walkers still need the street to be present.
  get upcomingStop(){return this.world?.outing?.stop}
  get ready(){return !!this.world&&!this.steps}

  // A build can be warm in the background while the city is still visible.
  // Only weather on the far side of the actual windscreen reaches the sensor.
  get weather(){return this.substituted?this.world?.setting:undefined}
  get winter(){
    const cover=this.world?.setting.ground[0]
    return cover==='snow'||cover==='ice'
  }

  // The street clock ages the impressions. A seek or a new record
  // must never erase, revive or re-time prints under the passenger.
  footfall(time:number,p:{x:number;z:number},heading:number){
    const w=this.world
    if(!w||!this.substituted)return
    const visiting=w.outing?.contains(p)?w.outing:undefined
    const surface=visiting?.floor(p)
    if(surface)return surface
    const frost=this.winter
    if(!frost&&w.setting.air!=='rain'&&(w.setting.wet??0)<.73)return 'stone'
    const raised=!!visiting||platformLevel(p.x,p.z)-elevation(p.z)>.148
    if(raised){
      this.marks??=new Tracks(w.site.root)
      this.marks.place(time,p,heading,frost,undefined,visiting?.level??platformLevel)
    }
    return raised&&frost?'snow':'water'
  }

  private begin(p:Place){
    const d=this.district
    const {group,sun,hemi}=d.sky
    const replace=[d.scenery,d.weather.group,...group.children.filter(o=>o!==sun&&o!==hemi&&o!==sun.target)]
    this.hidden=replace.map(node=>({node,visible:node.visible}))
    const w=this.world=new World(p,d.light)
    w.site.root.visible=false
    d.scene.add(w.site.root)
    crosswind(w.site,d.scene)
    this.steps=arrive(w,d)
  }

  update(frame:SceneryFrame|null,bus:BusPhysics,roadTime:number,small:boolean,reduced:boolean,eye?:{x:number;z:number}):void{
    const d=this.district
    const place=frame&&byId.get(frame.id)
    // Sample after District.update. Also support a scrub/close before
    // the following simulation tick, when the district hasn't run yet.
    if(this.world&&this.world.mode===d.light)this.saved.restore(d,this.local)
    if(this.world&&(this.world.place!==place||this.world.mode!==d.light))this.release()
    if(!place||!frame)return
    this.saved.take(d)
    if(!this.world)this.begin(place)
    const w=this.world!,site=w.site,blend=clamp01(frame.blend)
    if(this.steps){
      const until=performance.now()+(blend<.27?1.49:3.23)
      let n=0
      do{
        if(this.steps.next().done){this.steps=undefined;break}
      }while(blend>=.43||(++n<3&&performance.now()<until))
    }
    this.clear=smooth(0,.434,Math.abs(blend-.5))
    site.root.visible=blend>=.5
    if(site.root.visible)this.visited=true
    for(const {node,visible} of this.hidden)node.visible=!site.root.visible&&visible
    site.u.cloud.value=1-this.clear
    this.marks?.update(roadTime)
    const ambient=frame.airTime??frame.time
    w.read(frame,reduced,ambient)
    site.update(bus,ambient,small,reduced,eye)
    // Site freezes its weather clock during reduced motion. The cache
    // used by film() still needs to see a change of light or a seek
    // even when the bus and the viewer are completely stationary.
    site.time=reduced?frame.time:ambient
    const L=site.light
    const {sun,hemi,fog}=d.sky
    if(blend>0){
      sun.position.sub(sun.target.position).multiplyScalar(1-blend).addScaledVector(L.direction,130*blend).add(sun.target.position)
      sun.color.lerp(L.sun,blend)
      sun.intensity=lerp(sun.intensity,L.intensity,blend)*(.31+.69*this.clear)
      hemi.color.lerp(L.ambient,blend)
      hemi.groundColor.lerp(L.ground,blend)
      hemi.intensity=lerp(hemi.intensity,L.fill,blend)
      d.sky.night=lerp(d.sky.night,L.dark,blend)
      fog.color.lerp(L.fog,blend)
      const density=small?Math.max(.0046,L.density):L.density
      fog.density=lerp(.053,lerp(fog.density,density,blend),this.clear)
    }
    site.u.fogTone.value.copy(fog.color)
    site.u.fogRate.value=fog.density
    this.local.take(d)
  }

  render(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,eco:boolean):void{
    const site=this.world?.site
    if(!site||renderer.getContext().isContextLost())return
    if(!this.visited)site.preload(renderer,camera,this.district.scene,eco)
    else if(this.substituted)for(const render of site.prepare)render(renderer,camera,eco)
  }

  private release(){
    for(const {node,visible} of this.hidden)node.visible=visible
    this.hidden=[]
    this.steps=undefined
    this.marks?.dispose()
    this.marks=undefined
    this.world?.site.dispose()
    this.world=undefined
    this.visited=false
    this.clear=1
  }
  dispose():void{
    if(this.world?.mode===this.district.light)this.saved.restore(this.district,this.local)
    this.release()
  }
}
