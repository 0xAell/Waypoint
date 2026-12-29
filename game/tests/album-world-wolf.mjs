import assert from 'node:assert/strict'
import {createServer} from 'vite'

const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
try{
  const {WolfRig,wolfSize,wolfRuns,callAt}=await app.ssrLoadModule('/src/album/worlds/wolf.ts')
  const gait=new WolfRig()
  const previous=gait.legs.map(l=>({point:l.paw.point.clone(),planted:false}))
  let slide=0,stretch=0,contacts=0,total=0
  const snapshot=t=>{
    gait.update(t)
    return [gait.head.point.toArray(),gait.jaw.q.toArray(),gait.tail.q.toArray(),...gait.legs.map(l=>l.knee.toArray())]
  }
  const at=snapshot(126.19)
  let sweep=0
  for(let frame=0;frame<259.592*120;frame++){
    const t=frame/120
    gait.update(t)
    total++
    let support=0
    for(let i=0;i<4;i++){
      const limb=gait.legs[i],point=limb.paw.point,old=previous[i]
      assert(point.y>=-1e-9,'Below the sleepers at '+t)
      const delta=wolfSize*old.point.distanceTo(point)
      if(frame)sweep=Math.max(sweep,delta)
      if(limb.planted){
        assert(Math.abs(point.y)<1e-8)
        support++
        if(old.planted){contacts++;slide=Math.max(slide,delta)}
      }
      stretch=Math.max(stretch,wolfSize*Math.abs(limb.upper.scale.y-limb.long),wolfSize*Math.abs(limb.lower.scale.y-limb.short))
      assert(Number.isFinite(limb.knee.lengthSq()+limb.heel.q.length()))
      old.point.copy(point)
      old.planted=limb.planted
    }
    assert(support>=2,'No planted diagonal pair at '+t)
  }
  assert(slide<.00001,'Slipping '+slide)
  assert(stretch<.00001,'Overextended '+stretch)
  assert(sweep<.22,'Discontinuous gait '+sweep)
  assert.deepEqual(at,snapshot(126.19))
  assert.equal(wolfRuns(259),5)
  assert.equal(callAt(44),1)
  assert.equal(callAt(156),1)
  assert.equal(callAt(215),0)
  console.log(JSON.stringify({poses:total,contacts,maxSlideMeters:slide,maxStretchMeters:stretch,maxSweepMeters:sweep}))
}finally{await app.close()}
