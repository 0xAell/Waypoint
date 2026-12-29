import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {deck,bench}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const tickets=Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  const point=new Vector3(),mark=new Vector3(),local=new Matrix4()
  const dt=1/60
  let contacts=0,samples=0,miss=0,deepest=0
  for(const part of cast(tickets).values()){
    const hand=part.handover.hand
    if(!['brow','salute','chin','hush'].includes(hand))continue
    const {fig:f,performance:act}=tailor(part)
    const mesh=f.meshes[0],{position,skinIndex}=mesh.geometry.attributes
    const fingers=new Map()
    for(const arm of f.sleeves){
      const bones=[arm.wrist,arm.thumb,arm.index,arm.fingers].map(b=>mesh.skeleton.bones.indexOf(b))
      const points=[]
      for(let k=0;k<position.count;k++)if(bones.includes(skinIndex.getX(k)))points.push(k)
      assert.ok(points.length>100)
      fingers.set(arm.side,points)
    }
    for(const sign of [-1,1]){
      const seat={x:sign*.944,z:bench[2],y:deck,narrow:false,vip:true,taken:true}
      const q={x:seat.x,y:1.78,z:seat.z,gesture:hand,event:'idle',time:0}
      f.sit=f.sitTarget=1
      f.onboard=f.focus=true
      f.root.position.set(seat.x,seat.y,seat.z)
      f.seatSide=sign
      f.seatPose=new SeatPose()
      const context={position:'wheel'}
      let gap=0,depth=0,frames=0,touch=0
      for(let j=0;j<400;j++){
        if(j===70){
          q.event='handover'
          q.time=0
          Object.assign(context,{position:'aisle',x:.041,z:-3.23})
        }
        const age=(q.time-part.delay)*part.tempo
        act.step(f,q,undefined,context,dt,j*dt,null)
        q.time+=dt
        f.swayZ=-.076*Math.sin(j*.044)
        f.seatPose.follow(f,seat,dt)
        f.update(dt,j*dt)
        if(j<70||age<.12||age>3.74||j%4)continue
        f.root.updateMatrixWorld(true)
        local.copy(f.head.matrixWorld).invert().multiply(mesh.matrixWorld)
        let distance=1
        for(const [d,vertices] of fingers){
          if(f.extras.rims)mark.set(d*.135,.039,-.201).applyMatrix4(f.extras.rims.matrix)
          else if(hand==='salute')mark.set(d*.146,.07,-.106)
          else if(hand==='chin')mark.set(d*.06,-.14,-.153)
          else if(hand==='hush')mark.set(d*.021,-.093,-.178)
          else if(part.name==='Em')mark.set(d*.025,.104,-.224)
          else mark.set(d*.091,.058,-.166)
          for(const i of vertices){
            const p=mesh.applyBoneTransform(i,point.fromBufferAttribute(position,i)).applyMatrix4(local)
            distance=Math.min(distance,p.distanceTo(mark))
            // A conservative volume enclosed by the cheeks, chin and
            // scalp. Count the hand, including the thumb, during release.
            const r=Math.hypot(p.x/.147,p.y/.175,(p.z+.014)/.153)
            depth=Math.max(depth,.147*(1-r))
            samples++
          }
        }
        if(age>.91&&age<2.54){
          gap=Math.max(gap,distance)
          frames++
          if(distance<.019)touch++
        }
      }
      contacts+=touch
      miss+=frames-touch
      deepest=Math.max(deepest,depth)
      if(process.env.COMPANY_DETAIL)console.log(part.name,sign,hand,touch+'/'+frames,'gap',Math.round(gap*1000),'depth',Math.round(depth*1000))
    }
    f.dispose()
  }
  console.log(contacts,'contacts',miss,'misses',samples,'points · deepest',Math.round(deepest*1000),'mm')
  assert.ok(contacts>300&&miss===0,'Fingers lost contact with the turning face')
  assert.ok(deepest<.004,'Fingers passed through the face')
}finally{await server.close()}
