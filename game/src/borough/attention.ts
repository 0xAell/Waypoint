import {clamp,lerp,smooth} from '../core/math'
import {forearm,solve,upperArm,type Local} from '../world/footfall'
import type {Point} from './addresses'
import type {Contact} from './aim'
import type {Fixture} from './rooms'

interface Listener {speaking:number;startled:number;impact?:Contact}

function freeHand({task}:Local,side:number){
  if(task==='talk')return true
  if(side<0)return task==='tea'||task==='mail'||task==='apples'
  return task==='porter'||task==='basket'
}

// Each palm already has a job. Keep its grip on the paper, cup, luggage
// or other prop when the wearer turns. Only a free hand can indicate a shelf.
function shoulders(actor:Local,turn:number,recoil:number,roll:number,gesture:number){
  const {body,arms,shoulder}=actor
  if(gesture){
    const side=Math.sign(gesture)
    const {hand}=arms[side>0?1:0]
    const w=Math.abs(gesture)
    hand.position.set(lerp(hand.position.x,side*.514,w),lerp(hand.position.y,1.293,w),
      lerp(hand.position.z,-.377,w))
    hand.rotation.set(lerp(hand.rotation.x,1.54,w),lerp(hand.rotation.y,-side*.13,w),
      lerp(hand.rotation.z,side*.752,w))
  }
  const {x,y,z}=body.rotation
  // A book held at arm’s length allows less twist than an empty hand.
  for(let i=0;i<=3;i++){
    const a=i===3?0:1/(1<<i)
    body.rotation.set(x+a*recoil,y+a*turn,z+a*roll)
    let clear=true
    for(const {upper,hand,side} of arms){
      upper.position.set(side*shoulder,.459,.003).applyQuaternion(body.quaternion).add(body.position)
      if(upper.position.distanceToSquared(hand.position)>(upperArm+forearm-.0001)**2)clear=false
    }
    if(clear)break
  }
  for(const {upper,lower,hand,side} of arms)solve(upper,lower,hand.position,upperArm,forearm,side*.351,-1,.304)
}

/** Each actor stays in their own joint frame. Eye height follows the
 * visitor onto a stool or down a stoop. A glance leads the gesture. */
export function attention(actor:Local,origin:Point,yaw:number,level:number){
  const {seed,look}=actor
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const lull=.084*Math.sin(seed*2.13),lean=.112+.042*Math.sin(seed*6.172)
  const tilt=.058*Math.cos(seed*4.45),speed=10.45+1.563*Math.sin(seed*3.17)
  return (state:Listener,time:number,eye:Point,reduced:boolean,height=level+1.636,shelf?:Fixture,risk=0)=>{
    const dx=eye.x-origin.x,dz=eye.z-origin.z
    let x=dx*c-dz*s,z=dx*s+dz*c,y=height-level
    const near=smooth(5.94,1.56,Math.hypot(x,z))*smooth(.17,-.46,z)
    const speaking=reduced?0:state.speaking,jolt=reduced?0:state.startled
    const talking=smooth(0,.28,speaking),alert=smooth(0,1.12,jolt)
    if(!(near||talking||alert||risk))return
    const t=seed+(reduced?0:time)
    // Moving the head while the cup is raised pulls its rim off the lips.
    const open=actor.task==='tea'?1-smooth(.42,.88,Math.sin(t*.74)):1
    const glance=jolt?smooth(2.618+lull,2.29+lull,jolt)*smooth(.639+lull,1.197+lull,jolt):
      smooth(2.348+lull,1.946+lull,speaking)*smooth(.713+lull,1.121+lull,speaking)
    const target=jolt?state.impact:shelf
    let gesture=0,turn=0
    if(glance&&target){
      const ux=target.x-origin.x,uz=target.z-origin.z
      const right=ux*c-uz*s,front=ux*s+uz*c
      const side=Math.sign(right)
      const aim='h' in target?target.h*.566:target.y-level
      x=lerp(x,right,glance);z=lerp(z,front,glance);y=lerp(y,aim,glance)
      turn=-clamp(right,-1,1)*(.114+lull*.39)*glance*open
      if(!jolt&&side&&freeHand(actor,side)){
        gesture=side*open*smooth(2.206+lull,1.744+lull,speaking)*smooth(.823+lull,1.154+lull,speaking)
      }
    }
    const flinch=open*smooth(2.672,2.53+lull*.5,jolt)*smooth(1.734+lull,2.426+lull*.5,jolt)
    if(flinch||turn||gesture)shoulders(actor,turn,lean*flinch,tilt*flinch,gesture)
    const weight=Math.min(1,Math.max(.76*near,talking,alert,risk))*open
    actor.watch(x/look.scale,y/look.scale,z/look.scale,weight)
    if(reduced)return
    const beats=Math.abs(Math.sin(t*speed)+.241*Math.sin(t*14.62))*(.782+.218*Math.sin(3.941*t))
    const jaw=open*(talking*beats+.296*alert)
    actor.lips.scale.y=1+1.631*jaw
    actor.lips.position.y=-.065-.002*jaw
    actor.head.rotation.x+=open*.057*talking*Math.sin(6.934*t)+.065*flinch
    actor.head.rotation.z+=open*.044*talking*Math.cos(3*t)-.52*tilt*flinch
    const blink=smooth(2.596,2.541,jolt)*smooth(2.415,2.536,jolt)
    actor.eyes.scale.y*=1+.113*alert-.957*blink
  }
}
