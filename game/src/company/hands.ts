import {Euler,Quaternion,Vector3,type Bone} from 'three'
import {damp,lerp,smooth} from '../core/math'
import {pose as resolve} from '../passengers/gestures'
import type {Arm,Figure} from '../passengers/figure'
import type {Point,Side} from '../passengers/sculpt'
import type {Hand,Identity} from './casting'
import type {CompanyLine,Response} from './company'
import type {Beat} from './scenes'
import {gripAngle,handleAt,plant} from './cane'
import {Coffee} from './coffee'
import {PageTurn} from './page'
import {sketch} from './sketch'
import {Presentation} from './pass'
import {caneSide,edges,penTip,type Edge} from './objects'

const {abs,sin,cos,max}=Math
const wrist=new Vector3(),touch=new Vector3(),pivot=new Vector3()
const mark=new Vector3(),tip=new Vector3(),axis=new Vector3()
const align=new Quaternion()
const coat=new Quaternion(),sleeve=new Quaternion(),cuff=new Quaternion()
const angle=new Euler(),rotation=new Quaternion()
const elbowAt=new Vector3(),from=new Vector3(),out=new Vector3(),target=new Vector3()
const plane=new Vector3(),endPlane=new Vector3(),direction=new Vector3()
const over=new Vector3()
const earPath=new Vector3(-.034,.122,-.071)
const current=new Quaternion(),goal=new Quaternion()
const pulse=(t:number,a:number,b:number,rise=.36,fall=.48)=>smooth(a,a+rise,t)*smooth(b,b-fall,t)
interface Cue {
  response:Response
  line:CompanyLine|null
  age:number
  extent:number
  attention:number
  check:number
  sip:number
  taste:number
  talk:number
  gather:number
  sighting:number
  water:number
  scene?:Beat
  show?:number
  toast?:number
  toward:number
  together:boolean
}

function curl(bone:Bone,at:number,z:number,x=0){
  bone.rotation.set(x,0,z)
  pivot.set(0,at,0)
  bone.position.copy(pivot).applyQuaternion(bone.quaternion).negate().add(pivot)
}

function fingers(arm:Arm,bend:number,index=bend){
  const y=-.063*(arm.palmScale??1)
  curl(arm.fingers,y,-arm.side*bend)
  if(arm.index)curl(arm.index,y,-arm.side*index)
}

function point(arm:Arm,amount:number){
  const d=arm.side
  const closed=-d*arm.fingers.rotation.z
  const extended=-d*(arm.index?.rotation.z??0)
  fingers(arm,lerp(closed,1.16,amount),lerp(extended,-.207,amount))
  curl(arm.thumb,-.033,d*.334*amount,.118*amount)
}

// Blending the shoulder and forearm independently can straighten the
// arm mid-wave, sending the fingers through the seat ahead. Interpolate
// the hand itself with a small arc over the object, then solve both links.
export function move(arm:Arm,amount:number,point:Point,pole:Point,hand:Point,detour?:Vector3){
  if(amount<.001)return
  if(amount>.999)return resolve(arm,1,point,pole,hand)
  const {upper,elbow,wrist}=arm
  elbowAt.copy(elbow.position).applyQuaternion(upper.quaternion)
  current.copy(upper.quaternion).multiply(elbow.quaternion)
  from.copy(wrist.position).applyQuaternion(current).add(elbowAt)
  target.set(...point)
  // Blend the two elbow planes. Interpolating two elbow directions
  // can put the pole straight through the rising hand mid-gesture.
  plane.crossVectors(from,elbowAt).normalize()
  endPlane.crossVectors(direction.copy(target).sub(upper.position),out.set(...pole)).normalize()
  plane.lerp(endPlane,amount)
  const high=smooth(.419,.592,max(from.y+upper.position.y,target.y))
  from.add(upper.position).lerp(target,amount)
  const arc=sin(Math.PI*amount)
  from.x+=arm.side*.014*arc
  from.z-=(.033+.027*high)*arc
  if(detour)from.addScaledVector(detour,4*amount*(1-amount))
  out.crossVectors(plane,direction.copy(from).sub(upper.position)).normalize()
  current.multiply(wrist.quaternion).slerp(goal.setFromEuler(angle.set(...hand,'ZYX')),amount)
  angle.setFromQuaternion(current,'ZYX')
  resolve(arm,1,[from.x,from.y,from.z],[out.x,out.y,out.z],[angle.x,angle.y,angle.z])
}

// Express a contact in the frame of the moving object. Subtract the
// exact contact point in the palm (or the tip of the pencil) before
// solving for the elbow. Both forearms can follow one turning page.
export function reach(arm:Arm,item:Bone,point:Point,palm:Point,angles:Point,pole=.092,amount=1,detour?:Vector3){
  rotation.setFromEuler(angle.set(...angles,'ZYX')).premultiply(item.quaternion)
  wrist.set(...point).applyQuaternion(item.quaternion).add(item.position)
    .sub(touch.set(...palm).applyQuaternion(rotation))
  angle.setFromQuaternion(rotation,'ZYX')
  move(arm,amount,[wrist.x,wrist.y,wrist.z],[arm.side*pole,-1,.071],[angle.x,angle.y,angle.z],detour)
}

// Save the contact, not just the name of the gesture. A new emergency
// can interrupt the transition between two already interrupted gestures.
function remember(arm:Arm){
  const {upper,elbow,wrist}=arm
  elbowAt.copy(elbow.position).applyQuaternion(upper.quaternion)
  current.copy(upper.quaternion).multiply(elbow.quaternion)
  from.copy(wrist.position).applyQuaternion(current).add(elbowAt).add(upper.position)
  angle.setFromQuaternion(current.multiply(wrist.quaternion),'ZYX')
  return {
    hand:[angle.x,angle.y,angle.z] as Point,
    position:from.toArray() as Point,
    pole:elbowAt.normalize().toArray() as Point,
  }
}

export class Hands {
  readonly payment:Presentation
  private actor?:Figure
  private cane?:Side
  private edge?:Edge
  private holding:Side
  private item?:Bone
  private phase=0
  private read=0
  private page?:PageTurn
  private bookmark=false
  private show=0
  private mic=0
  private ear=0
  private dropEar?:Vector3
  private mark?:Point
  private drawing=0
  private gesture?:Hand
  private acting=0
  private from?:ReturnType<typeof remember>[]
  private fade=0
  private release=.277
  private goal=new Vector3()
  private pitch=0
  private roll=0
  private yaw=0
  private sway=0
  private pocket=0
  private lowered=0
  private check=0
  private offerTime=0
  private coffee?:Coffee
  private swipe=0
  private scene?:Beat
  private toward=0
  private demonstration=0
  private shared=0

  constructor(private part:Identity){
    this.payment=new Presentation(part)
    if(part.activity==='cup')this.coffee=new Coffee()
    if(part.activity==='reader')this.page=new PageTurn(part)
    this.edge=edges[part.activity]
    this.holding=this.edge?.hand??(part.look%2?1:-1)
    this.cane=caneSide(part)
  }
  interrupt(f:Figure){
    this.from=f.sleeves.map(remember)
    const height=max(this.from[0].position[1],this.from[1].position[1])
    // A hand held high at the temple travels farther on the way back.
    const raised=this.gesture==='salute'||this.gesture==='brow'&&!!f.extras.rims
    this.release=.277+(raised?.305:.139)*smooth(.416,.651,height)
    this.dropEar=undefined
    if(this.ear>.01){
      // If interrupted halfway up, the hand is already clear of the
      // shoulder. Retrace the arc instead of taking a second one.
      const high=smooth(.59,.982,this.ear)
      this.dropEar=new Vector3(-.034*high,.122*high,.057-.128*high)
      this.release=.818
    }
    this.fade=0
  }

  blend(arm:Arm){
    const pay=this.payment
    if(pay.hold&&pay.hand===arm.side&&this.actor){
      const d=arm.side,size=arm.palmScale??1
      const palm:Point=[-d*.015*size,-.073*size,-.052*size]
      const edge:Point=[d*((this.part.card?.046:.052)-.004*size),0,-.13*(1-pay.out)]
      // Between the side of the coat and the pocket the hand is
      // empty. Start at the last pose at the curb. The walk cycle
      // underneath can send the cuff past a half-turn mid-reach.
      if(pay.hold<1){
        coat.copy(pay.start?.upper??arm.upper.quaternion)
        sleeve.copy(pay.start?.elbow??arm.elbow.quaternion)
        cuff.copy(pay.start?.wrist??arm.wrist.quaternion)
      }
      reach(arm,this.actor.extras.pass,edge,palm,[3.414,-d*1.433,d*.147],.137)
      if(pay.hold<1){
        arm.upper.quaternion.slerp(coat,1-pay.hold)
        arm.elbow.quaternion.slerp(sleeve,1-pay.hold)
        arm.wrist.quaternion.slerp(cuff,1-pay.hold)
      }
      fingers(arm,.52*pay.hold,.129*pay.hold)
      curl(arm.thumb,-.036,d*.147*pay.hold,-.051*pay.hold)
    }
    if(this.gesture==='point'&&this.acting&&this.part.activity!=='recorder'&&this.part.activity!=='sketch'&&
      arm.side!==this.cane&&arm.side!==(this.item?this.holding:this.actor?.seatSide))point(arm,this.acting)
    if(!this.from||this.cane===arm.side||this.edge&&this.holding===arm.side)return
    // A reader's finger is already returning along the loose edge. A
    // second blend toward its interrupted pose would cut across the leaf.
    if(this.bookmark&&this.page?.progress===0)return
    const p=this.from[arm.side<0?0:1]
    move(arm,smooth(1,0,this.fade),p.position,p.pole,p.hand,this.dropEar)
  }

  // Rotate the elbow around the line from the shoulder to the palm.
  // Keep knuckles on the page, cane or screen while a neighbour sits
  // down. The same solve keeps the other sleeve inside the glass.
  clearance(arm:Arm){
    const f=this.actor,pose=f?.seatPose
    if(!f||!pose||f.sit<.73)return
    // Give the shoulder a little travel when the hand is very near
    // it. June, for instance, draws back as the sketchbook goes up.
    if(arm.elbow.rotation.x>2.584){
      const p=remember(arm)
      const back=direction.copy(arm.upper.position).sub(target.set(...p.position))
      const span=back.length()
      if(span<.128){
        arm.upper.position.addScaledVector(back,(.128-span)/max(.001,span))
        move(arm,1,p.position,p.pole,p.hand)
      }
    }
    const d=arm.side,place=d*f.root.position.x
    const beside=pose.company(d)
    if(place<.7&&beside<.01)return
    const limit=place>.7?1.107:place+(place<-.7?.165:place<=0?.143:.117)
    const press=smooth(.73,.97,f.sit)*(place>.7?1:beside)
    const hips=f.hips,torso=f.torso
    const elbow=elbowAt.copy(arm.elbow.position).applyQuaternion(arm.upper.quaternion).add(arm.upper.position)
      .multiply(torso.scale).applyQuaternion(torso.quaternion).add(torso.position)
      .multiply(hips.scale).applyQuaternion(hips.quaternion).add(hips.position)
    const excess=(place+d*elbow.x*f.scale-limit)*press
    if(excess<.0001)return
    const p=remember(arm)
    // Reachable elbows form a circle perpendicular to the wrist
    // vector. Project the side wall onto that plane to find the
    // nearest point on the circle that clears the sleeve.
    axis.set(...p.position).sub(arm.upper.position).normalize()
    plane.set(d*f.scale,0,0).applyQuaternion(align.copy(hips.quaternion).invert()).multiply(hips.scale)
      .applyQuaternion(align.copy(torso.quaternion).invert()).multiply(torso.scale)
    plane.addScaledVector(axis,-plane.dot(axis))
    out.set(...p.pole)
    out.addScaledVector(axis,-out.dot(axis))
    const span=plane.length()*out.length()*(-arm.elbow.position.y)
    if(span<.00001)return
    plane.normalize()
    out.normalize()
    const before=out.dot(plane),after=max(-1,before-excess/span)
    out.addScaledVector(plane,-before).normalize().multiplyScalar(Math.sqrt(max(0,1-after*after)))
      .addScaledVector(plane,after)
    move(arm,1,p.position,[out.x,out.y,out.z],p.hand)
  }

  step(f:Figure,dt:number,phase:number,cue?:Cue,curb=0){
    this.actor=f
    // A quiet shift or the other person standing up can cut a scene
    // short with the speaker's fingers still at eye level.
    if(this.demonstration>.03&&this.scene?.hand!==cue?.scene?.hand)this.interrupt(f)
    if(this.from){
      this.fade+=dt/this.release
      if(this.fade>=1)this.from=undefined
    }
    const r=cue?.response,h=r?.gesture
    const a=this.acting=cue?.extent??0
    const t=this.phase=phase
    const {activity}=this.part
    const s=f.sit
    this.gesture=h
    const k=f.reduced?.24:1
    if(activity==='watch'){
      this.check=damp(this.check,(cue?.check??curb)*k,12,dt)
      this.offerTime=damp(this.offerTime,r?.moment?.kind==='clock'&&r.moment.lead?1:0,7,dt)
    }
    const scene=this.scene=cue?.scene
    const hand=scene?.hand
    this.toward=cue?.toward??0
    const gesture=this.demonstration=(scene?.gesture??0)*k
    const occupation=cue?1-cue.attention:curb
    const read=this.read=damp(this.read,occupation,6,dt)
    const e=f.extras
    const packed=f.seatPose?Math.min(f.seatPose.company(1),f.seatPose.company(-1)):0
    if(e.padding)e.padding.scale.x=1-.066*packed*s
    const prop=this.item=e.item
    // Vera slips the spectacles down just far enough to see over them.
    if(e.rims){
      const peer=hand==='rims'||hand==='measure'?gesture:0
      this.lowered=damp(this.lowered,max(h==='brow'?a:0,peer),6,dt)
      e.rims.rotation.x=-.119*this.lowered
      e.rims.position.z=-.012*this.lowered
    }
    if(!prop)return
    const d=this.holding
    const travel=1-s,window=f.seatPose?.edge??0
    const urgent=cue?.response.event==='rough'||cue?.response.event==='break'
    const waving=h==='wave'||h==='salute'
    const active=cue?.age??0
    const request=cue?.line?.key
    const moving=cue?.talk??0
    const aside=request==='franksolo'||request==='inezgreet'
    const display=hand==='drawing'||hand==='diagram'||hand==='show'
    // Leave the page facing the listener until they have had a chance
    // to comment, including the breathing space between takes.
    if(!cue?.together||scene&&!scene.page)this.shared=0
    else if(scene?.page==='hold')this.shared=max(this.shared,gesture)
    else if(scene?.page==='release'&&scene.time>.5)this.shared=Math.min(this.shared,gesture)
    this.show=damp(this.show,max(this.shared,display?gesture:aside?moving*k:0,cue?.show??0),6,dt)
    const present=this.show
    const sighting=cue?.sighting??0
    if(activity==='recorder'){
      this.ear=pulse(sighting,4.24,7.41,.81,.88)
      const call=pulse(sighting,1.24,9.83,1.28,1.76)
      this.mic=damp(this.mic,max(h==='point'?a:0,.881*call),7,dt)
    }
    this.pocket=damp(this.pocket,urgent||h==='brace'?a:0,11,dt)
    this.sway=.013*sin(t*1.74)*k
    const lift=h==='lift'||h==='raise'?a:0
    let x=.032*d,y=.285+.056*read,z=-.33
    let pitch=-.71+.24*travel,roll=.091*d,yaw=-.139*d
    let peek=lift
    if(r&&(r.event==='again'?this.part.again:this.part.handover).then==='double'){
      peek*=1-.74*pulse(active,1.2,2.33)
    }
    switch(activity){
      case 'swatch':{
        y=.28+.044*read-.067*a
        x=-.03-.032*a
        pitch=-.761+.29*travel-.182*a
        e.sample.rotation.z=(.014+.28*pulse(t%8.7,2.1,6,.8,1.1))*read
        break
      }
      case 'diagram':{
        y+=.056*read-.067*a
        pitch+=.19*read
        f.tap=.132*read*k*max(0,sin((t%16)*5.14))**2*pulse(t%16,.28,11.8)
        break
      }
      case 'sketch':{
        x=-.021+.018*peek
        y=.323+.022*read+.289*peek
        z=-.35+.053*peek
        pitch=-.799+.699*peek
        roll=.049*sin(.971*t)
        const across=pulse(sighting,4.79,15.62,1.012,1.19)
        roll+=1.39*across
        y+=.047*across
        pitch+=.093*across
        this.drawing=pulse(sighting,5.63,14.17,.56,.64)
        this.mark=this.drawing?sketch(f,sighting):undefined
        break
      }
      case 'recorder':{
        x=d*(.069-.03*this.mic)
        pitch=-.774-.418*this.mic
        y+=.087*read+.272*this.mic
        z+=.008*this.mic
        if(hand==='mic'){
          x=lerp(x,-this.toward*.076,gesture)
          y+=.172*gesture
          pitch=lerp(pitch,-.86,gesture)
          roll=lerp(roll,this.toward*.824,gesture)
        }
        e.meter.scale.x=.688+.17*sin(t*16)+.104*cos(t*41)
        break
      }
      case 'rolls':{
        x=-.015-.032*a
        y=.235+.07*travel+.114*lift
        pitch=-.133+.073*sin(t*.6)
        roll=-.041
        break
      }
      case 'seeds':{
        x=.049+.044*a
        y+=.047*read
        pitch+=.216*read
        break
      }
      case 'reader':{
        x=.003*d
        y=.316+.048*read
        z=-.369
        pitch=-.735+.449*lift
        // Finish a page already in motion. Keep a finger on the loose
        // edge until the line on the television has been read.
        const line=r?.listening?.kind==='screen'?r.listening:undefined
        const place=max(line?.weight??0,h==='fold'?a:0)
        this.page!.step(f,t,dt,!!cue&&!line&&!this.bookmark&&occupation>.69&&read>.788,place)
        this.bookmark=!!line||this.bookmark&&this.page!.touch>.001
        break
      }
      case 'cup':{
        this.coffee!.prepare(prop,dt,(cue?.sip??0)*k,cue?.taste??0)
        const toast=cue?.toast??0
        x=d*.059
        y=.241+.067*travel+.179*lift+.369*toast
        z=-.307-.036*lift-.037*toast
        break
      }
      case 'phone':{
        x=d*(.052-.03*peek)
        y=.276+.119*read+.291*peek
        pitch=-.467+.46*peek
        // A fingertip traces the route one way. On the return stroke it
        // lifts off. The last selected stop stays put when they look up.
        this.swipe=read*pulse(t%12.1,1.62,7.84)*(1-a)
        if(this.swipe>.911&&cos(t*3.82)>0){
          const p=e.pin.position
          p.y=damp(p.y,.005+.022*sin(t*3.82),19,dt)
          p.x=.001+.02*smooth(.012,.027,p.y)
        }
        break
      }
      case 'photo':{
        const close=h==='chest'?a:0
        pitch+=.681*close
        z+=.116*close
        x*=1-close
        y+=.095*close+.132*lift
        break
      }
      case 'transfer':{
        y+=.065*read+.178*lift
        pitch+=.172*lift
        break
      }
    }
    const wet=cue?.water??0
    y=lerp(y,max(y,.392+.023*sin(f.seed)),wet)
    z=lerp(z,max(z,-.333),wet)
    const gather=max(this.pocket,travel,waving?.36*a:0,cue?.gather??0)
    if(activity!=='rolls'&&activity!=='cup')y+=.113*lift*(activity==='sketch'||activity==='phone'?0:1)
    // Bring the object in before turning through a seat bay. Keep a clear
    // space at the wrist, even with a large book and both elbows tucked.
    const high=activity==='rolls'?.133:activity==='photo'?.345:.096
    y=lerp(y,.335,gather*.8)+high*present
    const bulk=activity==='rolls'||activity==='reader'||activity==='sketch'
    z=lerp(z,bulk?-.289:-.25,gather)-.019*present
    pitch=lerp(pitch,activity==='cup'?0:-.128,gather*.83)
    pitch=lerp(pitch,activity==='rolls'?-.115:-.252,present)
    // A hand holding something on the glass side needs room for its
    // cuff as the torso turns to follow a passing sight.
    // A paperback is open to its full width even when the reader
    // turns to the street. Bring both cuffs in with it.
    const clearance=window*(activity==='reader'?-.004:.019-.032*smooth(.02,.072,window*x))*s
    const crowd=f.seatPose?f.seatPose.company(-1)-f.seatPose.company(1):0
    x=lerp(x+clearance,-this.toward*(activity==='rolls'?.064:.034),present)+crowd*s*(.017-.012*abs(window))
    if(activity==='reader'&&r?.moment)x+=.024*crowd*(1-abs(window))
    roll+=.027*k*sin(t*1.283)
    // The printed faces of the sketchbook and the dance diagram look
    // back at their owners. Show that face, not the covers, to a friend.
    yaw=lerp(yaw+.082*k*sin(t*.712),-this.toward*(activity==='rolls'?.371:.976),present)
    const pay=this.payment
    if(pay.item&&pay.offer){
      const w=pay.offer
      z=lerp(z,-.37,w)
      y=lerp(y,.436,w)
      pitch=lerp(pitch,.126,w)
      yaw=lerp(yaw,0,w)
    }else if(!pay.item&&pay.hold){
      x+=d*.069*pay.hold
      y-=.063*pay.hold
    }
    // Damping both the aim and the movement keeps a sudden change of
    // mind from whipping a hot drink through the other hand.
    const approach=(now:number,end:number)=>dt?damp(now,end,17,dt):end
    const g=this.goal
    g.set(approach(g.x,x),approach(g.y,y+this.sway*.51),approach(g.z,z+.38*this.sway))
    this.pitch=approach(this.pitch,pitch)
    this.yaw=approach(this.yaw,yaw)
    this.roll=approach(this.roll,roll)
    prop.position.lerp(g,dt?1-Math.exp(-17*dt):1)
    prop.rotation.set(approach(prop.rotation.x,this.pitch),approach(prop.rotation.y,this.yaw),approach(prop.rotation.z,this.roll))
  }

  private grasp(arm:Arm,item:Bone,edge:Edge,amount=1){
    const d=arm.side
    const round=edge.round
    const palm:Point=[-d*(round?.036:.027),-.059,round?0:-.015]
    const contact:Point=[d*edge.half,edge.y,edge.z??0]
    const q:Point=round?[1.718,d*.382,d*.13]:this.part.activity==='phone'?
      [2.369,d*.147,d*.397]:[2.691,d*.062,d*.115]
    if(this.coffee||this.part.activity==='recorder'){
      const up=smooth(.205,.527,item.position.y)
      q[0]=1.559+1.192*up-item.rotation.x
      q[2]-=.728*item.rotation.z
    }
    if(this.part.activity==='sketch')q[2]-=.89*max(0,item.rotation.z-.05)
    reach(arm,item,contact,palm,q,.084,amount)
    fingers(arm,(round?.599:.369)*amount)
    curl(arm.thumb,-.036,d*.148*amount,-.069*amount)
  }

  private demonstrate(arm:Arm,item:Bone){
    const w=this.demonstration
    if(!this.scene||!this.scene.hand||w<.001)return
    const {hand,time}=this.scene
    const d=arm.side,side=this.toward
    const lift=.018*Math.sin(Math.PI*time)
    const set=(x:number,y:number,z:number,rx:number,ry:number,rz:number)=>{
      move(arm,w,[x,y+lift,z],[d*.057,-1,.024],[rx,ry,rz])
    }
    switch(hand){
      case 'one':
        set(d*.126,.493,-.295,3.18,-d*.092,-d*.04)
        point(arm,w)
        break
      case 'point':
        if(this.part.activity==='sketch'){
          const pane=this.actor?.seatSide??-1
          set(.048*pane,.467,-.305,pane>0?3.027:2.46,pane>0?-1.405:.4,-.374)
          break
        }
        set(d*.077-side*.038,.436,-.339,1.569,side*.694,-d*.064)
        point(arm,w)
        break
      case 'offer':set(d*.116-side*.036,.367,-.331,1.94,-d*.06,-d*1.59);break
      case 'open':set(d*.138,.337,-.306,2.47,-d*.26,-d*.778);break
      case 'chest':set(d*.115,.418,-.174,.131,d*.283,-d*2.03);break
      case 'chin':case 'rims':this.face(arm,hand,w);break
      case 'cup':
        set(d*.108,.376,-.328,1.827,-d*.103,-d*1.529)
        fingers(arm,.579*w,.449*w)
        break
      case 'measure':
        set(d*.101,.56,-.304,2.71,d*.142,-d*.564)
        fingers(arm,1.13*w,.611*w)
        curl(arm.thumb,-.036,d*(.424+.096*sin(time*7))*w,-.083*w)
        break
      case 'diagram':{
        const tip:Point=[-.039+.081*smooth(.08,.46,time),-.067+.083*smooth(.27,.67,time),.014]
        const size=arm.palmScale??1
        reach(arm,item,tip,[0,-.125*size,-.0374*size],[2.23,.27-.46*item.rotation.y,.07],.053,w)
        point(arm,w)
        break
      }
    }
  }

  // A fingertip on the moving frame of the face. The head and hand
  // each have their own proportions. Moving spectacles add a third
  // transform between the button on the rim and the bridge of the nose.
  face(arm:Arm,gesture:'brow'|'rims'|'salute'|'chin'|'hush'|'listen',w:number){
    const f=this.actor
    if(!f||!arm.index||w<.001)return
    const d=arm.side,size=arm.palmScale??1
    let bend=.029,index=.029,pole=-.137
    let hand:Point
    if(gesture==='listen'){
      mark.set(-.269,.012,-.004)
      hand=[3.745,-.709,-.614]
      bend=.16
    }else if(gesture==='salute'){
      mark.set(d*.152,.072,-.119)
      hand=[3.536,d*.211,d*.686]
    }else if(gesture==='chin'){
      const rub=sin(this.phase*5.76)
      mark.set(d*(.063+.009*rub),-.142+.009*rub,-.157)
      hand=[4.076,d*.097,d*.51]
      bend=1.083
      index=.201
      pole=.015
    }else if(gesture==='hush'){
      mark.set(d*.022,-.093,-.193)
      hand=[3.663,-d*.133,d*.993]
      bend=.172
      pole=.034
    }else if(f.extras.rims){
      const frame=f.extras.rims
      mark.set(d*.146,.045,-.204).applyQuaternion(frame.quaternion).add(frame.position)
      hand=[3.439,d*.287,d*.611]
      bend=.983
      pole=-.061
    }else if(this.part.name==='Em'){
      mark.set(d*.025,.104,-.224)
      hand=[3.121,d*.28,d*.841]
    }else{
      mark.set(d*(.092+.009*sin(this.phase*8.467)),.058,-.173)
      hand=[3.586,d*.154,d*.622]
      bend=.957
      index=.211
    }
    fingers(arm,bend*w,index*w)
    curl(arm.thumb,-.033,d*.191*w,.113*w)
    tip.set(-d*.011,-.121,-.037).multiplyScalar(size).applyQuaternion(arm.index.quaternion).add(arm.index.position)
    mark.multiply(f.head.scale).applyQuaternion(f.head.quaternion).add(f.head.position)
    rotation.setFromEuler(angle.set(...hand,'ZYX'))
    if(gesture==='listen'){
      wrist.copy(mark).sub(tip.applyQuaternion(rotation))
      return move(arm,w,[wrist.x,wrist.y,wrist.z],[-.069,-.515,-1],hand,earPath)
    }
    let forward=.161
    const length=tip.length()
    axis.copy(tip).applyQuaternion(rotation).normalize()
    // The fingertip stays put as the face turns away. Roll the wrist
    // forward instead of drawing it back into the shoulder or window.
    const z=max(axis.z,Math.min(.915,(mark.z+.19)/length))
    const r=Math.sqrt(max(.0001,1-z*z))
    const x=max(d*axis.x*r/max(.001,Math.hypot(axis.x,axis.y)),Math.min(.2,(d*mark.x-.163)/length))
    touch.set(d*x,Math.sqrt(max(.00001,r*r-x*x)),z).normalize()
    // Give a salute room on the aisle side. Rolling every wrist forward
    // across a turned face hides the near eye. Let the fingertips stay
    // by the temple while the elbow opens away from the nose.
    if((gesture==='salute'||gesture==='brow'&&f.extras.rims)&&d!==f.seatSide){
      const clear=1-(f.seatPose?.company(d)??0)
      const open=clear*smooth(.054,.132,d*mark.x)
      if(open>0){
        // Leave 25.3 cm from centre to wrist on an unshared bench,
        // with the line from wrist to fingertip tipped forward by 21°.
        const span=Math.min(.714,(.253-d*mark.x)/length)
        const extent=Math.sqrt(1-span*span)
        touch.lerp(out.set(-d*span,extent*Math.cos(.369),extent*Math.sin(.369)),open).normalize()
        pole=lerp(pole,.238,open)
        forward=lerp(forward,.763,open)
      }
    }
    rotation.premultiply(align.setFromUnitVectors(axis,touch))
    wrist.copy(mark).addScaledVector(touch,-length)
    angle.setFromQuaternion(rotation,'ZYX')
    move(arm,w,[wrist.x,wrist.y,wrist.z],[d*pole,-1,-forward],[angle.x,angle.y,angle.z])
  }

  // Return the hand still available for a conversational gesture.
  arm(arm:Arm){
    const {edge,item,part,gesture:h}=this
    const d=arm.side,a=this.acting
    const activity=part.activity
    if(this.coffee&&this.actor&&item)this.coffee.pose(this.actor,item,this.holding,this.phase)
    fingers(arm,.112)
    curl(arm.thumb,-.034,0)
    if(this.cane===d&&this.actor){
      const handle=plant(this.actor,d)
      reach(arm,handle,[0,0,0],handleAt(d),[gripAngle,0,0],.204)
      return false
    }
    if(activity==='watch'){
      if(d<0){
        const check=max(h==='watch'?a:0,(1-a)*this.check)
        move(arm,check,[.051,.456+this.sway+.097*this.offerTime,-.352],[-.14,-1,.033],[2.51,.112,-1.647])
        fingers(arm,.112+.72*check,.112+.564*check)
        if(h==='watch')return false
      }
      if(a&&h==='watch')return false
      return this.cane?true:undefined
    }
    if(!edge||!item)return this.cane?true:undefined
    if(this.holding===d){
      this.grasp(arm,item,edge)
      return false
    }
    const shared=h==='fold'||h==='grip'||h==='lift'||h==='raise'||
      h==='point'&&activity==='recorder'||h==='chest'&&activity==='photo'
    const weight=shared?1:1-a
    const t=this.phase
    const both=activity==='reader'||activity==='diagram'||activity==='swatch'||activity==='rolls'
    if(activity==='sketch'){
      const retreat=1-this.read
      const x=.007+.016*sin(t*4.7)+.007*cos(t*13.37)
      const y=-.013+.037*cos(t*.814)+.006*sin(t*9.91)
      const z=.014+.006*max(0,sin(t*2.72))+.043*retreat
      const tip:Point=[x+.024*retreat,y-.026*retreat,z]
      if(this.scene){
        const {hand,time}=this.scene,w=this.demonstration
        const mark=(X:number,Y:number,Z:number)=>{
          tip[0]=lerp(tip[0],X,w)
          tip[1]=lerp(tip[1],Y,w)
          tip[2]=lerp(tip[2],Z,w)
        }
        if(hand==='drawing')mark(.011,.045,.018)
        if(hand==='mark')mark(-.061,.009,.016)
        if(hand==='dryer'){
          // Twice around the dryer then a quiet tap of the pencil.
          const angle=Math.PI*4*smooth(.028,.74,time)
          mark(.049+.017*sin(angle),.041+.017*cos(angle),.035-.021*pulse(time,.71,.91,.08,.11))
        }
      }
      if(this.mark)for(let i=0;i<3;i++)tip[i]=lerp(tip[i],this.mark[i],this.drawing)
      reach(arm,item,tip,penTip,[2.53,.126,.098-.927*max(0,item.rotation.z-.05)],.089,weight)
      fingers(arm,.723,.558)
      curl(arm.thumb,-.029,-.042,.057)
    }else if(activity==='phone'){
      const swipe=.023*sin(t*3.82)
      const size=arm.palmScale??1,contact=this.swipe
      // Peel the hand off to the side before lowering the wrist. The
      // straight path from the lap to the map goes through the phone.
      // Aim the elbow at the final touch. Moving the target out to
      // the side as well can turn the elbow inside out on the return.
      over.set(d*.127,0,.126).applyQuaternion(item.quaternion).multiplyScalar(.775*contact)
      const at:Point=[d*(.011+.009*sin(t*1.07)),swipe,.018+.015*max(0,-cos(t*3.82))]
      reach(arm,item,at,[0,-.125*size,-.0374*size],[2.164,d*.74,d*.37],.075,contact,over)
      point(arm,contact)
    }else if(this.page&&this.actor){
      this.grasp(arm,item,edge,weight)
      const grip=this.page.touch*weight
      if(grip>.001&&arm.index){
        const at=this.page.edge(this.actor,mark)
        const p=this.page.progress
        const settle=smooth(.181,.844,p)
        // Return over the top of the open book. The ordinary contact
        // arc goes away from the body and would cross the printed page.
        // Slip around the free edge as the finger marks a place. The
        // arc in move() scales this correction to at most 24 mm.
        const around=this.bookmark&&p===0 ? .176/(1+19*grip) : 0
        over.set(.061*settle+around,0,.135*settle).applyQuaternion(item.quaternion)
        const size=arm.palmScale??1
        fingers(arm,.369-.232*grip,.369-.354*grip)
        tip.set(-d*.011,-.121,-.037).multiplyScalar(size).applyQuaternion(arm.index.quaternion).add(arm.index.position)
        reach(arm,item,[at.x,at.y,at.z],[tip.x,tip.y,tip.z],
          [2.88+.266*settle,.042-3.19*settle,.648+.341*p],.058,grip,over)
      }
    }else if(both||shared){
      this.grasp(arm,item,edge,weight*(both?1:a))
    }else if(activity==='seeds'||activity==='recorder'){
      const touch=pulse(t%10,.4,4.78)
      this.grasp(arm,item,edge,weight*touch*this.read)
    }
    if(this.ear)this.face(arm,'listen',this.ear)
    if(this.scene)this.demonstrate(arm,item)
    return !shared
  }
}
