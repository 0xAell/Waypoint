import * as T from 'three'
import type {film} from './film'
import {promenade} from './promenade'
import {terraces} from './terrace'
import {orchards} from './orchard'
import {walks} from './walks'
import {locks} from './locks'
import {mosaic} from './mosaic'
import {airService} from './taxi'
import {skyway} from './skyway'
import {curtain} from './curtain'
import {atriums} from './atrium'
import {trees} from './deciduous'
import {terminalTrees} from './terminus'
import {forms,skin,towerLots,type Tower} from './canopy'
import {pin,scatter,type Pin} from './props'
import type {Site} from './site'

function skyscrapers(site:Site,towers:Tower[],glass:T.Material){
  for(const [key,form] of forms.entries()){
    const plots=towers.filter(p=>p.form===key)
    const pins=plots.map(({x,y,z,rx,rz,deck,height,finish,seed,floors,side})=>{
      const shift=side>3?1:.93
      const data=new T.Color().setRGB(finish,seed%617+1,floors)
      return pin(x,y+deck,z,0,[rx*shift,height,rz*shift],data)
    })
    scatter(site,'Canopy towers • '+form,skin(key),glass,pins,{far:244,cast:true,mirror:true})
    scatter(site,'Canopy towers beyond • '+form,skin(key,18,8),glass,pins,{near:244,far:966,mirror:true})
  }
}

export function* canopy(site:Site,timber:Pin[],shade:(pins:Pin[],w:number,h:number)=>void,image:ReturnType<typeof film>){
  const lots=towerLots()
  const glass=curtain(site)
  skyscrapers(site,lots,glass)
  yield
  atriums(site,lots,glass)
  yield
  yield* promenade(site,lots)
  yield
  yield* skyway(site)
  yield
  yield* airService(site,lots)
  yield
  const plants=locks(site,image)
  yield
  yield* walks(site,shade)
  mosaic(site,timber)
  yield
  orchards(site,plants)
  yield
  const gardens=yield* terraces(site,lots)
  yield
  yield* trees(site,timber,plants.concat(terminalTrees()),gardens)
  shade(timber,4.33,4.59)
}
