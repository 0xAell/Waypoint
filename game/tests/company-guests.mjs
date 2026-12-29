import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {Company}=await server.ssrLoadModule('/src/company/company.ts')
  const {Guest}=await server.ssrLoadModule('/src/company/guest.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SPECIALS}=await server.ssrLoadModule('/src/passengers/rules.ts')
  const {deck,bench}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const dt=1/60
  const point=new Vector3(),up=new Vector3(0,1,0)
  for(const key of ['professor','kappa','mothman','hermit']){
    const issue=SPECIALS.find(s=>s.id===key)
    const ticket={from:2,to:5,guest:key,style:781,paid:true}
    const seat={x:key==='hermit'?-.503:.503,y:deck,z:bench[1],taken:true,vip:true,narrow:false}
    const co=new Company([ticket],[seat])
    const {fig:base,performance}=tailor(co.person(ticket))
    const f=issue.figure()
    for(const body of [base,f]){
      body.root.position.set(seat.x,seat.y,seat.z)
      body.sit=body.sitTarget=1
      body.seatSide=Math.sign(seat.x)
      body.seatPose=new SeatPose()
      body.onboard=body.focus=true
    }
    const guest=new Guest(issue.name,f,base,seat,performance)
    const member={ticket,rider:{fig:base,seat,state:'seated'},performance,guest}
    co.seat(member)
    let t=0
    const position=bone=>bone.getWorldPosition(new Vector3())
    const previous=new Map()
    let closest=1,fast=0,forward=0,side=0,level=1,top=0,samples=0,worst
    const tick=(seconds,patch={},approach=0)=>{
      Object.assign(co.context,patch)
      const frames=[]
      for(let j=0;j<Math.round(seconds/dt);j++){
        t+=dt
        if(approach)co.context.z+=approach*dt
        base.swayZ=-.069*Math.sin(t*2.61)
        base.swayX=.043*Math.cos(t*2.15)
        co.step({gLong:0,gLat:0},dt,t,false)
        base.seatPose.follow(base,seat,dt,0)
        base.update(dt,t)
        guest.pose(dt,t)
        f.root.updateMatrixWorld(true)
        assert.equal(co.line,null,'A guest borrowed a regular’s voice')
        assert.ok(!f.lips.active)
        const [right,left]=f.sleeves
        const e=f.extras
        if(e.water)level=Math.min(level,up.dot(new Vector3(0,1,0).transformDirection(e.water.matrixWorld)))
        for(const arm of f.sleeves){
          const p=position(arm.wrist)
          if(previous.has(arm)&&t>1)fast=Math.max(fast,p.distanceTo(previous.get(arm))/dt)
          previous.set(arm,p)
        }
        const crown=arm=>{
          const tip=new Vector3(-arm.side*.006,-.115,0).multiplyScalar(.923)
          const p=f.head.worldToLocal(arm.fingers.localToWorld(tip))
          return Math.hypot(Math.hypot(p.x,p.z)-.186,p.y-.217)
        }
        const salute=()=>{
          const tip=new Vector3(.013,-.124,-.037)
          return f.head.worldToLocal(right.fingers.localToWorld(tip)).distanceTo(new Vector3(-.125,.127,-.204))
        }
        frames.push({left:position(left.wrist).y,right:position(right.wrist).y,
          contact:e.water?Math.max(crown(left),crown(right)):salute(),
          wing:e.foldR?.rotation.z,antenna:e.feelerL?.rotation.z,boot:position(f.legs[0].shoe).y})
        if(j%7!==0||t<.48)continue
        for(const mesh of f.meshes){
          const {position:vertices}=mesh.geometry.attributes
          for(let k=j%6;k<vertices.count;k+=6){
            const {x,y,z}=mesh.applyBoneTransform(k,point.fromBufferAttribute(vertices,k)).applyMatrix4(mesh.matrixWorld)
            if(co.context.position==='aisle'){
              const edge=Math.max(0,x-.178,-.063-x)
              const gap=Math.hypot(edge,Math.max(0,Math.abs(y-2.047)-.016),z-co.context.z)
              if(gap<closest){closest=gap;worst={t,x,y,z}}
            }
            if(y>1.084)forward=Math.max(forward,seat.z-z)
            side=Math.max(side,Math.abs(x))
            top=Math.max(top,y)
            samples++
          }
        }
      }
      return frames
    }
    const rest=tick(2).at(-1)
    const first=tick(3.36,{position:'aisle',x:.131,z:-3.147,y:2.047})
    tick(1.94,{x:.171,z:-3.01},1.64)
    tick(1.56,{x:-.041,z:-.11},-2.17)
    tick(3.47,{position:'wheel',x:-.52,y:1.932,z:-4.45})
    tick(2.71,{position:'aisle',x:.139,z:-3.147,y:2.047})
    tick(1.8,{x:.171,z:-3.82},1.7)
    const afloat=tick(2.61,{event:'boat',water:.139}).at(-1)
    tick(2.9,{event:'land',water:0})
    const highest=hand=>Math.max(...first.map(v=>v[hand]))
    const movement=hand=>Math.max(...first.map(v=>Math.abs(v[hand]-rest[hand])))
    console.log(issue.name,samples,'points · nearest camera',Math.round(closest*1000),'mm · height',top.toFixed(3),
      '· wrist',fast.toFixed(2),'m/s · reach',forward.toFixed(3),'· wall',side.toFixed(3))
    if(process.env.COMPANY_DETAIL)console.log({rest,worst,level,left:highest('left'),right:highest('right'),
      contact:Math.min(...first.map(v=>v.contact)),antenna:movement('antenna'),wing:movement('wing'),boot:afloat.boot-rest.boot})
    if(key==='professor')assert.ok(highest('left')>rest.left+.211,'The professor never inspected the relief driver')
    if(key==='kappa'){
      assert.ok(first.some(p=>p.right>1.624&&p.left>1.624&&p.contact<.012),'Kappa did not steady the water')
      assert.ok(level>.984,'The dish emptied on the turn')
    }
    if(key==='hermit')assert.ok(first.some(p=>p.right>rest.right+.23&&p.contact<.012),'The old driver never returned the salute')
    if(key==='mothman')assert.ok(movement('antenna')>.152&&movement('wing')>.119,'Mothman never pulled in the wings')
    assert.ok(afloat.boot>rest.boot+.045,'Guest boots left behind in the flood')
    assert.ok(closest>.062,'The driver came through a guest in the aisle')
    assert.ok(fast<5,'A wrist snapped at a change of duty')
    // The Hermit always takes the front wheel bay, with 1.118 m pitch
    // to the single seat. His hanging lantern needs this extra room.
    const reach=key==='hermit'?bench[1]-bench[0]-.244:.582
    assert.ok(forward<reach&&side<1.17&&top<2.42,'The guest escaped the seat envelope')
    co.context.position='aisle'
    assert.equal(co.near(seat.x,seat.z)?.name,issue.name)
    assert.ok(co.greet(seat.x,seat.z))
    tick(.85)
    co.context.position='street'
    assert.equal(co.near(seat.x,seat.z)?.name,co.person(ticket).name)
    assert.equal(co.greet(seat.x,seat.z),false)
    co.clear()
    f.dispose()
    base.dispose()
  }
}finally{await server.close()}
