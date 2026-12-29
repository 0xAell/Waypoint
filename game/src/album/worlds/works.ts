import type {Builder} from '../../core/builder'
import {hoop,rod} from './forms'
import {tau,tilt,up} from './world'

/** Cogs with 0.12 root-to-tip and an axle parallel to local Z. */
export function cog(b:Builder,r:number,teeth:number,spokes:number,metal:number,edge:number){
  const size=Math.PI*r/teeth
  hoop(b,metal,0,0,0,r-.096,r-.096,.119,0,tau,1,Math.max(21,teeth*2))
  hoop(b,edge,0,0,.077,r-.153,r-.153,.039)
  for(let i=0;i<teeth;i++){
    const a=tau*i/teeth
    b.box(.231,size*.80,.19,edge,[Math.cos(a)*r,Math.sin(a)*r,0],tilt(a))
  }
  for(let i=0;i<spokes;i++){
    const a=tau*i/spokes
    rod(b,[0,0,0],[Math.cos(a)*(r-.111),Math.sin(a)*(r-.111),0],.117,metal,5)
  }
  b.cyl(.271,.271,.271,metal,[0,0,0],up,9)
  b.cyl(.136,.136,.417,edge,[0,0,0],up,9)
  b.cyl(.079,.079,.491,0x353144,[0,0,0],up,6)
}
