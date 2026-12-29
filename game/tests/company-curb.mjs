import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const tickets=Array.from({length:114},(_,i)=>({from:0,to:3,style:4837+i,paid:true}))
  const dt=1/30,at=new Vector3()
  const winter=!!process.env.COMPANY_WINTER
  let seen=0,stopped=0,raised=0,checked=0,huddled=0
  const worst={}
  const note=(kind,value,who,j)=>{
    if(!worst[kind]||value>worst[kind].value)worst[kind]={value,who,j}
  }
  for(const part of cast(tickets).values()){
    const {fig:f,performance:act}=tailor(part,winter)
    const d=part.id%2?-1:1
    const yaw=d<0?Math.PI:0
    const along=(part.id%3)*.98-3.56
    const lead=part.id%3===0
    const bus={x:0,y:0,z:0,yaw,v:0}
    f.root.position.set(d*2.51,.17,d*along)
    f.root.rotation.y=yaw+Math.PI/2
    f.focus=true
    let level=0,noticed=false,down=false,cold=false
    const last=new Map()
    for(let j=0;j<480;j++){
      const t=j*dt,s=Math.max(0,t-6)
      const dist=36*Math.max(0,1-s/6)**1.48
      bus.z=d*dist
      bus.v=s>0&&s<6?8.88*(1-s/6)**.48:0
      const waiting=j<444
      act.travel(f,dt,t,false,t,waiting?bus:undefined,lead)
      f.update(dt,t)
      if(waiting&&act.lids>.081&&act.lean<-.054&&f.sleeves[0].upper.position.y>.496)cold=true
      if(j<170&&act.pitch<-.27)down=true
      if(dist>8&&dist<19&&act.yaw>.47)noticed=true
      if(j===376&&act.yaw<-.052)stopped++
      for(const a of f.sleeves){
        const height=a.wrist.getWorldPosition(at).y
        if(j>185&&j<337)level=Math.max(level,(height-.17)/f.scale)
        if(a===f.sleeves[0])note('high',level,part.name,j)
        const prev=last.get(a)
        if(j>20){
          note('hand',at.distanceTo(prev.wrist)/dt,part.name,j)
          note('elbow',a.elbow.getWorldPosition(at).distanceTo(prev.elbow)/dt,part.name,j)
          note('wrist',Math.acos(Math.max(-1,Math.min(1,at.set(0,1,0).applyQuaternion(a.wrist.quaternion).y)))*180/Math.PI,part.name,j)
        }
        last.set(a,{wrist:a.wrist.getWorldPosition(new Vector3()),elbow:a.elbow.getWorldPosition(new Vector3())})
      }
    }
    assert.ok(Math.abs(act.yaw)<.018,'A rider kept looking back once walking')
    assert.ok(act.lids<.01&&f.sleeves[0].upper.position.y<.494,'A passenger stayed hunched over at the register')
    if(cold)huddled++
    if(noticed)seen++
    if(lead&&level>1.365)raised++
    if(down)checked++
    f.dispose()
  }
  console.log(seen,'noticed the bus ·',stopped,'followed it in ·',raised,'hailed ·',checked,'checked belongings',worst)
  assert.equal(seen,tickets.length,'Waiting people never noticed their approaching bus')
  assert.equal(huddled,winter?tickets.length:0,'Winter riders should tuck their chins and lift their shoulders')
  assert.ok(stopped>=tickets.length*.95,'Passengers did not look from the approaching bus to the driver')
  assert.ok(raised>=9&&raised<tickets.length/3,'The head of the queue did not have an individual greeting')
  assert.ok(checked>=22,'Nobody looked at their belongings while waiting')
  assert.ok(worst.hand.value<4.2&&worst.elbow.value<5.45)
  assert.ok(worst.wrist.value<91,'A wrist folded against a sleeve')
}finally{await server.close()}
