import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {createServer} from 'vite'

// Only the shadow sprite needs a canvas. Exercise the real Landing,
// Footsteps, SeatPose, figure, walking stick and hand solver on the CPU.
const shadow={name:'shadow',enforce:'pre',load(id){
  if(id.endsWith('/src/world/props.ts'))return 'export const softSprite=null'
}}
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},plugins:[shadow],optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {caneSide}=await server.ssrLoadModule('/src/company/objects.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {Footsteps}=await server.ssrLoadModule('/src/bus/stepwell.ts')
  const dt=1/60
  const worst={}
  let crossings=0,frames=0
  const tickets=Array.from({length:42},(_,i)=>({from:0,to:3,style:4837+i,paid:true}))
  const people=[...cast(tickets).values()].filter(p=>!p.voice)
  for(const person of people){
    if(process.env.COMPANY_NAME&&person.name!==process.env.COMPANY_NAME)continue
    const part={...person,cane:true}
    const {fig:f,performance:act}=tailor(part)
    const foot=new Footsteps(f),cabin=new Group()
    const shaft=f.extras.cane,ferrule=f.extras.ferrule
    cabin.add(f.root)
    const a=f.sleeves.find(arm=>arm.side===caneSide(part))
    const p=f.root.position
    for(const entering of [true,false]){
      for(const height of [.17,.261,.169]){
        cabin.userData.ramp=Number(height===.169)
        foot.cross(cabin,-4.45,entering,height)
        f.onboard=true
        f.seatPose=new SeatPose()
        f.doorway=true
        f.root.rotation.y=(entering?1:-1)*Math.PI/2
        const speed=f.pace=1.254
        let last
        for(let j=0;j<109;j++){
          p.x=entering?2.695-j*dt*speed:.418+j*dt*speed
          p.z=-4.45
          const grade=(kind,value)=>{
            if(!worst[kind]||value>worst[kind].value)worst[kind]={value,name:person.name,entering,height,x:p.x}
          }
          act.travel(f,dt,frames*dt,false,0,undefined,false,entering?'enter':undefined)
          foot.plant()
          f.seatPose.follow(f,null,dt)
          f.update(dt,frames*dt)
          frames++
          const palm=new Vector3(0,1,0).applyQuaternion(a.wrist.quaternion).y
          const elbow=a.elbow.position.clone().applyQuaternion(a.upper.quaternion).add(a.upper.position)
          const wrist=a.wrist.position.clone().applyQuaternion(a.elbow.quaternion).applyQuaternion(a.upper.quaternion).add(elbow)
          const tip=ferrule.getWorldPosition(new Vector3())
          const head=shaft.getWorldPosition(new Vector3())
          const own=f.root.worldToLocal(tip.clone())
          if(j>10){
            grade('flex',Math.acos(Math.max(-1,Math.min(1,palm)))*180/Math.PI)
            grade('bend',Math.abs(a.elbow.rotation.x)*180/Math.PI)
            grade('wrist',wrist.distanceTo(last.wrist)/dt)
            grade('elbow',elbow.distanceTo(last.elbow)/dt)
            grade('turn',a.wrist.quaternion.angleTo(last.q)/dt)
            grade('swing',tip.distanceTo(last.tip)/dt)
            grade('length',Math.abs(head.distanceTo(tip)/f.scale-.889))
            grade('below',foot.rise(own.x,own.z,.014)-own.y)
          }
          last={wrist,elbow,tip,q:a.wrist.quaternion.clone()}
        }
        crossings++
      }
    }
    foot.dispose()
    f.dispose()
  }
  console.log(crossings,'crossings ·',frames,'frames',worst)
  assert.ok(worst.below.value<.002&&worst.length.value<.009,'A stick buckled or pierced the step')
  assert.ok(worst.flex.value<90&&worst.bend.value<155,'A wrist folded back over its cuff')
  assert.ok(worst.elbow.value<5.3&&worst.wrist.value<4.5,'An arm snapped over the step')
  assert.ok(worst.turn.value<29&&worst.swing.value<7.2,'A cane flipped through the stepwell')
}finally{await server.close()}
