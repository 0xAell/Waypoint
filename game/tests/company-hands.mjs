import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {deck,bench}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const tickets=Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  let signals=0,contacts=0,closest=1
  for(const part of cast(tickets).values()){
    if(part.activity!=='phone'&&part.activity!=='rest')continue
    const {fig:f,performance:act}=tailor(part)
    const sign=part.id%2?-1:1
    const seat={x:sign*.944,y:deck,z:bench[2],taken:true,vip:true,narrow:false}
    const q={x:seat.x,y:1.78,z:seat.z,gesture:'point',event:'idle',time:0}
    f.root.position.set(seat.x,seat.y,seat.z)
    f.onboard=true
    f.sit=f.sitTarget=1
    f.seatSide=sign
    f.seatPose=new SeatPose()
    const mesh=f.meshes[0],{position,skinIndex}=mesh.geometry.attributes
    const free=f.sleeves.find(a=>a.side!==(part.activity==='phone'?(part.look%2?1:-1):sign))
    const bone=mesh.skeleton.bones.indexOf(free.index)
    const painted=[]
    for(let i=0;i<position.count;i++)if(skinIndex.getY(i)===bone)painted.push(i)
    assert.ok(painted.length>=40,'No moving index finger on '+part.name)
    const key=new Vector3()
    const inSpace=(i,b)=>b.worldToLocal(mesh.applyBoneTransform(i,key.fromBufferAttribute(position,i)).applyMatrix4(mesh.matrixWorld))
    let taps=0
    let pinTravel=0
    const pin=f.extras.pin
    const prev=pin?.position.clone()
    for(let j=0;j<636;j++){
      const t=j/30
      if(j===555){q.event='handover';q.time=0}
      act.step(f,q,undefined,{position:'wheel'},1/30,t,null)
      q.time+=1/30
      f.seatPose.follow(f,seat,1/30)
      f.update(1/30,t)
      if(j%3)continue
      const differential=Math.abs(free.index.rotation.z-free.fingers.rotation.z)
      const prop=f.extras.item
      if(pin){
        const path=pin.position.distanceTo(prev)
        if(j>=606)assert.ok(path<.000041,'Map kept moving after rider looked away')
        pinTravel+=path
        prev.copy(pin.position)
      }
      if(j<555&&prop&&differential>.759){
        f.root.updateMatrixWorld(true)
        let gap=1
        for(const i of painted){
          const p=inSpace(i,prop)
          if(Math.abs(p.x)<.034&&Math.abs(p.y)<.061)gap=Math.min(gap,p.z-.011)
        }
        if(gap<.006)taps++
        closest=Math.min(closest,gap)
      }
      if(j===606){
        assert.ok(differential>1,'All fingers pointing together on '+part.name)
        f.root.updateMatrixWorld(true)
        const knuckle=Math.min(...painted.map(i=>inSpace(i,free.wrist).y))
        assert.ok(knuckle<-.102,'Short index finger on '+part.name)
        signals++
      }
    }
    if(part.activity==='phone'){
      if(process.env.COMPANY_DETAIL)console.log(part.name,taps,closest,pinTravel)
      assert.ok(pinTravel>.037,'Map did not respond to touch')
      assert.ok(taps>=4,'A finger never found the map on '+part.name+'’s phone')
      contacts+=taps
    }
    f.dispose()
  }
  assert.ok(signals>=6&&contacts>16)
  assert.ok(closest>-.003,'Fingertip passed through the phone by '+Math.round(-closest*1000)+' mm')
  console.log(signals,'pointing gestures ·',contacts,'phone contacts · closest surface gap',Math.round(closest*1000),'mm')
} finally {await server.close()}
