import assert from 'node:assert/strict'
import {createServer} from 'vite'

const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
try{
  const {Hare}=await app.ssrLoadModule('/src/album/worlds/hare.ts')
  const h=new Hare(),positions=h.legs.map(l=>l.foot.point.clone())
  let stretch=0,slide=0,flights=0,contacts=0,ground=0,poses=0
  let last=false
  for(let frame=0;frame<150.58*120;frame++){
    const t=frame/120
    h.update(t,t)
    if(last&&!h.planted)flights++
    for(const [i,leg] of h.legs.entries()){
      stretch=Math.max(stretch,Math.abs(leg.upper.scale.y-leg.a),Math.abs(leg.lower.scale.y-leg.b))
      ground=Math.min(ground,leg.foot.point.y-.173,leg.knee.y-.317)
      if(last&&h.planted){
        slide=Math.max(slide,positions[i].distanceTo(leg.foot.point))
        contacts++
      }
      positions[i].copy(leg.foot.point)
    }
    last=h.planted
    poses++
  }
  console.log(JSON.stringify({poses,flights,contacts,stretch,slide,ground}))
  assert(stretch<.000001)
  assert(slide<.000001)
  assert(ground>-.000001)
  assert.equal(flights,14)
}finally{await app.close()}
