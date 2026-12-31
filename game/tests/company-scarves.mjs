import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const source=id=>server.ssrLoadModule('/src/'+id+'.ts')
  const {cast}=await source('company/casting')
  const {style}=await source('company/styles')
  const {tailor}=await source('company/wardrobe')
  const {SeatPose}=await source('bus/seatPose')
  const {bench,deck}=await source('bus/saloon')
  const people=cast(Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true})))
  const dot=new Vector3(),local=new Matrix4(),dt=1/30
  let checks=0,low=1,failures=[]
  for(const winter of [false,true])for(const part of people.values()){
    const styleOf=style(part)
    const {fig:f,performance:act}=tailor(part,winter)
    const mesh=f.meshes[0],{position,skinIndex}=mesh.geometry.attributes
    const cloth=[]
    const torso=mesh.skeleton.bones.indexOf(f.torso)
    for(let k=0;k<position.count;k++)if(skinIndex.getX(k)===torso&&position.getY(k)>.433&&position.getZ(k)<.025)cloth.push(k)
    assert.ok(cloth.length>80)
    const sign=part.id%2?1:-1
    const seat={x:sign*.944,z:bench[2],y:deck,narrow:false,vip:true,taken:true}
    f.root.position.set(seat.x,seat.y,seat.z)
    f.sit=f.sitTarget=1
    f.onboard=f.focus=true
    f.seatSide=sign
    f.seatPose=new SeatPose()
    const q={x:seat.x,y:1.78,z:seat.z,gesture:part.handover.hand,event:'idle',time:0}
    const context={position:'wheel'}
    let clearance=1,when,nearest
    for(let j=0;j<226;j++){
      if(j===79){q.event='handover';q.time=0;Object.assign(context,{position:'aisle',x:.08,z:-2.15})}
      if(j===187){q.event='greet';q.time=0;q.gesture='wave'}
      act.step(f,q,undefined,context,dt,j*dt,null)
      q.time+=dt
      f.swayZ=-.073*Math.sin(j*.081)
      f.seatPose.follow(f,seat,dt)
      f.update(dt,j*dt)
      if(j<18||j%9)continue
      f.root.updateMatrixWorld(true)
      local.copy(f.head.matrixWorld).invert().multiply(mesh.matrixWorld)
      // Work in head space so a turned face sees the same clearance
      // requirement as a rider looking down to read. The collar may
      // cup the chin, never intersect the speaking mouth.
      for(const k of cloth){
        const p=mesh.applyBoneTransform(k,dot.fromBufferAttribute(position,k)).applyMatrix4(local)
        if(Math.abs(p.x)<.042&&p.z<-.16){
          const gap=-.107-p.y
          if(gap<clearance){clearance=gap;when=j;nearest=p.toArray().map(n=>Math.round(n*1000))}
        }
        checks++
      }
    }
    if(clearance<.002)failures.push([winter?1:0,part.name,styleOf.outfit,Math.round(clearance*1000),when,nearest])
    low=Math.min(clearance,low)
    f.dispose()
  }
  if(failures.length)console.log(JSON.stringify(failures))
  assert.ok(low>=.002,failures.length+' collars reach the mouth, worst gap '+(low*1000).toFixed(1)+' mm')
  console.log(checks,'collar points · closest to the lip in head space',(low*1000).toFixed(1),'mm')
}finally{await server.close()}