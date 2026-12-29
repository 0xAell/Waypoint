import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {action}=await server.ssrLoadModule('/src/company/reactions.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {deck,bench}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const tickets=Array.from({length:6},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  const dt=1/60,where=new Vector3(),point=new Vector3()
  const players=[...cast(tickets).values()].filter(p=>p.voice==='june'||p.voice==='kit')
  assert.equal(players.length,2)
  const worst={}
  let notes=0,ears=0,checks=0,interrupts=0
  for(const part of players)for(const sign of [-1,1])for(const cut of [0,4.62,5.38,8.21,12.53,-1,-2,-3]){
    const {fig:f,performance:act}=tailor(part,!!process.env.COMPANY_WINTER)
    const seat={x:sign*.944,z:bench[cut===4.62?0:2],y:deck,narrow:false,vip:true,taken:true}
    f.sit=f.sitTarget=1
    f.seatSide=sign
    f.onboard=f.focus=true
    f.root.position.set(seat.x,seat.y,seat.z)
    f.seatPose=new SeatPose()
    const q={x:seat.x,y:1.78,z:seat.z,event:'idle',gesture:part.handover.hand,time:0}
    const ctx={position:'wheel',event:'ordinary',reduced:cut<0}
    const {item,pencil}=f.extras
    const ink=Object.entries(f.extras).filter(([key])=>key.startsWith('stroke')).map(([,joint])=>joint)
    const mesh=f.meshes[0],{position,skinIndex}=mesh.geometry.attributes
    const ends=ink.map(b=>{
      const index=mesh.skeleton.bones.indexOf(b)
      const vertices=[]
      for(let k=0;k<position.count;k++)if(skinIndex.getX(k)===index)vertices.push(k)
      assert.equal(vertices.length,4,'A pencil stroke has no painted surface')
      return [vertices[1],vertices[3]]
    })
    let turned=0,drawing=0,held=0,down=0,peak=0,last=0
    const previous=new Map(),rotations=new Map()
    for(let j=-90;j<1260;j++){
      const t=j*dt
      const active=t>=0&&t<17
      const event=cut>0&&t>cut?'handover':active?'whales':'idle'
      if(event!==q.event){
        q.event=event
        q.gesture=action(part,event)[0]
        q.time=0
      }
      ctx.position=event==='handover'?'aisle':'wheel'
      ctx.event=active?'whales':'ordinary'
      if(cut===-2)ctx.reduced=t>5.38&&t<7.32
      if(cut===-3)ctx.reduced=t<7.32
      ctx.focus=active?{x:.243,y:t<10?1.866:10,z:-2.09-2.28*Math.sin(t*.431)}:undefined
      act.step(f,q,undefined,ctx,dt,t+5,null)
      q.time+=dt
      f.swayZ=-.089*Math.sin(t*2.674)
      f.swayX=.094*Math.cos(t*2.094)
      f.seatPose.share(sign>0,sign<0,dt)
      f.seatPose.follow(f,seat,dt)
      f.update(dt,t+5)
      f.root.updateMatrixWorld(true)
      if(j<0)continue
      const gauge=(key,value,side=0)=>{
        if(!worst[key]||worst[key].value<value)worst[key]={value,t,cut,sign,name:part.name,side}
      }
      for(const limb of f.sleeves){
        const joint=limb.wrist,prev=rotations.get(limb)
        const bend=j=>Math.acos(Math.max(-1,Math.min(1,point.set(0,1,0).applyQuaternion(j.quaternion).y)))*180/Math.PI
        gauge('bend',bend(joint),limb.side)
        gauge('elbow',bend(limb.elbow),limb.side)
        if(prev)gauge('turn',prev.angleTo(joint.quaternion)/dt,limb.side)
        rotations.set(limb,joint.quaternion.clone())
        for(const bone of [limb.elbow,joint]){
          const at=bone.getWorldPosition(new Vector3()),before=previous.get(bone)
          if(before)gauge('speed',at.distanceTo(before)/dt,limb.side)
          previous.set(bone,at)
        }
      }
      if((j%15===0||cut===4.62&&j%6===0&&t<7.6)&&t>=3&&t<=16){
        for(let i=j%11;i<position.count;i+=11){
          mesh.applyBoneTransform(i,point.fromBufferAttribute(position,i)).applyMatrix4(mesh.matrixWorld)
          gauge('window',sign*point.x)
          gauge('row',seat.z-point.z)
          checks++
        }
      }
      if(pencil){
        const progress=ink.reduce((n,b)=>n+(b.position.z>.008?b.scale.x:0),0)
        if(t<4||cut<0)assert.equal(progress,0,'A whale appeared on the page before the sighting')
        assert.ok(progress>=last,'A pencil stroke vanished from the sketchbook')
        if(progress>last){
          const p=item.worldToLocal(pencil.getWorldPosition(point))
          assert.ok(Math.abs(p.x)<.083&&Math.abs(p.y)<.102,'The pencil left the paper')
          // Find the actual growing end on the skinned page.
          const edge=ends[Math.ceil(progress)-1]
          const tip=new Vector3()
          for(const k of edge){
            mesh.applyBoneTransform(k,where.fromBufferAttribute(position,k)).applyMatrix4(mesh.matrixWorld)
            tip.addScaledVector(item.worldToLocal(where),.5)
          }
          gauge('contact',p.distanceTo(tip))
          drawing++
          if(act.pitch<-.18)down++
        }
        last=progress
        if(item.rotation.z>1.17)turned++
      }else{
        const hand=f.sleeves[0]
        const finger=point.set(.011,-.121,-.037).multiplyScalar(hand.palmScale??1)
        const p=f.head.worldToLocal(hand.index.localToWorld(finger))
        const distance=p.distanceTo(where.set(-.269,.017,.019))
        peak=Math.max(peak,item.position.y)
        if(distance<.034&&item.position.y>.45)held++
      }
    }
    if(process.env.COMPANY_DETAIL)console.log(part.name,sign,cut,{turned,drawing,down,held,peak,last})
    if(!cut&&pencil){
      if(turned>200&&drawing>115&&down>drawing*.78&&ink.length>=12&&last===ink.length)notes++
    }else if(!cut&&held>50)ears++
    if(cut===-1||cut===-3)assert.equal(turned+held,0,'The optional performance ignored reduced motion')
    if(cut!==-1&&cut)interrupts++
    if(pencil)assert.ok(Math.abs(item.rotation.z)<.17,'June could not put her book down')
    f.dispose()
  }
  console.log(notes,'whales sketched ·',ears,'recordings ·',interrupts,'interruptions ·',checks,'moving samples')
  if(process.env.COMPANY_DETAIL)console.log(worst)
  assert.equal(notes,2,'June never turned her book and drew the whale')
  assert.equal(ears,2,'Kit never listened to the headphones while recording')
  assert.ok(worst.contact.value<.0035,'The pencil wrote in midair')
  assert.ok(worst.speed.value<5.5&&worst.turn.value<22,'An arm snapped away from the sighting')
  assert.ok(worst.bend.value<90&&worst.elbow.value<155,'A wrist or elbow was folded too far')
  assert.ok(worst.window.value<1.18&&worst.row.value<.565,'The new gestures reached outside the seat')
}finally{await server.close()}
