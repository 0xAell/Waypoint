import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {quietPage} from './quiet.mjs'

const server=await createServer({server:{host:'127.0.0.1',port:0,open:false,watch:null,hmr:false},logLevel:'error'})
const errors=[]
let browser
try{
  await server.listen()
  browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
  const page=await browser.newPage({viewport:{width:960,height:645}})
  await page.addInitScript(quietPage)
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0]+'?manual',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.waypoint)
  const counts=await page.evaluate(async()=>{
    const {city}=window.waypoint
    const {Colliders}=await import('/src/world/colliders.ts')
    const {half}=await import('/src/manhattan/line.ts')
    city.start(2,3,6)
    const d=city.duty,{neighbors,district}=city.street,walk=d.foot.walk
    const block=new Colliders()
    for(const b of [...walk.platforms,...walk.fixtures,...walk.shoppers])block.add(b)
    neighbors.pavement=walk.promenade
    const route=d.route
    let next=Infinity,gap=Infinity,edge=Infinity,close=0,shown=0,frames=0
    for(const s of route.stops){
      const p=route.at(s),curb=half(Math.round(p.x*10)/10)
      for(let k=0;k<17;k++){
        const t=d.roadTime+k*2.216
        neighbors.render(d.bus,t,false,k%4===1,k%4===2,false,p)
        const active=neighbors.visibleAt(t,[])
        const batch=[]
        for(const {root,local} of neighbors.pool){
          if(!root.visible)continue
          if(!active.includes(local.place))throw Error('A visible walker has no body')
          const {x,z,y}=local.root.position
          if(!Number.isFinite(x+y+z))throw Error('Malformed pedestrian transform')
          if(district.col.circle(x,z,.354)||block.circle(x,z,.354))throw Error('Pedestrian inside a street fixture at '+[x,z])
          for(const q of batch)gap=Math.min(gap,Math.hypot(x-q.x,z-q.z))
          batch.push({x,z})
          shown++
          const away=(p.x-x)*Math.sign(p.tz)-curb
          if(away<0||Math.abs(z-p.z)>=10)continue
          close++
          edge=Math.min(edge,away)
          for(let i=0;i<8;i++){
            const q=route.offset(s+3.56-i*.98,p.hw+1.15)
            next=Math.min(next,Math.hypot(x-q.x,z-q.z))
          }
        }
        frames++
      }
    }
    return {frames,shown,close,edge,next,gap}
  })
  assert.deepEqual(errors,[])
  assert.equal(counts.frames,391)
  assert.ok(counts.shown>6500&&counts.close>150)
  assert.ok(counts.next>1.87&&counts.edge>3.1&&counts.gap>.63)
  console.log(counts)
}finally{await browser?.close();await server.close()}
