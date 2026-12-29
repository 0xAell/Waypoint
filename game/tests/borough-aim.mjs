import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Scene} from 'three'
import {approach} from './borough-grid.mjs'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
 const {lots,at,local}=await load('borough/addresses')
 const {Stroll}=await load('borough/stroll')
 const {Journal,bent,canopy,front}=await load('borough/journal')
 const {addBuildings,streetLevel}=await load('borough/streets')
 const {alignment,services,elevation}=await load('manhattan/line')
 const {BusPhysics}=await load('bus/physics')
 const {Colliders}=await load('world/colliders')
 const {elevationOf}=await load('borough/awning')
 const {fixtureContact}=await load('borough/aim')
 const {fixtures}=await load('borough/rooms')
 const route=alignment(services[2]),col=new Colliders(),saved=new Map()
 addBuildings(col)
 globalThis.localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}
 const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
 const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:()=>{}}
 const w=new Stroll(d),bursts=[]
 w.display.burst=hit=>bursts.push(hit)
 const inspect=(p,tolerance=.05)=>{
   const hit=bursts.at(-1)
   const error=Math.hypot(hit.x-p.x,hit.y-p.y,hit.z-p.z)
   assert.ok(error<tolerance,'Debris was '+error.toFixed(3)+' m off the aimed point')
 }
 const face=p=>{
   const distance=Math.hypot(w.x-p.x,w.z-p.z)
   w.step(1/60,{turn:w.yaw-Math.atan2(w.x-p.x,w.z-p.z),look:Math.atan2(p.y-w.y-1.636,distance)-w.pitch})
 }
 let hits=0
 for(const {entry:e} of lots){
   for(const p of fixtures(e)){
     const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
     const eye=at(e,p.u-p.hx*.83,p.d-p.hz-1.134)
     const aim=at(e,p.u+p.hx*.629,p.d-p.hz)
     const dx=eye.x-aim.x,dz=eye.z-aim.z,range=Math.hypot(dx,dz)
     const y=e.y+p.h*.49
     const v={eye,level:e.y,s:dx/range,c:dz/range,slope:(y-e.y-1.636)/range}
     const hit=fixtureContact(p,e.y,v)
     assert.ok(Math.hypot(hit.x-aim.x,hit.y-y,hit.z-aim.z)<.001)
     const edge=fixtureContact(p,e.y,{...v,s:-c,c:s})
     assert.ok(Math.abs((edge.x-p.x)*c-(edge.z-p.z)*s)<p.hx+.001)
     assert.ok(Math.abs((edge.x-p.x)*s+(edge.z-p.z)*c)<p.hz+.001)
     hits++
   }
 }
 assert.equal(hits,9464)
 const e=lots[1280].entry
 // From the sidewalk, hit two different heights on the same long wall.
 for(const [u,y] of [[-9,.61],[-11,2.32]]){
   const p=at(e,u,0)
   p.y=streetLevel(p.x,p.z)+y
   approach(w,bus,{...e,x:p.x,z:p.z},1.32)
   face(p)
   assert.ok(w.strike())
   inspect(p)
   assert.equal(new Journal().scars(e.id).at(-1).height,Math.round(y*100))
   w.stop()
 }
 const key=[...saved.keys()][0]
 const first=new Journal().scars(e.id)[0]
 saved.set(key,JSON.stringify([[e.id,0,false,[[e.edge,first.cm,1],[e.edge,first.cm+111,2,391]]]]))
 const old=new Journal().scars(e.id)
 assert.equal(old.length,1,'Malformed mark above the wall accepted')
 assert.equal(old[0].height,121,'An existing save lost its original chip height')
 const shop=lots[926].entry
 const point=(u,y,out=0)=>({...at(shop,u,-out),y:shop.y+y})
 const {y,caption,overhang}=elevationOf(shop)
 approach(w,bus,shop,1.91)
 const trim=point(-.79,1.39)
 face(trim)
 assert.equal(w.target,'window frame')
 assert.ok(w.strike())
 inspect(trim)
 assert.equal(w.log.damage(shop.id),bent)
 assert.match(w.prompt,/Repair/)
 assert.equal(w.interact(),'use')
 assert.equal(w.log.damage(shop.id),0)
 const cover=point(.18,caption,overhang-.04)
 face(cover)
 assert.equal(w.target,'fascia')
 assert.ok(w.strike())
 inspect(cover,.15)
 assert.equal(w.log.damage(shop.id),canopy)
 assert.match(w.prompt,/Repair/)
 assert.equal(w.interact(),'use')
 assert.equal(w.log.damage(shop.id),0)
 for(const p of [point(-1.37,.77),point(1.36,y-.32),point(.31,1.13)]){
   face(p)
   assert.match(w.target,/window|glass/)
   assert.ok(w.strike())
   inspect(p)
   assert.equal(bursts.at(-1).substance,'glass')
 }
 assert.equal(w.log.damage(shop.id),front)
 const before=bursts.length
 w.neighbours=()=>[at(shop,.15,-.54)]
 assert.equal(w.strike(),false)
 assert.equal(bursts.length,before)
 assert.ok(local(shop,w).d<0)
 w.dispose()
 console.log(hits,'angled fixture hits, wall heights persisted, intact panes survived frame and awning hits')
}finally{delete globalThis.localStorage;await server.close()}
