import {accessible} from './borough-grid.mjs'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const survey=JSON.parse(readFileSync('src/manhattan/survey.json','utf8'))
 assert.ok(existsSync('src/borough/addresses.ts'),'A walkable entrance must exist for every lot')
 const {lots,at}=await server.ssrLoadModule('/src/borough/addresses.ts')
 const {elevation}=await server.ssrLoadModule('/src/manhattan/line.ts')
 assert.equal(lots.length,survey.blocks.length)
 assert.equal(new Set(lots.map(l=>l.id)).size,survey.blocks.length)
 assert.equal(new Set(lots.map(l=>l.entry.name)).size,lots.length,'Different destinations must be identifiable from their signs')
 assert.equal(lots[42].entry.name,'Bay House')
 assert.equal(lots.filter(l=>l.entry.name.startsWith('Bay ')).length,10)
 for(const {entry:e} of lots)assert.match(e.name.toUpperCase(),/^[A-Z0-9 '&-]{3,23}$/)
 const bad=[],counts={}
 // This ray casting test has no dependency on the frontage fitter.
 const inOutline=({x,z},outline)=>{
   let inside=false
   for(let j=0;j<outline.length;j++){
     const a=outline[j],b=outline[(j+1)%outline.length]
     if((a.z<z)!==(b.z<z)&&x<a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z))inside=!inside
   }
   return inside
 }
 for(const {id,outline,entry:e} of lots){
   if(!e){bad.push([id,'no entry']);continue}
   counts[e.kind]=(counts[e.kind]??0)+1
   const {x,y,z,width,depth,nx,nz}=e
   if(!(Math.abs(Math.hypot(nx,nz)-1)<1e-6&&Number.isFinite(x+y+z)&&width>2.1&&depth>=2.7&&e.height>=2.25))
     bad.push([id,'clearance',x,z,width,depth,e.height])
   for(let i=-4;i<=4;i++)for(let j=0;j<10;j++){
      const u=i*width*.122,t=.033+(depth-.066)*j/9
      const p=at(e,u,t)
      if(!inOutline(p,outline)){bad.push([id,'outside',u,t,x,z,e.edge]);i=5;break}
      if(y<=elevation(p.z)+.17){bad.push([id,'paving above room']);i=5;break}
   }
 }
 assert.deepEqual(bad,[],'Door or room outside its lot '+JSON.stringify(bad.slice(0,22)))
 assert.equal(lots.filter(l=>l.entry.landmark).length,8)
 // Flood the district at quarter-metre resolution with a pedestrian-radius
 // clearance. A door facing a party wall or a sealed courtyard fails here.
 assert.ok(existsSync('src/borough/streets.ts'),'No physical route from the street to the storefronts')
 const {Colliders}=await server.ssrLoadModule('/src/world/colliders.ts')
 const {addBuildings,bounds}=await server.ssrLoadModule('/src/borough/streets.ts')
 const col=new Colliders()
 addBuildings(col)
 const reaches=accessible(col.all,bounds)
 const blocked=[],intrusions=[]
 for(const {id,entry:e} of lots){
    if(!reaches(at(e,0,-.77)))blocked.push(id)
    if(reaches(at(e,0,1.1)))intrusions.push([id,'open shell'])
    for(let i=-2;i<=2;i++)for(let j=0;j<6;j++){
       const p=at(e,i*(e.width*.25-.23),.56+(e.depth-1.05)*j/5)
       if(col.circle(p.x,p.z,.18)){intrusions.push([id,i,j]);i=3;break}
    }
 }
 assert.deepEqual([blocked,intrusions],[[],[]],JSON.stringify({blocked,intrusions}))
 console.log('Walkable lots',lots.length,'including 8 landmark interiors',counts)
}finally{
 await server.close()
}
