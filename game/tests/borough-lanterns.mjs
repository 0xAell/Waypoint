import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
 const {lots}=await load('borough/addresses')
 const {matte,Builder}=await load('core/builder')
 const {portico,sconce}=await load('borough/portico')
 const {canopy,masonry}=await load('borough/journal')
 assert.equal(typeof sconce,'function','Wall lamps have no light source at the fixture')
 const {streetLight}=await load('borough/lanterns')
 const dusk={value:.349},cache=new Set()
 let lamps=0,skipped=0
 for(const {entry:e} of lots){
   const initial=sconce(e,0)
   const b=new Builder('indexed'),lit=new Builder('indexed')
   portico(e,b,0,true,lit)
   assert.ok(!sconce(e,canopy)&&!sconce(e,masonry),'A shattered fitting still emits light')
   if(!initial){skipped++;assert.ok(lit.empty);continue}
   const geo=lit.geometry()
   geo.computeBoundingBox()
   const {min,max}=geo.boundingBox
   assert.ok(Math.abs(max.x+min.x)<.006&&initial.x>0&&max.x-initial.x<.152)
   assert.ok(initial.y>min.y&&initial.y<max.y)
   assert.ok(initial.z>min.z-.056&&initial.z<max.z+.056)
   lamps+=2
   geo.dispose()
   if(lamps<10||e.landmark||e.id%117===0){
     for(const bits of [0,masonry,canopy]){
       const m=streetLight(matte,e,dusk,bits)
       const state={...T.ShaderLib.lambert,uniforms:{}}
       m.onBeforeCompile(state)
       cache.add(m.customProgramCacheKey())
       assert.notEqual(m,matte)
       assert.equal(state.uniforms.shopDusk,dusk)
       assert.equal(state.uniforms.entrance.value.w,bits?0:initial.x)
       assert.equal(state.uniforms.entrance.value.x,e.x)
       assert.ok(state.uniforms.paintTile?.value?.isTexture)
       m.dispose()
     }
   }
 }
 assert.ok(lamps>1000&&skipped>300)
 assert.equal(cache.size,1,'Compiles a new material at each doorway')
 console.log(lamps,'positioned wall lamps,',skipped,'other entrances, one facade shader')
}finally{await server.close()}
