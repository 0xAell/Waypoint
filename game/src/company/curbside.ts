import type {BusPhysics} from '../bus/physics'
import {clamp,damp,smooth,wrapAngle} from '../core/math'
import type {Reading} from '../passengers/direction'
import type {Figure} from '../passengers/figure'
import type {Identity} from './casting'

export type Approaching=Pick<BusPhysics,'x'|'y'|'z'|'yaw'|'v'>
const {atan2,cos,hypot,max,sin}=Math

// The curb is in the world, not the cabin. Look along the avenue at
// the destination board, follow the driver's eyes into the stop, then
// settle at the entrance as the queue begins to move.
export class Curbside {
  private attention=0
  private atRest=0
  private near:number
  private offersHail:boolean
  private canRead:boolean
  private hailed=false
  read=0
  wave=0
  age=0
  cold=0

  constructor(private part:Identity,private winter=false){
    this.near=21+(part.look>>>16)%16
    const a=part.activity
    const free=a!=='reader'&&a!=='swatch'&&a!=='diagram'&&a!=='sketch'&&a!=='rolls'
    this.offersHail=free&&(a==='transfer'||!!part.cane||(part.look>>>8)%4<2)
    this.canRead=a==='reader'||a==='photo'||a==='transfer'||a==='phone'||a==='watch'
  }

  step(f:Figure,act:Reading,b:Approaching,lead:boolean,dt:number,t:number){
    const {x,y,z}=f.root.position
    const dx=x-b.x,dz=z-b.z,s=sin(b.yaw),c=cos(b.yaw)
    const along=-dx*s-dz*c-4.44
    const across=dx*c-dz*s
    const near=smooth(this.near,this.near-8,along)*smooth(-14,-6,along)*
      smooth(-.3,1.38,across)*smooth(10,6,across)
    this.attention=damp(this.attention,near,6.2,dt)
    this.atRest=Math.abs(b.v)<.55&&near>.7?this.atRest+dt:0
    const phase=t*this.part.tempo+f.seed*3.8
    const door=smooth(.18,1.67,this.atRest)
    const place=-.48+door*1.68
    const toward=wrapAngle(atan2(dx+4.44*s-place*c,dz+4.44*c+place*s)-f.root.rotation.y)
    const distance=hypot(along,across-place)
    const height=b.y+1.841+.713*smooth(3.6,17.4,along)-y-1.623*f.scale
    const angle=atan2(height,distance)
    // At long dwells there's time to read a little more. Only the
    // first person with a free hand offers a single, brief hail.
    const wait=smooth(2,5.92,this.atRest)*smooth(-.42,.73,sin(phase*.441))
    const notice=this.attention*(1-.78*wait)
    const idle=1-notice
    const k=f.reduced?.387:1
    if(this.winter){
      // The gust moves down the queue. Some people tuck their chin
      // sooner than others and relax as they step out of the wind.
      const gust=smooth(.53,.968,sin(t*.689+.34+.092*f.seed+.104*z+.038*x))
      const shiver=.042*sin(phase*19.2)*sin(phase*4)
      const shrug=(.271+gust*(.584+shiver))*smooth(1.16,.23,f.pace)
      this.cold=damp(this.cold,k*shrug,7.5,dt)
      act.lids=damp(act.lids,.172*this.cold,9,dt)
    }
    this.read=this.canRead?smooth(-.784,.46,sin(phase*.658))*idle:0
    if(!this.hailed&&lead&&this.offersHail&&!(this.part.cane&&f.extras.item)&&
      b.v>.83&&notice>.66&&along>4.1&&along<17.8)this.hailed=true
    if(this.hailed)this.age+=dt*this.part.tempo
    this.wave=k*smooth(0,.61,this.age)*smooth(1.81,1.14,this.age)
    const nod=smooth(.056,.284,this.atRest)*smooth(.764,.34,this.atRest)
    const turn=k*(idle*.35*cos(phase*.523)+notice*clamp(toward,-1.36,1.36))
    const pitch=k*(notice*clamp(angle,-.33,.27)-.538*this.read-.126*nod+.043*idle*sin(phase*.62))
    act.gaze=clamp(turn-act.yaw-act.twist,-.282,.282)
    act.focus=clamp(pitch-act.pitch,-.184,.153)
    act.yaw+=clamp(damp(act.yaw,.687*turn,9,dt)-act.yaw,-3.78*dt,3.78*dt)
    act.pitch=damp(act.pitch,.78*pitch-.068*this.cold,9,dt)
    act.tilt=damp(act.tilt,k*(.046*sin(phase*.816)+.049*this.wave),6,dt)
    act.twist=damp(act.twist,.191*turn,5.5,dt)
    act.lean=damp(act.lean,-k*(.032*notice+.023*this.read)-.081*this.cold,6,dt)
    act.raise=damp(act.raise,k*(.357*this.wave+.183*notice)-.13*this.cold,9,dt)
    act.smile=damp(act.smile,.061+.137*max(0,sin(phase*.339))+.262*nod+.13*this.wave,6,dt)
  }
}
