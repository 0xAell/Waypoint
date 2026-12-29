import assert from 'node:assert/strict'
import {createServer} from 'vite'

const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
try{
  const {Horse,circumference,mountScale,ringX,ringZ,pursuit}=await app.ssrLoadModule('/src/album/worlds/canter.ts')
  const pack=[new Horse(),new Horse(circumference/3),new Horse(circumference*2/3)]
  const previous=pack.map(h=>h.legs.map(l=>({point:l.hoof.p.clone(),planted:false})))
  let slide=0,reach=0,sweep=0,air=0,poses=0,contacts=0,exchange=0
  let projected=0,low=100,separation=100
  const snapshot=t=>{
    pack[0].update(t)
    return pack[0].legs.map(l=>[l.hoof.p.toArray(),l.joint.toArray(),l.forearm.q.toArray()])
  }
  const cue=snapshot(127.31)
  const pass=[]
  for(let frame=0;frame<192.203*120;frame++){
    const t=frame/120
    for(let n=0;n<3;n++){
      const horse=pack[n]
      horse.update(t)
      poses++
      let support=0
      for(let j=0;j<4;j++){
        const leg=horse.legs[j],state=previous[n][j],hoof=leg.hoof.p
        const delta=hoof.distanceTo(state.point)*mountScale
        if(frame)sweep=Math.max(sweep,delta)
        low=Math.min(low,hoof.y,leg.joint.y,leg.fetlock.y)
        reach=Math.max(reach,mountScale*Math.abs(leg.upper.size.y-leg.top),
          mountScale*Math.abs(leg.forearm.size.y-leg.arm),mountScale*Math.abs(leg.cannon.size.y-leg.shin))
        projected=Math.max(projected,(hoof.x*mountScale/ringX)**2+(hoof.z*mountScale/ringZ)**2)
        if(leg.planted){
          assert(Math.abs(hoof.y)<1e-8,'Lost ground contact')
          if(state.planted){
            slide=Math.max(slide,delta)
            contacts++
          }else if(frame&&n===0)pass.push(j)
          support++
        }
        state.planted=leg.planted
        state.point.copy(hoof)
      }
      if(!support)air++
      if(support===2)exchange++
    }
    for(let n=0;n<3;n++){
      separation=Math.min(separation,mountScale*pack[n].body.p.distanceTo(pack[(n+1)%3].body.p))
    }
  }
  console.log(JSON.stringify({poses,contacts,air,exchange,maxSlide:slide,maxStretch:reach,maxSweep:sweep,
    trackRadius:Math.sqrt(projected),low,minSeparation:separation,cycles:pursuit(192.203)/circumference}))
  assert(air>5000&&exchange>5000)
  assert(pass.length>500)
  assert(pass.every((hoof,i)=>!i||hoof===(pass[i-1]+1)%4),'Changed gallop sequence')
  assert(low>=-1e-8,'Below the trail')
  assert(separation>17,'Overlapping riders')
  assert(slide<.00001,'Sliding hoof')
  assert(reach<.00001,'Stretching a limb')
  assert(sweep<.6,'Discontinuous stride')
  assert(projected<1.29,'Stepped off the outcrop')
  assert.deepEqual(snapshot(127.31),cue)
}finally{await app.close()}
