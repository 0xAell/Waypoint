import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/borough/'+name+'.ts')
try{
 const {lots,at}=await load('addresses')
 const {Room}=await load('rooms')
 const {host}=await load('host')
 const {Damage}=await load('damage')
 const damage=new Damage({break(){}},{burst(){}})
 const tasks=new Set(),poses=new Set(),joins=new Set()
 let heads=0,hands=0,cups=0,looks=0
 for(const {entry:e} of lots){
   const r=new Room(e),h=r.host
   const sign=Math.sign(r.shelf.u-h.u)
   const key=h.task+sign
   if(!process.argv.includes('--all')&&!e.landmark&&joins.has(key)&&e.id%59)continue
   joins.add(key)
   tasks.add(h.task)
   const view=host(r,e.id%3===0),actor=view.actor
   const cam=at(e,h.u,h.d-1.54)
   const desk=view.anchor.getObjectByProperty('isSkinnedMesh',true)
   assert.ok(actor&&desk,'The live clerk needs a reference pose')
   const t=27*Math.PI*2/.74-actor.seed+5.98
   const pose=(at=t,reduced=false,y=e.y+1.636)=>{
     view.update(at,cam,reduced,y)
     const {body,head,arms}=actor
     for(const {side,upper,lower,hand} of arms){
       const pivot=new T.Vector3(side*actor.shoulder,.459,.003).applyQuaternion(body.quaternion).add(body.position)
       assert.ok(pivot.distanceTo(upper.position)<.001,'Detached sleeve on '+h.name)
       assert.ok(upper.position.distanceTo(lower.position)<.3021,'Filament in upper arm')
       assert.ok(lower.position.distanceTo(hand.position)<.3374,'Unreachable hand pose on '+h.name)
     }
     view.anchor.updateMatrixWorld(true)
     desk.skeleton.update()
     assert.ok(desk.skeleton.boneMatrices.every(Number.isFinite))
     looks++
     return {yaw:body.rotation.y+head.rotation.y,pitch:body.rotation.x+head.rotation.x,
       roll:body.rotation.z,lean:body.rotation.x,jaw:actor.lips.scale.y}
   }
   r.favor='asked'
   r.speaking=2.62
   const start=pose()
   r.speaking=1.637
   const shelf=pose()
   assert.ok(sign*(shelf.yaw-start.yaw)>.061,'No glance toward the goods at '+h.name+' · '+e.name)
   if(h.task==='talk'||sign===1&&['mail','tea','apples'].includes(h.task)||sign===-1&&['porter','basket'].includes(h.task)){
     const wrist=actor.arms.find(q=>q.side===-sign).hand.position
     assert.ok(-sign*wrist.x>.39&&wrist.y>1.17&&wrist.z<-.251,'No free hand indicating the shelf at '+e.name)
     hands++
   }
   r.speaking=.268
   const finish=pose()
   assert.ok(Math.abs(finish.yaw-start.yaw)<.076,'The clerk did not look back at the driver')
   const low=pose(t,false,e.y+1.17)
   assert.ok(finish.pitch-low.pitch>.121,'Looking above a seated visitor')
   const quiet=pose(t,true)
   r.speaking=2.33
   const impact=(u,y)=>{
     const hit={...at(e,h.u+u,h.d-1.5),y:e.y+y}
     damage.strike({room:r,piece:r.shelf,aim:{contact:hit},broken:false},false)
     assert.equal(r.speaking,0)
     assert.ok(r.startled>2)
     assert.equal(r.impact,hit,'Lost the physical contact point')
   }
   impact(-1.26,.71)
   assert.deepEqual(pose(t+8.31,true),quiet,'A reaction played in reduced motion')
   r.startled=2.47
   const recoil=pose()
   poses.add([recoil.lean-start.lean,recoil.roll-start.roll].map(k=>Math.round(k*100)).join(':'))
   r.startled=1.66
   const left=pose()
   impact(1.26,2.11)
   r.startled=1.66
   const right=pose()
   assert.ok(right.yaw-left.yaw>.83&&right.pitch-left.pitch>.443,'Missed the impact at '+e.name)
   r.startled=0
   r.speaking=1.632
   if(h.task==='tea'){
     const sip=27*Math.PI*2/.74-actor.seed+Math.PI/1.48
     pose(sip)
     const lips=actor.onHead(0,-.065,-.115).clone()
     const edge=new T.Vector3(0,.083,.049).applyQuaternion(actor.prop.quaternion).add(actor.prop.position)
     assert.ok(lips.distanceTo(edge)<.002,'The cup moved away from the mouth')
     cups++
   }
   for(let j=0;j<17;j++){
     r.startled=2.68*(1-j/16)
     r.speaking=0
     pose(t+j*.1675)
   }
   desk.geometry.dispose()
   view.dispose()
   heads++
 }
 assert.ok(tasks.size>=12&&hands>6&&cups>=2)
 assert.ok(poses.size>=12,'Every clerk had the same startle posture')
 console.log(heads,'staff,',tasks.size,'roles,',looks,'poses,',hands,'free hands,',cups,'steady cups,',poses.size,'distinct reactions')
}finally{await server.close()}
