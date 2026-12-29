import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {lots}=await load('borough/addresses')
  const {artwork}=await load('borough/prints')
  const {pictures}=await load('borough/finishes')
  const halls=lots.filter(l=>l.entry.landmark)
  let pieces=0,maximum=0
  function paint(e,slot){
    const calls=[]
    let saves=0
    const brush=new Proxy({},{
      get(object,key){
        return (...args)=>{
          calls.push([key,...args.slice(0,4)])
          if(key==='save')saves++
          if(key==='restore')saves--
          if(key==='createLinearGradient'||key==='createRadialGradient')return {addColorStop:()=>{}}
        }
      }
    })
    artwork(brush,e,slot)
    assert.equal(saves,0)
    assert.ok(calls.length>166&&calls.length<14500,'Canvas budget '+e.name+' · '+calls.length)
    maximum=Math.max(maximum,calls.length)
    for(const row of calls)for(const value of row)if(typeof value==='number')assert.ok(Number.isFinite(value))
    return calls
  }
  for(const {entry:e} of halls){
    const slots=new Set(pictures(e).map(p=>p.slot))
    const structures=new Set()
    for(const slot of slots){
      const a=paint(e,slot)
      assert.deepEqual(a,paint(e,slot),'A painting changed during a visit')
      structures.add(a.map(row=>row[0]).join(','))
      pieces++
    }
    assert.equal(structures.size,slots.size,e.name+' repeats the same composition')
  }
  console.log(pieces,'mounted paintings across the eight landmarks, peak drawing operations',maximum)
}finally{await server.close()}
