import * as T from 'three'
import {Rng} from '../core/math'
import {elevation,FIFTH,half,MADISON} from '../manhattan/line'
import {verge} from './verge'
import {coast} from './skerries'
import {navigationLights} from './beacons'
import {settlements,village} from './village'
import {ropeway} from './ropeway'
import {flurries} from './snow'
import {mountains} from './relief'
import {pines} from './pines'
import {blocks} from './surface'
import {pin,type Pin} from './props'
import type {Site} from './site'

export function* pass(site:Site,timber:Pin[],shade:(pins:Pin[],w:number,h:number)=>void){
  const ridge=yield* mountains(site)
  yield
  const rng=new Rng(718600)
  const spots=timber.slice()
  const homes=settlements()
  for(const {a,b} of blocks()){
    for(const [l,r] of [[FIFTH+half(FIFTH)+10,MADISON-half(MADISON)-10],[MADISON+half(MADISON)+10,245]]){
      const n=rng.int(4,8)
      for(let i=0;i<n;i++){
        const x=rng.range(l+8,r-8),z=rng.range(a+8,b-8)
        for(let j=0,count=rng.int(5,11);j<count;j++){
          const dx=rng.range(-6,6),dz=rng.range(-6,6)
          if(homes.some(p=>Math.abs(p.x-x-dx)<8.27*p.scale&&Math.abs(p.z-z-dz)<8.27*p.scale))continue
          const y=elevation(z+dz)+.13
          const k=rng.range(.67,2.17),f=rng.range(.62,1)
          spots.push(pin(x+dx,y,z+dz,rng.range(0,6.28),[k,k*rng.range(.94,1.22),k],new T.Color(f,f,f)))
        }
      }
    }
  }
  yield
  yield* navigationLights(site)
  const shores=yield* coast(site)
  yield
  yield* pines(site,spots.concat(shores),ridge)
  yield
  flurries(site)
  yield* ropeway(site)
  yield
  village(site,homes)
  yield
  yield* verge(site,homes)
  shade(spots,6.18,7.94)
  shade(homes.map(h=>pin(h.x,elevation(h.z),h.z)),25,24)
}
