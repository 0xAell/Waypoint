import assert from 'node:assert/strict'
import {posted,stops} from './stop-counts.mjs'
import {createServer} from 'vite'
import {Mesh,Raycaster,Vector3} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const mod=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
 const {Builder}=await mod('core/builder')
 const {services,alignment}=await mod('manhattan/line')
 const {choices,patterned}=await mod('manhattan/patterns')
 const {shelter:s,platforms}=await mod('borough/shelter')
 const {placards,stampPlate}=await mod('borough/stopPrint')
 const {stopFurniture}=await mod('borough/stops')
 const ray=new Raycaster()
 let seated=0,panels=0,peak=0,posts=0
 for(const base of services)for(const mode of choices){
   const line=patterned(base,mode)
   assert.equal(line.calls.length,posted[line.code][mode])
   const route=alignment(line)
   const kit=platforms(route)
   const cards=placards(line)
   assert.equal(cards.length,line.calls.length)
   for(const [i,row] of cards.entries()){
     const name=line.code+' · '+line.calls[i].name
     assert.equal(row.stop.name,line.calls[i].name)
     assert.equal(row.stop.uptown,row.x>.5)
     assert.ok(row.y>.177&&row.y<.921)
     if(i>0&&row.stop.uptown===cards[i-1].stop.uptown)assert.ok(row.y>cards[i-1].y+.046)
     const g=new Builder('indexed')
     stopFurniture(g,row)
     const shape=g.geometry()
     peak=Math.max(peak,shape.index.count/3)
     const mesh=new Mesh(shape)
     // The actual slat tops determine the operator's seated eye height.
     for(const u of [-2.08,-1.61,-.71,0,.89,1.77,2.08]){
       for(const x of [-.151,-.032,.181]){
         ray.far=.75
         ray.set(new Vector3(s.seat+x,1.15,s.centre+u),new Vector3(0,-1,0))
         const hit=ray.intersectObject(mesh)[0]
         assert.ok(hit&&Math.abs(hit.point.y-.553)<.012,name+' · seat gap at '+[u,x,hit?.point.y])
         seated++
       }
     }
     // The locator on each face belongs to this stop. Neither the back
     // of the bench nor a rail may hide the printed line from the queue.
     for(const side of [-1,1])for(const r of cards){
       const [x,y,z]=stampPlate(r,side)
       ray.set(new Vector3(x+side*1.523,y,z),new Vector3(-side,0,0))
       ray.far=1.559
       const p=ray.intersectObject(mesh)[0]?.point
       assert.ok(p&&Math.abs(p.x-x)<.038,name+' · missing time frame')
       assert.ok(r===row?p.x*side>x*side:p.x*side<x*side,name+' · wrong locator at '+r.stop.name)
       panels++
     }
     mesh.material.dispose()
     shape.dispose()
     posts++
   }
   assert.equal(kit.all.length,line.calls.length*5)
 }
 assert.equal(posts,stops)
 assert.ok(peak<2250,'Stop frame too heavy '+peak)
 console.log(posts,'waiting bays,',seated,'seat heights,',panels,'route and destination checks, peak',peak,'triangles')
}finally{await server.close()}
