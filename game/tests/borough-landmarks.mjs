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
 const page=await browser.newPage({viewport:{width:1024,height:640}})
 await page.addInitScript(quietPage)
 page.on('pageerror',e=>errors.push(e.stack))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(server.resolvedUrls.local[0]+'?manual',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.waypoint)
 const {count,masses,obstructions,approaches,wall,gate,groups,strip,berths,blocked,displays,shoppers,arrows}=await page.evaluate(async()=>{
    const {city,THREE:T}=waypoint
    const {lots,at,halls}=await import('/src/borough/addresses.ts')
    const {switches}=await import('/src/borough/front.ts')
    const {accessible}=await import('/tests/borough-grid.mjs')
    const {platforms}=await import('/src/borough/shelter.ts')
    const {bounds}=await import('/src/borough/streets.ts')
    const {services,alignment,dock,elevation}=await import('/src/manhattan/line.ts')
    const {BusPhysics}=await import('/src/bus/physics.ts')
    const {Stroll}=await import('/src/borough/stroll.ts')
    const {Sidewalk}=await import('/src/borough/sidewalk.ts')
    const {Customers}=await import('/src/borough/customers.ts')
    city.start(2,0,84)
    const D=city.street.district,swap=switches(D.scene)
    const surrounding=[],panels=[]
    D.scene.traverse(q=>{
      if(q.name.startsWith('Avenue ')||q.name.startsWith('Landmark '))surrounding.push(q)
      if(q.name==='Madison windows')panels.push(q)
    })
    const obstructions=[],approaches=[]
    D.scene.updateMatrixWorld(true)
    const cast=new T.Raycaster()
    const signs=D.scene.getObjectByName('Museum approaches')
    if(!signs||!panels.some(panel=>panel.material===signs.material))throw Error('No permanent signage on the street atlas')
    let arrows=0
    const xyz=signs.geometry.attributes.position
    for(let i=0;i<xyz.count;i+=4){
      const p=new T.Vector3().fromBufferAttribute(xyz,i),q=new T.Vector3().fromBufferAttribute(xyz,i+3)
      const mid=p.lerp(q,.5),s=Math.sign(q.z-mid.z)*-1
      cast.set(new T.Vector3(mid.x+1.822*s,mid.y,mid.z),new T.Vector3(-s,0,0))
      cast.far=1.846
      const hit=cast.intersectObjects([...surrounding,signs],true)[0]
      if(hit?.object!==signs)throw Error('Direction sign obscured near '+mid.toArray())
      arrows++
    }
    const shop=lots[926].entry
    const strip=[-.425,-.261,-.054,.056,.268,.421].map(part=>{
      const a=at(shop,shop.width*part,-.5)
      cast.set(new T.Vector3(a.x,shop.y+1.51,a.z),new T.Vector3(-shop.nx,0,-shop.nz))
      cast.far=.63
      return cast.intersectObjects(panels,false)[0]?.uv.toArray()
    })
    const stops=platforms(city.duty.route),street=new Sidewalk(D.col,stops)
    const customers=new Customers(D.col,stops,street)
    const reaches=accessible([...D.col.all,...stops.all,...street.all,...customers.all],bounds)
    for(const {id,entry:e} of lots){
      const point=at(e,0,-.77)
      if(!reaches(point))approaches.push(id)
      swap.get(e.id)?.(true)
      for(const u of e.landmark?[-.32,0,.32]:[0])for(const y of e.landmark?[.16,1.6,2.06]:[1.6]){
        const a=at(e,u,-.76)
        cast.set(new T.Vector3(a.x,e.y+y,a.z),new T.Vector3(-e.nx,0,-e.nz))
        cast.far=e.depth+.61
        const hit=cast.intersectObjects(surrounding,true)[0]
        if(hit)obstructions.push({id,u,y,name:hit.object.parent.name,d:+hit.distance.toFixed(3)})
      }
      const sky=halls[id]?.well
      if(sky)for(let k=0;k<12;k++){
        const a=k*Math.PI/6,q=at(e,sky.x+1.77*Math.sin(a),sky.d+1.77*Math.cos(a))
        cast.set(new T.Vector3(q.x,e.y+1.61,q.z),new T.Vector3(0,1,0))
        cast.far=sky.roof-1.38
        const hit=cast.intersectObjects(surrounding,true)[0]
        if(hit)obstructions.push({id,skylight:k,name:hit.object.parent.name,d:+hit.distance.toFixed(3)})
      }
      swap.get(e.id)?.(false)
    }
    let berths=0
    const blocked=[]
    for(const line of services){
      const route=alignment(line)
      const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},D.col)
      const w=new Stroll({bus,route,coach:{people:[]},district:{col:D.col,scene:new T.Scene()},model:{doors:1},notice:()=>{}})
      for(const s of route.stops){
        bus.place(s,dock(route,s))
        if(!w.start()||!w.canBoard)blocked.push([line.code,s])
        w.stop()
        berths++
      }
      w.dispose()
    }
    return {arrows,shoppers:customers.all.length,displays:street.all.length,berths,blocked,groups:surrounding.length,strip,count:swap.size,masses:lots.length,obstructions,approaches,
      wall:!!D.col.circle(-12.91,-1661,.27),gate:!!D.col.circle(-12.91,-1372.4,.27)}
 })
 assert.ok(groups>32,'No street or landmark groups to ray test')
 assert.ok(strip.every((uv,i)=>uv&&Math.abs(uv[1]-strip[0][1])<.002&&(!i||uv[0]>strip[i-1][0])),
   'Repeated or mismatched window painting across one frontage '+JSON.stringify(strip))
 assert.equal(count,masses,'An entrance has no replaceable storefront')
 assert.equal(arrows,7,'A museum has lost an entrance sign')
 assert.deepEqual(obstructions,[],'Static mesh blocks the room '+JSON.stringify(obstructions.slice(0,8)))
 assert.deepEqual(approaches,[],'Street furniture obstructs a doorway '+JSON.stringify(approaches))
 assert.ok(displays>680&&shoppers>208)
 assert.ok(berths>40)
 assert.deepEqual(blocked,[],'Parked front steps blocked at '+JSON.stringify(blocked))
 assert.ok(wall&&!gate,'Park wall and openings must agree with the walker')
 assert.deepEqual(errors,[])
 console.log(berths,'service landings clear of',displays,'displays,',shoppers,'shoppers, street furniture and shelters. All',count,'frontages registered. Doorway ray clearance through every room, including 8 landmark halls.')
}finally{
 if(errors.length)console.error(errors.slice(0,3))
 await browser?.close()
 await server.close()
}
