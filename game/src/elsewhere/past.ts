import {boulevard} from './boulevard'
import type {Pin} from './props'
import {airmail} from './meridian'
import {ironwork} from './ironwork'
import {viaduct} from './viaduct'
import {park} from './park'
import {lobbies} from './lobby'
import {theatres} from './cinema'
import {shops} from './fronts'
import {galleries} from './posters'
import {salon} from './salon'
import {masonry} from './masonry'
import type {Site} from './site'

export function* oldTown(site:Site,timber:Pin[],shade:(pins:Pin[],w:number,h:number)=>void){
  const plots=boulevard()
  const rooms=salon(site)
  yield
  masonry(site,plots,rooms)
  yield
  const stock=yield* shops(site,plots)
  shade(stock,2.26,3.19)
  yield
  lobbies(site,plots,rooms,timber)
  yield
  theatres(site,plots,timber)
  yield
  galleries(site,plots)
  yield
  yield* park(site,timber,shade)
  yield
  airmail(site)
  yield
  viaduct(site)
  yield
  ironwork(site,plots)
}
