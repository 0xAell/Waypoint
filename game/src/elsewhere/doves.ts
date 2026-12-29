import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng,smooth} from '../core/math'
import {elevation} from '../manhattan/line'
import {parkEntrances} from './meadow'
import {rod,type Pin} from './props'
import {reflect} from './film'
import type {Site} from './site'

interface Pigeon {
  gate:number
  turn:number
  x:number
  y:number
  z:number
  tint:T.Color
  size:number
  phase:number
  delay:number
  rest:number
}
const mid=-9.19
export const flightSeconds=11.74
const acceleration=.356,stroke=Math.PI/(flightSeconds-acceleration)

export function flocks(timber:Pin[]){
  const rng=new Rng(901599)
  return parkEntrances.map((gate,i)=>{
    const members:Pigeon[]=[]
    const turn=i%2?-1:1
    const trees=timber.filter(q=>Math.abs(q.matrix.elements[14]-gate)<4.73)
    const n=rng.int(8,12)
    for(let j=0;j<168&&members.length<n;j++){
      const x=mid+rng.range(-1.83,1.83)
      const z=gate+rng.range(-1.867,1.867)
      if(members.some(q=>Math.hypot(x-q.x,z-q.z)<.764))continue
      // Leave the cast iron grilles clear. Allow one open wing
      // between the taking-off bird and the nearest tree.
      if(trees.some(q=>{
        const m=q.matrix.elements
        return Math.abs(m[14]-z)<1.16&&m[12]<x+1.16&&m[12]>-11.86
      }))continue
      const y=elevation(z)+.17
      const tint=new T.Color(rng.pick([0xe9efe9,0xfff8f1,0xabb5cd,0xadced1,0xd1c9b8]))
      const size=rng.range(.93,1.21),phase=rng.range(0,6.28)
      const delay=.048+(z-gate+1.8)*.076+phase*.003
      const rest=-Math.PI+((phase*.071+members.length*2.39)%(2*Math.PI))
      members.push({x,y,z,phase,gate,turn,size,tint,delay,rest})
    }
    return {gate,members}
  })
}

function path(angle:number,dx:number,dz:number,turn:number){
  const a=Math.sin(angle),b=Math.cos(angle)
  const c=2*a*b,d=b*b-a*a
  const radius=25.7-dx*.79,height=23.6+dx*.72
  const across=12.4*turn
  const x=-radius*a,y=height*a,z=across*c*(1-d)+1.45*dz*a
  const vx=-radius*b,vy=height*b,vz=2*across*(d*(1-d)+c*c)+1.45*dz*b
  return {x,y,z,vx,vy,vz}
}

/** The flock climbs quickly through a gap in the maples and banks over
 * the bridle road. Widen the line at altitude. Tangents give heading,
 * pitch and the centripetal acceleration component of bank. */
export function where(q:Pigeon,elapsed:number){
  const t=elapsed-q.delay
  const landing=t>flightSeconds*.5
  const remain=landing?flightSeconds-t:t
  const u=Math.max(0,remain)
  const distance=u<acceleration?u*u/(2*acceleration):u-acceleration*.5
  const angle=landing?Math.PI-stroke*distance:stroke*distance
  const active=smooth(-.12,.37,remain)
  const climb=path(angle,q.x-mid,q.z-q.gate,q.turn)
  const {vx,vy,vz}=climb
  const speed=Math.hypot(vx,vz)
  const heading=Math.atan2(vx,vz)
  const rest=q.rest
  const align=smooth(-.026,.33,t)*(1-smooth(flightSeconds+.066,flightSeconds+1.04,t))
  const yaw=rest+Math.atan2(Math.sin(heading-rest),Math.cos(heading-rest))*align
  const omega=2*angle
  const ax=-climb.x
  const az=49.6*q.turn*Math.sin(omega)*(4*Math.cos(omega)-1)-1.45*(q.z-q.gate)*Math.sin(angle)
  const bank=-Math.atan2(stroke*stroke*(ax*vz-vx*az),9.81*speed)*active
  const pitch=Math.atan2(vy,speed)*active
  return {
    x:q.x+(u?climb.x:0),y:q.y+(u?climb.y:0),z:q.z+(u?climb.z:0),
    yaw,bank,pitch,active,
  }
}

const flyways=parkEntrances.map((gate,i)=>({
  gate,
  lanes:Array.from({length:37},(_,j)=>{
    const angle=Math.PI*j/36
    const p=path(angle,0,0,i%2?-1:1)
    const spread=Math.sin(angle)
    return {x:mid+p.x,y:elevation(gate)+p.y-1.52*spread,z:gate+p.z,r:2.54+spread*3.16}
  })
}))

export function flightGap(tree:{x:number;y:number;z:number;size:number}){
  if(tree.x<-49.1)return false
  for(const {gate,lanes} of flyways){
    if(Math.abs(tree.z-gate)>35)continue
    for(const p of lanes){
      if(tree.y+tree.size*8.79<p.y)continue
      if(Math.hypot(tree.x-p.x,tree.z-p.z)<tree.size*3.11+p.r)return true
    }
  }
  return false
}

const slate=0x485167,pearl=0x929aa9,iron=0x323743,black=0x181a22
const copper=0xce6441

function plumage(){
  const body=new Builder('indexed')
  const feather=new T.IcosahedronGeometry()
  const plume=new T.SphereGeometry(1,7,4)
  body.ball(.061,pearl,[0,0,-.014],[1.02,1.14,1.84],9)
  body.ball(.057,slate,[0,.008,.039],[.96,1.11,1.29],8)
  for(let k=-2;k<=2;k++){
    const z=-.133+Math.abs(k)*.007
    body.add(feather,iron,[k*.013,.001,z],[.081,-.104*k,0],[.014,.01,.082])
    body.add(feather,slate,[k*.009,.017,z+.039],[.061,-.11*k,0],[.016,.009,.056])
  }
  const head=new Builder('indexed')
  head.add(plume,slate,[0,.031,.014],[-.44,0,0],[.044,.073,.044])
  head.add(plume,0x315c5a,[0,.053,.019],[-.44,0,0],[.042,.031,.043])
  head.ball(.037,0x4a405b,[0,.058,.024],[1,.83,1.12],8)
  head.ball(.039,slate,[0,.079,.035],[1.05,.97,1.13],9)
  head.cone(.013,.044,0x5b473e,[0,.074,.088],[1.69,0,0],7)
  head.add(feather,0xefe3cf,[0,.082,.079],undefined,[.011,.009,.014])
  for(const sign of [-1,1]){
    head.add(plume,0xffba3f,[sign*.037,.082,.048],undefined,[.006,.008,.008])
    head.add(feather,black,[sign*.042,.083,.049],undefined,[.004,.006,.006])
  }
  const legs=new Builder('indexed')
  for(const sign of [-1,1]){
    const x=sign*.024
    rod(legs,[x,.005,.015],[x,-.04,-.012],.007,slate,5)
    rod(legs,[x,-.04,-.012],[x,-.073,.009],.005,copper,5)
    for(const k of [-1,0,1])rod(legs,[x,-.073,.006],[x+.014*k,-.074,k===0?.041:.032],.0038,copper,4)
    rod(legs,[x,-.073,.006],[x,-.074,-.012],.0038,copper,4)
  }
  const inner=new Builder('indexed')
  inner.add(plume,pearl,[.076,0,-.006],undefined,[.099,.027,.079])
  for(let k=0;k<6;k++){
    const x=.012+k*.025
    inner.add(feather,k===1||k===5?iron:slate,[x,.001,-.042],[0,-.21,0],[.027,.011,.084])
  }
  for(const x of [.064,.117]){
    inner.add(plume,iron,[x,.002,-.012],[0,-.23,0],[.012,.029,.071])
  }
  const tip=new Builder('indexed')
  tip.add(plume,slate,[.041,0,-.013],undefined,[.079,.017,.069])
  for(let j=0;j<7;j++){
    const theta=j*.186-.17,len=.122-.006*j
    tip.add(feather,j<2?slate:iron,[Math.cos(theta)*len*.78,0,-.006-Math.sin(theta)*len*.9],
      [0,theta,0],[len,.009,.024])
  }
  return {body,head,legs,inner,tip}
}

function shadows(site:Site){
  const footprint=new T.CircleGeometry(1,11).rotateX(-Math.PI*.5)
  const colors=new T.BufferAttribute(new Float32Array(4*footprint.attributes.position.count),4)
  for(let i=0;i<colors.count;i++)colors.setXYZW(i,1,1,1,i===0?.66:.0)
  footprint.setAttribute('color',colors)
  const material=site.material(new T.MeshBasicMaterial({
    color:0x21191c,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,
    polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  }))
  const mesh=new T.InstancedMesh(footprint,material,16)
  mesh.name='Pigeon ground shadows'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  site.root.add(mesh)
  return mesh
}

export function doves(site:Site,timber:Pin[]){
  const groups=flocks(timber).map(f=>({...f,ready:true,since:Infinity}))
  const pieces=plumage()
  const flock=(name:string,b:Builder,cast=false)=>{
    const mesh=new T.InstancedMesh(b.geometry(),site.paint,32)
    mesh.name=name
    mesh.castShadow=cast
    mesh.receiveShadow=true
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.setColorAt(0,new T.Color())
    mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
    site.root.add(reflect(mesh))
    return mesh
  }
  const group=flock('Rock doves',pieces.body,true)
  const heads=flock('Pigeon heads',pieces.head)
  const feet=flock('Tucked legs',pieces.legs)
  const inner=flock('Banded secondaries',pieces.inner,true)
  const primaries=flock('Primary feathers',pieces.tip,true)
  const shadow=shadows(site)
  const origin=new T.Vector3(),scale=new T.Vector3(),attitude=new T.Quaternion(),angles=new T.Euler()
  const body=new T.Matrix4(),m=new T.Matrix4(),temp=new T.Matrix4(),r=new T.Matrix4()
  const seat=(x:number,y:number,z:number)=>m.copy(body).multiply(temp.makeTranslation(x,y,z))
  site.move.push(()=>{
    const {x,z}=site.focus
    const clock=site.time
    let count=0,wing=0,dots=0
    for(const flock of groups){
      const d=Math.hypot(x-mid,z-flock.gate)
      if(d>64&&clock-flock.since>flightSeconds+1.3)flock.ready=true
      if(d>(site.small?55:91))continue
      if(d<21.8&&flock.ready&&!site.reduced&&site.root.visible){
        flock.since=clock
        flock.ready=false
      }
      const age=site.reduced?-1:clock-flock.since
      for(const q of flock.members){
        const p=where(q,age)
        const {active}=p
        const cycle=clock*(32.6+2.15*Math.sin(q.phase))+q.phase*7.22
        const search=clock*(2.4+.82*Math.cos(q.phase))+q.phase
        const peck=smooth(.13,.98,Math.sin(search))*(1-active)
        const flap=.138+1.17*Math.sin(cycle)
        const heave=-.014*active*Math.sin(cycle-.371)
        origin.set(p.x,p.y+.122*q.size+heave,p.z)
        const pitch=.19*peck-(p.pitch*.69+.096*active)
        const roll=p.bank+.047*active*Math.sin(cycle*.31)
        attitude.setFromEuler(angles.set(pitch,p.yaw,roll,'YXZ'))
        body.compose(origin,attitude,scale.setScalar(q.size))
        group.setMatrixAt(count,body)
        seat(0,0,.049).multiply(r.makeRotationY(.413*Math.sin(search*.897)*(1-active)))
        m.multiply(r.makeRotationX(1.69*peck+.267*active))
        heads.setMatrixAt(count,m)
        seat(0,-.044,0).multiply(r.makeRotationX(1.42*active-pitch))
        feet.setMatrixAt(count,m)
        for(const part of [group,heads,feet])part.setColorAt(count,q.tint)
        count++
        for(const sign of [-1,1]){
          const angle=.132*(1-active)+active*flap
          const fold=1.34*(1-active)+active*(.07+.16*Math.sin(cycle+.7))
          const flex=active*(.64*Math.sin(cycle-.98)-.24)
          seat(sign*.047,.017,.038)
          m.multiply(r.makeRotationY(sign*fold)).multiply(r.makeRotationZ(sign===1?angle:Math.PI-angle))
          const extend=.55+.45*active
          temp.copy(m).scale(scale.set(extend,1,.69+.31*active))
          inner.setMatrixAt(wing,temp)
          m.multiply(r.makeTranslation(.145*extend,0,-.011))
          m.multiply(r.makeRotationZ(sign*flex))
          m.scale(scale.set(.38+.62*active,1,.62+.38*active))
          primaries.setMatrixAt(wing,m)
          inner.setColorAt(wing,q.tint)
          primaries.setColorAt(wing++,q.tint)
        }
        const contact=1-smooth(.021,1.27,p.y-q.y)
        if(contact>0){
          const tilt=Math.atan2(elevation(p.z-1)-elevation(p.z+1),2)
          m.makeRotationX(tilt).multiply(r.makeRotationY(p.yaw))
          m.scale(scale.set(.274*contact,1,.359*contact))
          m.setPosition(p.x,elevation(p.z)+.178,p.z)
          shadow.setMatrixAt(dots++,m)
        }
      }
    }
    for(const mesh of [group,heads,feet,inner,primaries,shadow]){
      mesh.count=mesh===inner||mesh===primaries?wing:mesh===shadow?dots:count
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  })
}
