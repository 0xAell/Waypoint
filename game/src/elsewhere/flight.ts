import * as T from 'three'
import {Builder} from '../core/builder'
import type {Site} from './site'
import type {V} from './props'

export const circuits=[0,1,2,3,4,5,6]

/** The same continuous approach ellipse drives the vehicle, its bank
 * and a short-lived pair of wingtip trails. Heading is local +Z. */
export function fly(i:number,seconds:number){
  const phase=seconds*(.143-.005*i)+i*5.45
  const sign=i%2===0?1:-1
  const c=Math.cos(phase),s=Math.sin(phase)
  const x=78+206*s
  const y=128+9*Math.sin(phase*2+i)
  const z=-2816+450*i+sign*137*c
  const dx=206*c,dz=-sign*137*s
  const yaw=Math.atan2(dx,dz)
  const pitch=-Math.atan2(18*Math.cos(phase*2+i),Math.hypot(dx,dz))
  const bank=-sign*(.12+.32*s*s)
  return {x,y,z,yaw,pitch,bank}
}

function freighter(site:Site){
  const body=new Builder('indexed'),lenses=new Builder('indexed')
  const ivory=0xf9ebd2,chrome=0xbdbec1,dark=0x253345,cargo=0xd24e24
  const longitudinal:V=[Math.PI*.5,0,0]
  body.lathe([[.38,-10],[1.7,-8.6],[2.42,-1.1],[2.13,5.64],[1.53,8.61],[.6,10],[0,10.33]],
    ivory,undefined,longitudinal,14)
  body.box(4.1,2.22,8.37,dark,[0,-1.48,-1.08])
  body.box(4.43,2.54,6.21,cargo,[0,-1.81,-1.39])
  body.ball(1.52,dark,[0,1.36,5.27],[1.02,.63,2.12],11)
  body.ball(1.39,0x508494,[0,1.67,5.41],[1,.61,2.01],11)
  body.cyl(1.91,2.13,1.06,cargo,[0,0,6.67],longitudinal)
  for(const sign of [-1,1]){
    const plan=new T.Shape()
    plan.moveTo(sign*1.77,-2.77)
    plan.lineTo(sign*11.92,-4.36)
    plan.lineTo(sign*12.44,-5.93)
    plan.lineTo(sign*12.44,-8.8)
    plan.lineTo(sign*2.15,-7.57)
    plan.closePath()
    body.extrude(plan,.56,chrome,[0,.23,6.51],longitudinal,.11,2)
    const x=sign*7.13
    body.cyl(1.04,1.22,7.41,dark,[x,-.76,.52],longitudinal)
    body.cyl(1.47,1.39,5.82,ivory,[x,-.76,-.28],longitudinal)
    body.cyl(1.38,1.47,1.77,cargo,[x,-.76,-2.72],longitudinal)
    body.cyl(1.17,1.26,1.31,chrome,[x,-.76,-4.01],longitudinal)
    body.cyl(1.23,1.08,.89,dark,[x,-.76,-4.97],longitudinal)
    body.box(.46,3.76,3.23,cargo,[x,1.08,-3.21],[-.44,0,-sign*.21])
    body.box(.29,2.33,1.78,cargo,[sign*12.43,.83,-1.12],[-.54,0,0])
    for(let k=0;k<3;k++)body.box(.24,2.69,.22,chrome,[sign*2.21,-1.79,-3.51+2.22*k])
    lenses.ball(.174,sign>0?0x5fffea:0xff5922,[sign*12.44,1.96,-1.33],1,7,3.8)
    lenses.cyl(.98,.73,.82,0x69eaff,[x,-.76,-5.56],longitudinal,10,4.2)
    lenses.cyl(.73,.04,2.76,0xa4eaff,[x,-.76,-7.31],longitudinal,10,2.49)
    for(let k=0;k<5;k++)lenses.box(.13,.26,.71,0xfadbad,[sign*2.28,.74,3.61-1.24*k],undefined,2.7)
  }
  const group=new T.Group()
  group.name='Orbital mail'
  group.add(body.mesh(site.paint,false),lenses.mesh(site.lit,false))
  return group
}

function exhaust(site:Site){
  // Draw both vortex wakes in one batch, using the earlier poses of the
  // vehicle so the plume stays on its path as the craft banks away.
  const n=26
  const coordinates=new T.BufferAttribute(new Float32Array(circuits.length*n*12),3).setUsage(T.DynamicDrawUsage)
  const tints:number[]=[],index:number[]=[]
  for(let i=0;i<circuits.length*2;i++){
    for(let k=0;k<n;k++){
      const start=(i*n+k)*2
      const age=k/(n-1),a=(1-age)**2
      const col=[.59,.81,1.07,a*.43]
      tints.push(...col,...col)
      if(k<n-1)index.push(start,start+1,start+2,start+2,start+1,start+3)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',coordinates)
  g.setAttribute('color',new T.Float32BufferAttribute(tints,4))
  g.setIndex(index)
  const mat=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide})
  mat.forceSinglePass=true
  const trails=new T.Mesh(g,mat)
  trails.name='Condensation trails'
  trails.frustumCulled=false
  site.root.add(trails)
  site.move.push(()=>{
    trails.visible=!site.small
    if(!trails.visible)return
    for(const i of circuits)for(let k=0;k<n;k++){
      const {x,y,z,yaw,bank}=fly(i,site.time-k*.129)
      const c=Math.cos(yaw),s=Math.sin(yaw),age=k/n
      for(let q=0;q<2;q++){
        const d=q===0?-7.13:7.13
        const rise=y-.76+Math.sin(bank)*d+age*Math.sin(k*.319+site.time)
        const X=x-6*s+d*c,Z=z-6*c-d*s
        const offset=i*n*4+q*n*2+2*k
        const r=.29+1.83*age
        coordinates.setXYZ(offset,X,rise+r,Z)
        coordinates.setXYZ(offset+1,X,rise-r,Z)
      }
    }
    coordinates.needsUpdate=true
  })
}

export function flight(site:Site){
  const original=freighter(site)
  for(const i of circuits){
    const craft=i?original.clone():original
    site.root.add(craft)
    site.move.push(()=>{
      const {x,y,z,yaw,pitch,bank}=fly(i,site.time)
      craft.position.set(x,y,z)
      craft.rotation.set(pitch,yaw,bank,'YXZ')
      craft.visible=site.focus.distanceToSquared(craft.position)<735**2
    })
  }
  exhaust(site)
}
