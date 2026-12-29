import * as T from 'three'
import {Builder,canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {reflect} from './film'
import {rod,type V} from './props'
import type {Site} from './site'

const length=117
const brass=0xbe8240,navy=0x162f4a,cream=0xf6eddb,rail=0x5c6b72
const along:V=[Math.PI*.5,0,0]

/** The straight legs and two semicircular turns form one continuous
 * flight path over the park. Constant airspeed keeps the nose from
 * swinging abruptly as the ship heads south again. */
export function mailFlight(seconds:number){
  const span=2880,r=73.5,arc=Math.PI*r,loop=(span+arc)*2
  const d=((seconds*12.91+450)%loop+loop)%loop
  const sign=d<span+arc?1:-1
  const leg=d%(span+arc)
  const angle=Math.max(0,leg-span)/r
  const z=sign*(Math.min(span,leg)-span*.5+r*Math.sin(angle))-1432
  const x=sign*r*Math.cos(angle)-141
  const y=81+6.1*Math.sin(d*Math.PI*4/loop)
  const yaw=(sign===1?0:Math.PI)-angle
  return {x,y,z,yaw}
}

function flax(site:Site){
  const map=site.texture(canvasTexture(512,1024,(g,w,h)=>{
    const rng=new Rng(193601)
    for(let i=0;i<32;i++)for(let j=0;j<32;j++){
      const value=rng.int(198,220)
      const x=i*16,y=j*32
      g.fillStyle=`rgb(${value+8} ${value+7} ${value})`
      g.fillRect(x,y,16,32)
      g.fillStyle='#50504562';g.fillRect(x,y,1,32)
      g.fillStyle='#ffffee8c';g.fillRect(x+1,y,1,32)
      g.fillStyle='#3c413448';g.fillRect(x,y,16,1)
    }
    g.fillStyle='#27405a'
    for(const y of [0,36,909,955])g.fillRect(0,y,w,29)
    for(const sign of [-1,1]){
      g.save()
      g.translate(sign===1?128:384,h*.5)
      g.rotate(sign*Math.PI*.5)
      g.fillStyle='#1d3448';g.fillRect(-512,29,1024,14)
      g.fillStyle='#a43a21';g.fillRect(-512,44,1024,6)
      g.font='bold 42px Georgia, serif'
      g.textAlign='center'
      g.fillStyle='#1d3448'
      g.fillText('M E R I D I A N',0,18)
      g.font='bold 15px Georgia, serif'
      g.fillText('T R A N S A T L A N T I C     •     P O S T',0,-25)
      for(const side of [-1,1])for(let j=0;j<5;j++){
        const x=side*199
        g.fillStyle=j%2?'#213749':'#ac432d'
        g.fillRect(x,18-j*8,side*(63+j*14),6)
      }
      g.restore()
    }
  }))
  const profile=Array.from({length:33},(_,i)=>{
    const k=i/16-1
    return new T.Vector2(12.36*(1+.27*k)*Math.max(0,1-k*k)**.531,k*length*.5)
  })
  const form=new T.LatheGeometry(profile,32).rotateX(Math.PI*.5)
  const m=new T.MeshStandardMaterial({map,metalness:.08,roughness:.52})
  return new T.Mesh(form,m)
}

export function airmail(site:Site){
  const airship=new T.Group()
  airship.name='Meridian'
  const rig=new Builder('indexed'),lights=new Builder('indexed')
  for(let j=0;j<4;j++){
    const angle=j*Math.PI*.5
    const rudder=new T.Shape()
    rudder.moveTo(-57,0)
    rudder.lineTo(-56,13.8)
    rudder.quadraticCurveTo(-56,16.6,-50,16.6)
    rudder.lineTo(-44,16.6)
    rudder.lineTo(-29,7.43)
    rudder.lineTo(-27,1)
    const sheet=new T.ExtrudeGeometry(rudder,{depth:.514,bevelEnabled:false,curveSegments:4})
    rig.add(sheet.translate(0,0,-.257).rotateY(-Math.PI/2).rotateZ(angle),navy)
    for(let i=0;i<3;i++){
      const panel=new T.BoxGeometry(.58,1.04,11.51-i*1.5)
      panel.translate(0,14.24-i*1.43,-48.92)
      rig.add(panel.rotateZ(angle),i===2?brass:cream)
    }
    const rib=(k:number):V=>[-Math.sin(k)*13,Math.cos(k)*13,-51]
    rod(rig,rib(angle),rib(angle+Math.PI*.5),.055,rail,4)
  }
  rig.ball(1,navy,[0,-12.1,16.8],[2.21,2.18,10.47],13)
  rig.box(3.72,1.54,13.71,cream,[0,-12.79,17.6])
  rig.box(3.83,.27,14.18,brass,[0,-13.47,17.65])
  for(const sign of [-1,1]){
    for(let i=0;i<10;i++)lights.box(.09,.71,.86,site.mode?0xffd799:0x294054,
      [sign*1.88,-12.87,11.65+i*1.32],undefined,site.mode?2.57:1)
  }
  const props:T.Mesh[]=[]
  const propeller=new Builder('indexed')
  for(let j=0;j<3;j++){
    const angle=j*Math.PI*2/3
    const blade=new T.SphereGeometry(1,8,5)
    blade.scale(.26,1.39,.097).rotateY(.42).translate(0,1.27,0)
    propeller.add(blade.rotateZ(angle),0x693d25)
  }
  const geo=propeller.geometry()
  for(const z of [-19,2])for(const sign of [-1,1]){
    const x=sign*(z===2?12.24:10.75)
    const y=-9.18
    rig.ball(1,navy,[x,y,z],[1.04,1.01,3.87],10)
    rig.cyl(1.09,1.08,.48,brass,[x,y,z+1],along,10)
    rig.cyl(.33,.25,1.54,rail,[x,y,z-3.33],along,7)
    for(const t of [-1,1]){
      rod(rig,[x,y,z+t*1.98],[.62*x,-6,z+t*3.29],.153,rail,5)
      rod(rig,[x,y,z+t*1.98],[.74*x,-2,z+t*2.91],.089,rail,5)
    }
    const screw=new T.Mesh(geo,site.paint)
    screw.position.set(x,y,z-3.78)
    props.push(screw)
    airship.add(screw)
  }
  for(const x of [-1,1])lights.ball(.33,x===1?0xfd5534:0x80efd9,[x*16.59,0,-48],1,7,4.1)
  lights.ball(.45,0xffd99a,[0,0,58.46],1,8,3.36)
  airship.add(flax(site),rig.mesh(site.paint,false),lights.mesh(site.lit,false))
  site.root.add(reflect(airship))
  site.move.push(()=>{
    const {x,y,z,yaw}=mailFlight(site.time)
    airship.position.set(x,y,z)
    airship.rotation.set(.016*Math.sin(site.time*.23),yaw,.021*Math.sin(site.time*.35),'YXZ')
    airship.visible=airship.position.distanceToSquared(site.focus)<(site.small?350:581)**2
    if(!airship.visible)return
    for(const screw of props)screw.rotation.z=site.time*27.91*Math.sign(screw.position.x)
  })
}
