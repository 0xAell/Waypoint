import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Vector3} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {caneSide}=await server.ssrLoadModule('/src/company/objects.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {bench,deck}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const list=Array.from({length:42},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  const people=[...cast(list).values()].filter(p=>!p.voice)
  const dt=1/60,pt=bone=>bone.getWorldPosition(new Vector3())
  let holds=0,contacts=0,walking=0,closest=-Infinity,bend=0
  for(const person of people){
    const part={...person,cane:true}
    const {fig:f,performance:act}=tailor(part)
    const arm=f.sleeves.find(a=>a.side===caneSide(part))
    const {cane,ferrule}=f.extras
    assert.ok(cane&&ferrule,'No walking aid for '+person.name)
    assert.equal(f.meshes.length,1)
    const seat={x:.503,y:deck,z:bench[1],taken:true,vip:true,narrow:false}
    const q={id:person.id,name:person.name,x:seat.x,y:1.78,z:seat.z,gesture:person.handover.hand,reaction:'',event:'handover',time:0}
    let still=0,last
    for(let j=0;j<552;j++){
      if(j<150){
        const gait=j>=16?1.25:0
        f.root.position.z-=dt*gait
        f.pace=gait
        act.travel(f,dt,j*dt,false)
      }else if(j<200||j>=493){
        if(j===150){
          f.root.position.set(seat.x,seat.y,seat.z)
          f.pace=0;f.seatSide=1;f.onboard=true
          f.seatPose=new SeatPose();f.sitTarget=1
        }
        if(j===493)f.sitTarget=0
        act.travel(f,dt,j*dt,false)
      }else{
        if(j===378){q.time=0;q.event='greet';q.gesture='wave'}
        act.step(f,q,undefined,{position:'aisle',x:0,z:-3},dt,j*dt,null)
        q.time+=dt
      }
      f.seatPose?.follow(f,seat,dt,0)
      f.update(dt,j*dt)
      f.root.updateMatrixWorld(true)
      const head=pt(cane),foot=pt(ferrule)
      const floor=f.root.position.y
      assert.ok(foot.y-floor>-.004,person.name+' pierced the floor at '+j)
      const gap=arm.wrist.localToWorld(new Vector3(-arm.side*.023,-.058,0)).distanceTo(head)
      const axis=new Vector3(0,1,0).applyQuaternion(arm.wrist.quaternion)
      bend=Math.max(bend,Math.acos(Math.max(-1,Math.min(1,axis.y)))*180/Math.PI)
      closest=Math.max(closest,gap)
      assert.ok(gap<.007,person.name+' lost the handle at '+j+' by '+gap)
      const shaft=foot.distanceTo(head)/f.scale
      assert.ok(shaft>.81&&shaft<.963,person.name+' telescoping shaft '+shaft)
      if(j>=63&&j<146){
        walking++
        if(foot.y-floor<.016){
          contacts++
          if(last&&last.distanceTo(foot)<.009)still++
        }
      }
      last=foot
      if(f.sit>.98){
        assert.ok(foot.y-floor<.021,'Cane floating in saloon')
        assert.ok(foot.x>.322&&foot.x<.706&&foot.z>seat.z-.48&&foot.z<seat.z-.14,'Cane sticks into the aisle')
      }
      holds++
    }
    assert.ok(still>17,'No steady support stride for '+person.name)
    f.dispose()
  }
  assert.ok(contacts>walking*.32&&contacts<walking*.84,'Cane must alternate support and swing')
  console.log(holds,'cane grips ·',contacts,'of',walking,'moving samples grounded · widest handle gap',Math.round(1000*closest),'mm · wrist',bend.toFixed(2),'degrees')
  assert.ok(bend<90,'Wrist bent back too far at the handle')
} finally {await server.close()}
