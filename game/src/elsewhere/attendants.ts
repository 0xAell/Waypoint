import * as T from 'three'
import {Builder} from '../core/builder'
import {brass,charcoal,floor,porcelain,silver} from './atrium'
import {publish,transitBatch} from './lifts'
import {armLength,tender,type AirLine} from './skyports'
import type {Site} from './site'

const tire=0x131e29,paint=0xf5a54a,rim=0xc56529,sea=0x287879
const across:[number,number,number]=[0,0,Math.PI*.5]

function trolley(){
  const shell=new Builder('indexed'),wheel=new Builder('indexed')
  shell.box(.589,.21,.891,tire,[0,.257,0])
  shell.box(.668,.23,.924,paint,[0,.447,0])
  shell.box(.641,.093,.917,porcelain,[0,.588,0])
  shell.box(.512,.072,.704,sea,[0,.649,0])
  shell.box(.148,.524,.431,charcoal,[-.111,.894,0])
  shell.box(.208,.443,.316,rim,[.148,.891,0])
  shell.box(.201,.305,.321,porcelain,[.164,.927,0])
  shell.cyl(.021,.026,.46,silver,[.16,1.316,0],undefined,6)
  shell.cyl(.061,.069,.086,tire,[.16,1.526,0],undefined,8)
  for(const s of [-1,1]){
    shell.box(.47,.091,.039,charcoal,[0,.518,s*.465])
    shell.box(.077,.066,.047,0xd1fbff,[-.131,.518,s*.471])
    shell.box(.077,.066,.047,0xd1fbff,[.131,.518,s*.471])
    for(const dir of [-1,1]){
      shell.box(.088,.05,.147,tire,[s*.296,.406,dir*.236])
      shell.box(.093,.029,.141,brass,[s*.292,.508,dir*.236])
    }
    shell.box(.033,.261,.056,sea,[.263,.92,s*.077])
  }
  for(let i=0;i<4;i++)shell.box(.042,.034,.171,floor,[.32,.389+.037*i,0])
  wheel.cyl(.141,.141,.139,tire,[0,0,0],across,11)
  for(const s of [-1,1]){
    wheel.cyl(.093,.093,.024,silver,[s*.073,0,0],across,9)
    wheel.cyl(.048,.048,.021,charcoal,[s*.091,0,0],across,6)
    wheel.box(.034,.04,.017,brass,[s*.084,.072,0])
  }
  return {shell,wheel}
}

function linkage(){
  const link=new Builder('indexed'),head=new Builder('indexed')
  const light=new Builder('indexed')
  for(const side of [-1,1]){
    link.box(armLength,.061,.039,brass,[0,0,.099*side])
    link.box(.247,.031,.052,rim,[0,0,.099*side])
    for(const s of [-1,1])link.cyl(.041,.041,.067,silver,[s*armLength*.5,0,.099*side],[Math.PI*.5,0,0],7)
    head.box(.159,.127,.103,silver,[.012,.177,.116*side])
    head.box(.172,.066,.114,tire,[-.026,.174,.113*side])
  }
  head.box(.134,.304,.261,floor,[0,.126,0])
  head.box(.107,.179,.229,sea,[-.091,.127,0])
  head.box(.051,.113,.172,brass,[-.161,.136,0])
  light.cyl(.047,.062,.093,0xffffff,[.16,1.603,0],undefined,8)
  light.box(.091,.044,.192,0xffffff,[.326,.549,0])
  return {link,head,light}
}

export function attendants(site:Site,lines:AirLine[]){
  const n=lines.length
  const {shell,wheel}=trolley(),{link,head,light}=linkage()
  const carts=transitBatch(site,'Dock attendants',shell,site.paint,n)
  const wheels=transitBatch(site,'Trolley wheels',wheel,site.paint,n*4)
  const arms=transitBatch(site,'Battery links',link,site.paint,n*10)
  const sockets=transitBatch(site,'Battery contacts',head,site.paint,n)
  const signals=transitBatch(site,'Charging lamps',light,site.lit,n)
  const amber=new T.Color(0xff9826).multiplyScalar(2.149)
  const ready=new T.Color(0x46ffca).multiplyScalar(1.871)
  const dye=new T.Color()
  signals.setColorAt(0,ready)
  signals.instanceColor!.setUsage(T.DynamicDrawUsage)
  const at=new T.Matrix4(),local=new T.Matrix4(),part=new T.Matrix4()
  site.move.push(()=>{
    let i=0,j=0,k=0
    const far=site.small?84:149
    for(const line of lines){
      const dock=line.port!
      if((dock.x-site.focus.x)**2+(dock.z-site.focus.z)**2>far*far)continue
      const cart=tender(line,site.time)
      const {depth,side,rise}=cart
      at.makeRotationY(cart.yaw)
      at.setPosition(dock.x+cart.x,dock.y+.023,dock.z+cart.z)
      carts.setMatrixAt(i,at)
      signals.setMatrixAt(i,at)
      signals.setColorAt(i,dye.copy(amber).lerp(ready,cart.link))
      local.makeTranslation(-.169-depth,.717,0)
      sockets.setMatrixAt(i++,part.multiplyMatrices(at,local))
      for(const dx of [-1,1])for(const dz of [-1,1]){
        local.makeRotationX(cart.angle)
        local.setPosition(dx*.32,.141,dz*.296)
        wheels.setMatrixAt(k++,part.multiplyMatrices(at,local))
      }
      for(const dir of [-1,1]){
        local.makeRotationZ(dir*Math.atan2(rise,side))
        for(let h=0;h<5;h++){
          local.setPosition(-.169-(h+.5)*side,.717+rise*.5,dir*.032)
          arms.setMatrixAt(j++,part.multiplyMatrices(at,local))
        }
      }
    }
    for(const mesh of [carts,signals,sockets])publish(mesh,i)
    signals.instanceColor!.needsUpdate=true
    publish(wheels,k)
    publish(arms,j)
  })
}
