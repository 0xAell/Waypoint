import assert from 'node:assert/strict'
import {createServer} from 'vite'

const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
try{
  const {Pilgrim}=await app.ssrLoadModule('/src/album/worlds/pilgrim.ts')
  const p=new Pilgrim().update(0,0)
  const last=p.legs.map(l=>l.shoe.p.clone()),down=[true,true]
  let steps=0,poses=0,contacts=0,slide=0,stretch=0,low=99
  const posesForSeek=[]
  for(let i=0;i<271.882*120;i++){
    const time=i/120
    p.update(time,time)
    if(i%419===0)posesForSeek.push({time,eye:p.eyes.clone()})
    let support=0
    for(const [j,leg] of p.legs.entries()){
      stretch=Math.max(stretch,Math.abs(leg.upper.length-1.517),Math.abs(leg.lower.length-1.519))
      if(down[j]&&!leg.planted)steps++
      if(leg.planted){
        support++
        if(down[j]){
          slide=Math.max(slide,last[j].distanceTo(leg.shoe.p))
          contacts++
        }
      }
      low=Math.min(low,leg.shoe.p.y-.339,leg.knee.y-.357)
      last[j].copy(leg.shoe.p)
      down[j]=leg.planted
    }
    assert(support>=1,'A slow walk keeps one foot on the ice')
    for(const arm of p.arms){
      stretch=Math.max(stretch,Math.abs(arm.upper.length-.971),Math.abs(arm.lower.length-.917))
    }
    poses++
  }
  for(const {time,eye} of posesForSeek.reverse())assert(eye.distanceTo(p.update(time,time).eyes)<.000001)
  console.log(JSON.stringify({poses,steps,contacts,stretch,slide,low,seeks:posesForSeek.length}))
  assert(stretch<.000001)
  assert(slide<.000001)
  assert(low>-.000001)
  assert.equal(steps,14)
}finally{await app.close()}
