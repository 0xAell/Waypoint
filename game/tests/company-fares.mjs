import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {caneSide}=await server.ssrLoadModule('/src/company/objects.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const dt=1/60
  let hands=0,clipped=0,builtIn=0,looked=0,grips=0
  const worst={}
  const note=(kind,value,who,j)=>{
    if(!worst[kind]||value>worst[kind].value)worst[kind]={value,who,j}
  }
  for(const paid of [true,false]){
    const tickets=Array.from({length:114},(_,i)=>({from:0,to:3,style:4837+i,paid}))
    for(const person of cast(tickets).values()){
      const part={...person}
      if(['Vik','Mira','Dara','Bess','Manny'].includes(part.name))part.cane=true
      assert.equal(part.card,paid,'The model lost track of the fare type')
      const {fig:f,performance:act}=tailor(part,!!process.env.COMPANY_WINTER)
      const item=f.extras.item,pass=f.extras.pass
      const native=part.activity==='transfer'&&!paid||part.activity==='phone'&&paid
      if(native)assert.ok(!pass,'A second fare appeared in the other hand')
      else assert.ok(pass,'No fare for '+part.name)
      const tender=pass??item
      const carrier=tender.parent!==f.torso
      const home=tender.position.clone()
      if(native)builtIn++
      else if(carrier)clipped++
      else hands++
      f.focus=true
      f.root.position.set(2.09,.42,-4.45)
      f.root.rotation.y=Math.PI/2
      const last=new Map(),bus={x:0,y:0,z:0,yaw:0,v:0}
      let high=0,entry
      for(let j=0;j<217;j++){
        const x=2.09-Math.max(0,j-57)*dt*1.93
        f.pace=j<15?0:Math.min(1.94,(j-14)*.185)
        if(j===57){f.onboard=true;f.seatPose=new SeatPose()}
        f.root.position.x=Math.max(0,x)
        f.root.position.z=-4.45+Math.max(0,1.032-x)*.39
        f.root.rotation.y=Math.PI/2+Math.min(1.57,Math.max(0,1.25-x)*1.03)
        act.travel(f,dt,j*dt,false,0,j<15?bus:undefined,false,j<15?undefined:j<57?'ready':'enter')
        f.seatPose?.follow(f,null,dt)
        f.update(dt,j*dt)
        if(j>15){
          for(const a of f.sleeves){
            if(a.side===caneSide(part))continue
            // Grade the gesture in coat coordinates. Turning into the
            // aisle and crossing the step also move the whole person.
            const elbow=a.elbow.position.clone().applyQuaternion(a.upper.quaternion).add(a.upper.position)
            const wrist=a.wrist.position.clone().applyQuaternion(a.elbow.quaternion).applyQuaternion(a.upper.quaternion).add(elbow)
            const prior=last.get(a)
            if(prior){
              note('hand',wrist.distanceTo(prior.wrist)/dt,part.name,j)
              note('elbow',elbow.distanceTo(prior.elbow)/dt,part.name,j)
              note('turn',a.wrist.quaternion.angleTo(prior.q)/dt,part.name,j)
            }
            last.set(a,{wrist,elbow,q:a.wrist.quaternion.clone()})
            const bend=new Vector3(0,1,0).applyQuaternion(a.wrist.quaternion).y
            note('wrist',Math.acos(Math.min(1,Math.max(-1,bend)))*180/Math.PI,part.name,j)
          }
        }
        if(x<=1.048&&x>=.672){
          const target=tender.getWorldPosition(new Vector3())
          const reach=target.distanceTo(new Vector3(0,1.38,-4.65))
          const normal=new Vector3(0,0,-1).transformDirection(tender.matrixWorld)
          high=Math.max(high,target.y)
          note('distance',reach,part.name,j)
          note('angular',1-Math.abs(normal.x),part.name,j)
          if(!native&&!carrier){
            const near=Math.min(...f.sleeves.map(a=>a.wrist.getWorldPosition(new Vector3()).distanceTo(target)))
            note('grip',near,part.name,j)
            if(j===92){
              f.root.updateMatrixWorld(true)
              const arm=f.sleeves.find(a=>a.wrist.getWorldPosition(new Vector3()).distanceTo(target)<.144)
              const mesh=f.meshes[0],{position,skinIndex,skinWeight}=mesh.geometry.attributes
              const ids=['index','fingers','thumb','wrist'].map(k=>mesh.skeleton.bones.indexOf(arm[k]))
              const touch=[Infinity,Infinity,Infinity,Infinity],point=new Vector3()
              for(let k=0;k<position.count;k++){
                const id=ids.indexOf(skinWeight.getY(k)>.326?skinIndex.getY(k):skinIndex.getX(k))
                if(id<0)continue
                const p=tender.worldToLocal(mesh.applyBoneTransform(k,point.fromBufferAttribute(position,k)).applyMatrix4(mesh.matrixWorld))
                if(Math.abs(p.x)>(paid?.046:.052)||Math.abs(p.y)>.03)continue
                const depth=id===2?-p.z:p.z
                touch[id]=Math.min(touch[id],depth)
              }
              note('cross',.0012-Math.min(...touch),part.name,j)
              note('finger',Math.max(touch[0],touch[2]),part.name,j)
              grips++
            }
          }
          if(!entry)entry=Math.abs(act.pitch)+Math.abs(act.yaw)
        }
      }
      if(entry>.051)looked++
      note('low',1.46-high,part.name,0)
      if(!native&&!carrier)assert.ok(tender.position.distanceTo(home)<.001,'Pass still out in the aisle')
      f.dispose()
    }
  }
  console.log(hands,'in hand ·',clipped,'clipped ·',builtIn,'existing phones and transfers ·',looked,'driver glances',worst)
  assert.ok(hands>170&&clipped>2&&builtIn>19)
  assert.ok(looked>=210,'A lead character forgot to acknowledge the driver')
  assert.ok(worst.distance.value<.99&&worst.low.value<.13&&worst.angular.value<.41)
  assert.ok(worst.grip.value<.148,'A loose fare escaped the hand that held it')
  assert.equal(grips,hands)
  assert.ok(worst.cross.value<.001&&worst.finger.value<.004,'The card must sit between thumb and forefinger')
  assert.ok(worst.wrist.value<93&&worst.hand.value<4.3&&worst.elbow.value<5.45)
  assert.ok(worst.turn.value<25,'A palm reversed on the way to a pocket')
}finally{await server.close()}
