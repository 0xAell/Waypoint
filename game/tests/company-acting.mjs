import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {Line3,Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {Company}=await server.ssrLoadModule('/src/company/company.ts')
  const {scenes,pairs}=await server.ssrLoadModule('/src/company/script.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {edges}=await server.ssrLoadModule('/src/company/objects.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {deck,bench}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const timings=process.env.COMPANY_TIMINGS??'src/company/recordings.ts'
  const recorded=existsSync(timings)?await server.ssrLoadModule('/'+timings):undefined
  const worst={}
  const point=new Vector3()
  let checks=0
  const dt=1/30
  for(const sign of [1,-1]){
    const tickets=Array.from({length:6},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
    const seats=tickets.map((_,i)=>({x:sign*(i%2===0?-.944:.944),y:deck,z:bench[2+Math.floor(i/2)],taken:true,vip:true,narrow:false}))
    const co=new Company(tickets,seats)
    if(recorded){co.durations=recorded.durations;co.envelopes=recorded.envelopes}
    const players={}
    for(const [i,ticket] of tickets.entries()){
      const part=co.person(ticket)
      const {fig:f,performance:act}=tailor(part)
      const seat=seats[i]
      f.root.position.set(seat.x,seat.y,seat.z)
      f.onboard=f.focus=true
      f.seatSide=Math.sign(seat.x)
      f.sit=f.sitTarget=1
      f.seatPose=new SeatPose()
      co.seat({ticket,rider:{fig:f,seat,state:'seated'},performance:act})
      const mesh=f.meshes[0],{position,skinIndex}=mesh.geometry.attributes
      const limb=mesh.skeleton.bones.map(b=>{
        for(let joint=b;joint;joint=joint.parent){
          if(joint===f.extras.item)return true
          if(f.sleeves.some(a=>a.upper===joint))return true
        }
        return false
      })
      const samples=[]
      for(let i=0;i<position.count;i++)if(limb[skinIndex.getX(i)])samples.push(i)
      let axis
      if(f.extras.pencil){
        const pencil=mesh.skeleton.bones.indexOf(f.extras.pencil)
        const eraser=new Vector3()
        for(const j of samples){
          if(skinIndex.getX(j)!==pencil)continue
          point.fromBufferAttribute(position,j)
          if(point.length()>.14)eraser.add(point)
        }
        axis=eraser.normalize()
      }
      players[part.voice]={part,seat,act,f,mesh,samples,axis}
    }
    const frames={}
    const previous=new Map()
    let t=0
    const record=(key,value,line,voice)=>{
      if(!worst[key]||value>worst[key].value)worst[key]={value,key:line,voice}
    }
    for(const scene of scenes){
      const roles=pairs.find(pair=>pair.includes(scene.lines[0].voice))
      previous.clear()
      // No stand-ins, no teleporting someone into earshot. Give the
      // actors a chance to return to their own business between scenes.
      for(let n=0;n<32;n++){
        co.step({gLong:0,gLat:0},dt,t+=dt,true)
        for(const voice of roles){
          const {f,seat}=players[voice]
          f.seatPose.follow(f,seat,dt,0)
          f.update(dt,t)
        }
      }
      assert.ok(co.playScene(scene.id),scene.id)
      let justFinished
      for(let n=0;n<1000;n++){
        co.step({gLong:0,gLat:0},dt,t+=dt,false)
        const line=co.line
        if(line)justFinished=line.key
        if(!line&&frames[scene.id+'4'])break
        for(const voice of roles){
          const {f,seat,part,act,mesh,samples,axis}=players[voice]
          f.swayX=.068*Math.cos(t*1.53)
          f.swayZ=.071*Math.sin(t*2.63)
          f.seatPose.follow(f,seat,dt,0)
          f.update(dt,t)
          f.root.updateMatrixWorld(true)
          const key=line?.key??scene.id
          const item=f.extras.item
          if(!line&&(voice==='leon'&&['turn1','turn2'].includes(justFinished)||voice==='june'&&justFinished==='drawing2')){
            const print=new Vector3(0,0,1).transformDirection(item.matrixWorld)
            assert.ok(-f.seatSide*print.x>.401,'The page fell back to the lap in the breath after '+justFinished)
          }
          const position=b=>b.getWorldPosition(new Vector3())
          const track=(name,b)=>{
            const p=position(b)
            if(previous.has(b))record(name,p.distanceTo(previous.get(b))/dt,key,voice)
            previous.set(b,p)
          }
          for(const a of f.sleeves){
            track('elbow',a.elbow)
            track('wrist',a.wrist)
            const tilt=point.set(0,1,0).applyQuaternion(a.wrist.quaternion).y
            record('bend',Math.acos(Math.min(1,Math.max(-1,tilt)))*180/Math.PI,key,voice)
          }
          track('item',item)
          const edge=edges[part.activity]
          const grip=f.sleeves.find(a=>a.side===edge.hand)
          const palm=new Vector3(-grip.side*(edge.round?.036:.027),-.059,edge.round?0:-.015)
          const corner=item.localToWorld(new Vector3(grip.side*edge.half,edge.y,edge.z??0))
          record('gap',grip.wrist.localToWorld(palm).distanceTo(corner),key,voice)
          if(!line)continue
          assert.equal(!!f.lips.active,line.voice===voice,'The listener spoke over '+key)
          const frame=frames[key]??={}
          const takes=frame[voice]??=[]
          const d=f.seatSide
          if(n%9===0){
            for(let i=n%13;i<samples.length;i+=13){
              const j=samples[i]
              mesh.applyBoneTransform(j,point.fromBufferAttribute(mesh.geometry.attributes.position,j)).applyMatrix4(mesh.matrixWorld)
              record('window',d*point.x,key,voice)
              record('row',seat.z-point.z,key,voice)
            }
          }
          const forward=new Vector3(0,0,1).transformDirection(item.matrixWorld)
          const top=new Vector3(0,1,0).transformDirection(item.matrixWorld)
          const free=f.sleeves.find(a=>a!==grip)
          if(axis&&(key==='drawing2'||key==='squeak2')&&n%9===0){
            const shaft=new Line3(position(f.extras.pencil),f.extras.pencil.localToWorld(axis.clone().multiplyScalar(.126)))
            const nearest=new Vector3()
            const {skinIndex,position:points}=mesh.geometry.attributes
            for(const bone of [free.thumb,free.index]){
              const id=mesh.skeleton.bones.indexOf(bone)
              let radius=1
              for(const j of samples){
                if(skinIndex.getY(j)!==id)continue
                mesh.applyBoneTransform(j,point.fromBufferAttribute(points,j)).applyMatrix4(mesh.matrixWorld)
                radius=Math.min(radius,shaft.closestPointToPoint(point,true,nearest).distanceTo(point))
              }
              record('pencil',radius,key,voice)
            }
          }
          takes.push({at:line.elapsed/line.duration,yaw:act.yaw*d,pitch:act.pitch,
            smile:act.smile,raise:act.raise,rim:f.extras.rims?.rotation.x,
            towards:-d*forward.x,aim:-d*top.x,x:-d*item.position.x,y:item.position.y,
            index:Math.abs(free.index.rotation.z-free.fingers.rotation.z),
            pen:f.extras.pencil&&item.worldToLocal(position(f.extras.pencil)).distanceTo(new Vector3(-.006,.049,.016)),
            point:axis&&-d*axis.clone().transformDirection(f.extras.pencil.matrixWorld).x,
            high:f.extras.pencil&&f.torso.worldToLocal(position(f.extras.pencil)).y,
            left:f.tap+(f.legs[1].pitch??0),right:f.legs[0].pitch??0})
          checks++
        }
      }
    }
    assert.equal(Object.keys(frames).length,60)
    for(const [key,voices] of Object.entries(frames)){
      assert.equal(Object.keys(voices).length,2)
      for(const [voice,read] of Object.entries(voices)){
        if(process.env.COMPANY_DETAIL)console.log(key,voice,...['yaw','pitch','smile','raise','towards','aim','x','y','index','pen','rim'].map(k=>{
          const values=read.map(r=>r[k])
          return Math.round((['pitch','pen','rim'].includes(k)?Math.min(...values):Math.max(...values))*100)
        }))
      }
    }
    const reaches=(key,voice,predicate,reason)=>assert.ok(frames[key][voice].some(predicate),key+' '+voice+' '+reason)
    reaches('shoes1','vera',f=>f.pitch<-.21&&f.yaw>.32,'did not look at his shoes')
    reaches('shoes1','leon',f=>f.pitch<-.29,'missed the glance at his own shoes')
    reaches('shoes2','leon',f=>f.at<.41&&f.left>f.right+.079,'does not tap his left toe')
    reaches('shoes2','leon',f=>f.at>.42&&f.right>f.left+.079,'does not follow with the right')
    reaches('hem2','vera',f=>f.rim<-.042,'never squinted over her glasses')
    reaches('turn2','leon',f=>f.towards>.43,'did not turn the diagram to face Vera')
    reaches('squeak2','kit',f=>f.aim>.37,'missed the invitation to point the microphone')
    reaches('squeak2','june',f=>f.point>.46&&f.high>.474,'did not point the pencil at the window')
    reaches('dryer3','kit',f=>f.smile<.115,'still grinning during a difficult moment')
    reaches('drawing2','june',f=>f.towards>.43&&f.pen<.029,'did not show the drawing and point to the woman on the folding table')
    reaches('seed3','frank',f=>f.at<.33&&f.index>1,'missing the count of one')
    reaches('name2','inez',f=>f.raise>.42,'did not register the name')
    reaches('sandwich2','inez',f=>f.y>.327&&f.x>.015,'did not show Frank the bag of rolls')
    for(const [take,at] of [['turn1',.37],['turn2',.55],['squeak2',.329],['drawing2',.69],['seed3',.13],['bowl1',.39]]){
      const scene=take.slice(0,-1)
      assert.ok(co.playScene(scene))
      previous.clear()
      let stopped=0
      for(let frame=0;frame<700&&stopped<21;frame++){
        if(co.line?.key===take&&co.line.elapsed/co.line.duration>at)co.context.quiet=true
        if(co.context.quiet)stopped++
        co.step({gLong:0,gLat:0},dt,t+=dt,false)
        for(const {f,seat,part} of Object.values(players)){
          f.seatPose.follow(f,seat,dt)
          f.update(dt,t)
          if(!stopped&&co.line?.key!==take)continue
          for(const arm of f.sleeves)for(const b of [arm.wrist,arm.elbow]){
            const p=b.getWorldPosition(new Vector3())
            if(stopped&&previous.has(b))record('interrupted',p.distanceTo(previous.get(b))/dt,take,part.voice)
            previous.set(b,p)
          }
        }
      }
      assert.equal(stopped,21)
      co.context.quiet=false
    }
    co.clear()
    for(const {f} of Object.values(players))f.dispose()
  }
  console.log('Two-sided scene rehearsal ·',checks,'speaker and listener frames ·',worst)
  assert.ok(worst.gap.value<.003,'An actor dropped their prop')
  assert.ok(worst.bend.value<90,'An actor folded the wrist back against a sleeve')
  assert.ok(worst.pencil.value<.0075,'The pencil floated out of June’s grip')
  assert.ok(worst.wrist.value<5.5&&worst.elbow.value<5.5,'An actor snapped to the next pose')
  assert.ok(worst.item.value<2.7,'A prop snapped into position')
  assert.ok(worst.interrupted.value<5.5,'An interrupted actor snapped back to rest')
  assert.ok(worst.row.value<.565,'An arm passed through a seat')
  assert.ok(worst.window.value<1.185,'A sleeve went through the window')
} finally {await server.close()}
