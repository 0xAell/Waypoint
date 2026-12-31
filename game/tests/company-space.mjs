import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Vector3} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {action}=await server.ssrLoadModule('/src/company/reactions.ts')
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {bench,deck}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const tickets=Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  const people=cast(tickets),stats={},profiles={}
  const dt=1/30
  let checks=0
  for(const person of people.values()){
    const {fig:f,performance:act}=tailor(person,!!process.env.COMPANY_WINTER)
    const model=f.meshes[0]
    const {position,skinIndex}=model.geometry.attributes
    const {bones}=model.skeleton
    const groups=bones.map(bone=>{
      for(const arm of f.sleeves){
        if(bone===arm.wrist||bone===arm.thumb||bone===arm.fingers||bone===arm.index)return 'palm'
        if(bone===arm.upper||bone===arm.elbow)return 'arm'
      }
      for(const leg of f.legs)if(bone===leg.shoe)return 'shoe'
      for(let b=bone;b;b=b.parent)if(b===f.extras.item||b===f.extras.pencil)return 'item'
      return 'suit'
    })
    for(const sign of [-1,1]){
      const seat={x:sign*.944,y:deck,z:bench[2],taken:true,vip:true,narrow:false}
      const q={id:person.id,name:person.name,x:seat.x,y:1.78,z:seat.z,
        gesture:person.handover.hand,reaction:'',event:'idle',time:0}
      f.root.position.set(seat.x,seat.y,seat.z)
      f.seatPose=new SeatPose()
      f.onboard=true
      f.sit=f.sitTarget=1
      f.seatSide=sign
      const context={position:'wheel'}
      for(let j=0;j<321;j++){
        if(j===61){q.event='handover';q.time=0;context.position='aisle';context.x=0;context.z=-2.15}
        if(j===193){q.event='greet';q.time=0;q.gesture=action(person,'greet')[0]}
        if(j===246){q.event='rough';q.time=0;q.gesture='brace'}
        if(j===279){q.event='flood';q.time=0;q.gesture='lift';context.event='flood';context.water=.149}
        act.step(f,q,undefined,context,dt,dt*j,null)
        q.time+=dt
        f.swayX=j>244&&j<278?-.185:0
        f.swayZ=-sign*.074*Math.sin(j*.061)
        f.seatPose.follow(f,seat,dt,0)
        f.update(dt,dt*j)
        if(j%11||j<11)continue
        f.root.updateMatrixWorld(true)
        const point=new Vector3()
        const add=(group,value)=>{
          const data=stats[group]
          if(!data||value>data.value){
            stats[group]={value:+value.toFixed(5),name:person.name,sign,t:+(dt*j).toFixed(2),
              xyz:point.toArray().map(v=>Math.round(v*1000))}
          }
          const line=profiles[person.name]??={}
          if(value>(line[group]??0))line[group]=+value.toFixed(4)
        }
        for(let i=j%9;i<position.count;i+=9){
          const kind=groups[skinIndex.getX(i)]
          model.applyBoneTransform(i,point.fromBufferAttribute(position,i)).applyMatrix4(model.matrixWorld)
          if(kind==='shoe')add('floor',deck-point.y)
          add(kind+' window',sign*point.x)
          if(kind!=='shoe')add(kind+' row',seat.z-point.z)
          if(kind!=='shoe')add(kind+' neighbor',sign*(seat.x-point.x))
          checks++
        }
      }
    }
    f.dispose()
  }
  console.log('Sampled',checks,'moving points',Object.entries(stats).map(([k,p])=>k+' '+p.name+' '+p.value+' @'+p.t).join(' · '))
  if(process.env.COMPANY_DETAIL)console.log(profiles)
  assert.ok(stats.floor.value<.01)
  for(const kind of ['arm','suit','palm','shoe','item']){
    assert.ok(stats[kind+' window'].value<1.185,'Outside the window: '+kind)
    if(kind==='shoe')continue
    assert.ok(stats[kind+' row'].value<.565,'Through the next row: '+kind)
  }
} finally {await server.close()}
