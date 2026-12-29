import * as T from 'three'
import {clamp01,lerp,smooth} from '../core/math'
import type {BusPhysics} from '../bus/physics'
import type {District} from '../manhattan/district'
import type {Place} from './atlas'
import {crosswind} from './crosswind'
import {horizon} from './horizon'
import {pass} from './alpine'
import {Site} from './site'
import {water} from './water'
import {lightOnStreet,shafts} from './light'
import {fixtures} from './fixtures'
import {canopy} from './future'
import {oldTown} from './past'
import {farms,windmills} from './works'
import {chart} from './shelf'
import {garden} from './garden'
import {grounds} from './breach'
import {skimmers} from './skimmers'
import {tenders} from './tender'
import {marine} from './marine'
import {rays} from './rays'
import {reefs} from './reefs'
import {quays} from './quays'
import {flight} from './flight'
import {oreFields,outpost} from './outpost'
import {canyon} from './stone'
import {workers} from './crawler'
import {street} from './road'
import {headboards,termini} from './terminus'

export {destinations, type Place} from './atlas'
type Host=Pick<District,'scene'|'light'|'sky'|'weather'|'col'>&{readonly scenery:T.Group}

// Only the chosen destination is built. Each piece joins the hidden
// group at once so that even an interrupted departure has one owner.
function* arrive(site:Site,D:Host){
  const {place}=site
  horizon(site)
  const image=street(site)
  yield
  const {timber,lamps,footings}=fixtures(site,D.col.all)
  const shade=lightOnStreet(site,lamps,footings)
  shafts(site)
  yield
  if(place==='future')yield* canopy(site,timber,shade,image!)
  if(place==='past')yield* oldTown(site,timber,shade)
  if(place==='ember'){
    const lots=oreFields()
    const ground=yield* canyon(site,shade,lots)
    yield
    yield* outpost(site,timber,shade,lots)
    yield
    yield* workers(site,ground)
    yield
    flight(site)
  }
  if(place==='alpine')yield* pass(site,timber,shade)
  if(place==='tide'){
    const {islands,ledges}=yield* reefs(site)
    yield
    yield* garden(site,islands,ledges)
    yield
    rays(site)
    const paint=marine(site)
    windmills(site,paint)
    yield
    yield* quays(site,timber,shade,paint)
    yield
    const piers=farms()
    const hits=skimmers(site,grounds([...islands,...piers]))
    yield
    yield* tenders(site,piers,hits)
    const shelf=yield* chart(islands,piers,site.light.direction)
    water(site,shelf,hits)
  }
  if(place==='alpine')water(site)
  yield
  termini(site)
  headboards(site)
}

/** A weather change surrounds the live journey. Scenery is the only
 * substitution. The driver, signal heads, route and clock remain in situ. */
export class Landscape {
  private site?:Site
  private building?:Generator<void>
  private localWeather?:()=>void
  private restore?:()=>void
  private clear=1
  private visited=false
  get place():Place|null{return this.site?.place??null}
  get substituted(){return this.site?.root.visible??false}
  get visibility(){return this.clear}

  constructor(private readonly district:Host){}

  private begin(place:Place){
    const D=this.district
    const {sun,hemi,group,fog}=D.sky
    const objects=[D.scenery,...group.children.filter(o=>o!==sun&&o!==hemi&&o!==sun.target)]
    if(place!=='past'&&place!=='future')objects.push(D.weather.group)
    const visible=objects.map(o=>o.visible)
    const direction=sun.position.clone(),light=sun.color.clone(),origin=sun.target.position.clone()
    const ambient=hemi.color.clone(),bounce=hemi.groundColor.clone()
    const mist=fog.color.clone(),mode=D.light
    let strength=sun.intensity,fill=hemi.intensity,density=fog.density
    this.localWeather=()=>{
      origin.copy(sun.target.position)
      direction.copy(sun.position)
      light.copy(sun.color)
      strength=sun.intensity
      ambient.copy(hemi.color)
      bounce.copy(hemi.groundColor)
      fill=hemi.intensity
      mist.copy(fog.color)
      density=fog.density
    }
    this.restore=()=>{
      objects.forEach((o,i)=>o.visible=visible[i])
      // District.update refreshes these every simulation step. Dispose
      // can also happen directly from a menu with no intervening step.
      if(mode!==D.light)return
      sun.position.copy(sun.target.position).sub(origin).add(direction)
      sun.color.copy(light)
      sun.intensity=strength
      hemi.color.copy(ambient)
      hemi.groundColor.copy(bounce)
      hemi.intensity=fill
      fog.color.copy(mist)
      fog.density=density
    }
    const site=this.site=new Site(place,D.light)
    this.building=arrive(site,D)
    site.root.visible=false
    D.scene.add(site.root)
    crosswind(site,D.scene)
    site.move.push(()=>{
      for(let i=0;i<objects.length;i++)objects[i].visible=!site.root.visible&&visible[i]
    })
  }

  /** Immediately after District.update, record the local forecast before
   * blending it. The sun keeps moving over Manhattan while the bus is
   * away, including on the tick that brings the street back. */
  update(place:Place|null,blend:number,bus:BusPhysics,roadTime:number,small:boolean,reduced:boolean){
    this.localWeather?.()
    if(this.site&&(this.site.place!==place||this.district.light!==this.site.mode))this.dispose()
    if(!place)return
    const initial=!this.site
    if(initial)this.begin(place)
    const site=this.site!,D=this.district
    const {sun,hemi,fog}=D.sky
    const t=clamp01(blend)
    // Spend a small slice of each approach frame, ensuring a late
    // restore into an active trip also has all its scenery immediately.
    if(this.building&&(!initial||t>.025)){
      const until=performance.now()+(t<.25?1.46:3.24)
      let steps=0
      do{
        if(this.building.next().done){
          this.building=undefined
          break
        }
      }while(t>.38||(++steps<3&&performance.now()<until))
    }
    this.clear=smooth(0,.43,Math.abs(t-.5))
    site.root.visible=t>=.5
    if(site.root.visible)this.visited=true
    site.u.cloud.value=1-this.clear
    site.update(bus,roadTime,small,reduced)
    const L=site.light
    if(t===1){
      sun.position.copy(sun.target.position).addScaledVector(L.direction,130)
      sun.color.copy(L.sun)
      sun.intensity=L.intensity
      hemi.color.copy(L.ambient)
      hemi.groundColor.copy(L.ground)
      hemi.intensity=L.fill
      fog.color.copy(L.fog)
      fog.density=L.density
    }else if(t>0){
      sun.position.sub(sun.target.position).multiplyScalar(1-t).addScaledVector(L.direction,130*t).add(sun.target.position)
      sun.color.lerp(L.sun,t)
      sun.intensity=lerp(sun.intensity,L.intensity,t)*(.32+.68*this.clear)
      hemi.color.lerp(L.ambient,t)
      hemi.groundColor.lerp(L.ground,t)
      hemi.intensity=lerp(hemi.intensity,L.fill,t)
      fog.color.lerp(L.fog,t)
      fog.density=lerp(.055,lerp(fog.density,L.density,t),this.clear)
    }
    site.u.fogRate.value=fog.density
    site.u.fogTone.value.copy(fog.color)
  }

  render(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,eco:boolean){
    if(!this.site||renderer.getContext().isContextLost())return
    if(!this.visited)this.site.preload(renderer,camera,this.district.scene,eco)
    else if(this.substituted)for(const f of this.site.prepare)f(renderer,camera,eco)
  }

  dispose(){
    this.restore?.()
    this.restore=undefined
    this.localWeather=undefined
    this.building=undefined
    this.site?.dispose()
    this.visited=false
    this.site=undefined
    this.clear=1
  }
}
