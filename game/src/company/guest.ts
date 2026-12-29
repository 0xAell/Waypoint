import {Euler,Quaternion,Vector3} from 'three'
import type {Seat} from '../bus/model'
import {SeatPose} from '../bus/seatPose'
import {clamp,damp,lerp,smooth} from '../core/math'
import {Reading} from '../passengers/direction'
import type {Figure} from '../passengers/figure'
import type {CompanyContext,Response} from './company'
import {move,reach} from './hands'
import type {Performance} from './performance'

const {abs,sin,max,PI}=Math
const lift=(age:number,start:number,end:number)=>smooth(start,start+.41,age)*smooth(end,end-.72,age)
const up=new Vector3(0,1,0),point=new Vector3(),normal=new Vector3()
const turn=new Quaternion(),delta=new Quaternion(),rotation=new Euler()
const glass=new Quaternion().setFromEuler(new Euler(.5,-.411,0))
const ring=new Vector3(0,0,-.209).applyQuaternion(glass).add(new Vector3(-.018,-.046,-.029))
const upright=new Quaternion().setFromEuler(new Euler(PI/2,0,0)).multiply(glass.invert())

// The same fare still has an ordinary appearance from the street.
// Inside, four guests can react without surrendering their belongings
// or borrowing a voice from the regular passengers.
export class Guest extends Reading {
  private action=0
  private makeRoom=0
  private fold=0

  constructor(readonly name:string,readonly figure:Figure,private outside:Figure,private seat:Seat,private player:Performance){
    super()
    const f=figure
    f.sit=f.sitTarget=1
    f.acting=this
    f.onboard=f.focus=true
    f.seatPose=new SeatPose()
    f.seatSide=Math.sign(seat.x)
  }

  respond(q:Response,c:CompanyContext,dt:number,t:number){
    const f=this.figure,a=this.player
    const first=q.event==='handover',again=q.event==='again'
    const sudden=q.event==='rough'||q.event==='break'
    const greet=q.event==='greet'||q.event==='thanks'||q.event==='return'||q.event==='reboard'
    const time=q.time
    const energy=c.reduced?.37:1
    const attention=q.event==='idle'?0:lift(time,0,again?2.67:4.83)
    const motion=first?lift(time,.28,3.71):again?.75*lift(time,.21,2.31):greet?.72*lift(time,.18,2.68):
      sudden?.89*lift(time,0,1.41):.48*attention
    this.action=damp(this.action,motion*energy,11,dt)
    const passing=c.position==='aisle'&&c.z!==undefined?smooth(1.74,.69,abs(c.z-q.z)):0
    const tight=this.outside.seatPose?.company(f.seatSide)??0
    // A brim and a pair of antennae need more space than a coat. Let
    // the traveller turn away a little as the driver comes alongside.
    // The glowing tips of the antennae reach into the rack behind the
    // seat. When someone takes the window one row back, the moth draws
    // them together so they can both follow the programme.
    if(f.role==='wick'){
      const behind=(c.z??0)-this.seat.z
      const reading=c.viewing&&(c.x??0)*this.seat.x>0&&behind>.36&&behind<1.1
      this.fold=damp(this.fold,reading?1:0,8,dt)
    }
    this.makeRoom=passing*lerp(f.role==='wick'?.59:.448,.197,tight)
    const eyes=max(attention,passing,c.event&&c.event!=='ordinary'?.89:0)
    const idle=t*.529+f.seed*.248
    this.yaw=lerp((-.135*f.seatSide+.237*sin(idle))*energy,a.yaw,eyes)
    this.pitch=lerp(.043*energy*sin(idle*1.821),a.pitch,eyes)
    this.tilt=a.tilt*(f.role==='kappa'?.22:.754)
    this.lean=a.lean*.68
    this.twist=a.twist*.74
    this.gaze=a.gaze*eyes
    this.focus=a.focus*eyes
    this.raise=a.raise
    this.arch=a.arch
    this.lids=a.lids*eyes
    this.smile=a.smile
    if(f.role==='kappa'){
      this.pitch*=.21
      this.lean-=.093*lift(time,.61,1.68)*motion*energy
    }
    if(f.role==='tock'){
      this.pitch=clamp(this.pitch,-.289,.373)
      this.raise+=.29*this.action
      this.arch+=.41*this.action
    }
    if(f.role==='driver'){
      this.smile+=.42*this.action
      this.pitch-=.106*lift(time,.79,1.88)*this.action
    }
    if(f.role==='wick')this.tilt-=.097*this.action
  }

  pose(dt:number,t:number){
    const f=this.figure,source=this.outside
    f.root.position.copy(source.root.position)
    f.root.quaternion.copy(source.root.quaternion)
    f.swayX=source.swayX
    f.swayZ=source.swayZ
    f.reduced=source.reduced
    for(const [i,leg] of f.legs.entries()){
      leg.raise=source.legs[i].raise
      leg.pitch=source.legs[i].pitch
    }
    f.seatPose?.follow(f,this.seat,dt,this.makeRoom)
    f.update(dt,t)
    const {extras:e}=f
    const w=this.action
    if(f.role==='kappa'){
      // Keep the crown level, then let the surface inside the shallow
      // dish take the last few degrees of roll as the bus turns.
      turn.copy(f.hips.quaternion).multiply(f.torso.quaternion)
      normal.copy(up).applyQuaternion(f.head.quaternion)
      point.set(.136*f.swayZ,1,-.083*f.swayX).normalize().applyQuaternion(turn.invert())
      delta.setFromUnitVectors(normal,point)
      turn.identity().slerp(delta,.791)
      f.head.quaternion.premultiply(turn)
      e.water.quaternion.setFromUnitVectors(up,point.applyQuaternion(turn.copy(f.head.quaternion).invert()))
    }
    if(this.fold>.001)for(const d of [-1,1]){
      const a=d>0?e.feelerR:e.feelerL
      a.rotation.z+=d*.48*this.fold
      a.rotation.x-=1.39*this.fold
    }
    if(w<.001)return
    if(f.role==='wick'){
      for(const d of [-1,1]){
        const feather=d>0?e.feelerR:e.feelerL,wing=d>0?e.foldR:e.foldL
        feather.rotation.z-=d*w*(.271+.049*sin(t*7.71+d))
        feather.rotation.x+=w*.19
        wing.rotation.z+=d*w*.231
        wing.scale.x*=1-.23*w
      }
    }
    for(const arm of f.sleeves){
      const d=arm.side
      switch(f.role){
        case 'tock':
          if(d>0){
            // The ring and its handle share a wrist. Solve back from
            // the actual lens centre, close to the eye behind the rim.
            turn.copy(f.head.quaternion).multiply(upright)
            point.set(.065,.02,-.291).applyQuaternion(f.head.quaternion).add(f.head.position)
              .sub(normal.copy(ring).applyQuaternion(turn))
            rotation.setFromQuaternion(turn,'ZYX')
            move(arm,w,[clamp(point.x,-.051,.143),clamp(point.y,.477,.703),clamp(point.z,-.332,-.173)],
              [.048,-1,.047],[rotation.x,rotation.y,rotation.z])
          }else move(arm,w*.83,[-.082,.256,-.259],[-.078,-1,.034],[2.17,-.276,.538])
          break
        case 'wick':
          move(arm,w,[d*.13,.372+.011*sin(t*4+d),-.229],[d*.028,-1,.011],[2.838,d*.131,d*.268])
          break
        case 'kappa':
          reach(arm,f.head,[d*.171,.217,-.078],[-d*.006,-.106,0],[3.417,d*.291,d*.893],.31,w)
          break
        case 'driver':
          // Leave the other hand on the stick. The existing solver
          // keeps its ferrule on the floor even when the coach pitches.
          if(d<0)reach(arm,f.head,[-.121,.121,-.202],[.013,-.124,-.037],[3.514,-.194,-.931],-.128,w)
          break
      }
    }
  }
}
