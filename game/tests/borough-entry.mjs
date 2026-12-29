import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {DoubleSide,Mesh,Raycaster,Vector3} from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {lots}=await load('borough/addresses')
  const {frame}=await load('borough/front')
  const {blade}=await load('borough/awning')
  const {bent,masonry}=await load('borough/journal')
  const {Builder}=await load('core/builder')
  assert.ok(existsSync('src/borough/entrySigns.ts'),'Large facades have no entrance marker')
  const {doorway,shingle,headPrint}=await load('borough/entrySigns')
  const labels=new Set(),types=new Set(),coords=new Map()
  let count=0,tests=0,halls=0,blades=0
  const atlas=(box,id)=>{
    const {x,y,w,h}=box
    assert.ok(y>1536&&x%512>7*512/11&&x%512+w<512&&y%256>0&&y%256+h<40&&y+h<2048,'Outside empty atlas run')
    const key=[x,y,w,h].join()
    const prior=coords.get(key)
    if(prior)assert.equal(prior.id,id,'Two different legends share printing space')
    else{
      for(const {box:p} of coords.values()){
        assert.ok(p.x+p.w<=x||p.x>=x+w||p.y+p.h<=y||p.y>=y+h,'Overprinting on the atlas')
      }
      coords.set(key,{box,id})
    }
  }
  for(const {entry:e} of lots){
    const mark=doorway(e,0)
    if(e.landmark||e.width>7)assert.ok(mark,'No lettering over the door at '+e.name)
    if(e.width>7.5&&!e.landmark&&e.height>3)assert.ok(blade(e),'Blank approach from the side at '+e.name)
    if(blade(e)){
      const {text,print}=shingle(e.kind)
      assert.ok(text&&text===text.toUpperCase())
      atlas(print,e.kind)
      types.add(e.kind);blades++
    }
    if(!mark)continue
    const {y,z,w,h,text}=mark
    labels.add(text)
    if(e.landmark)halls++
    count++
    assert.ok(y-h*.5>2.091&&y+h*.5<e.height&&w>=1.337)
    assert.ok(!doorway(e,bent)&&!doorway(e,masonry))
    atlas(headPrint(text),text)
    for(const detail of [false,true]){
      const b=new Builder('indexed'),lamps=new Builder('indexed')
      frame(e,b,0,detail,lamps)
      const mesh=new Mesh(b.geometry())
      mesh.material.side=DoubleSide
      const visible=(from,to)=>{
        const direction=to.clone().sub(from)
        const hits=new Raycaster(from,direction.clone().normalize(),0,direction.length()+.16).intersectObject(mesh)
        assert.ok(hits.length>0,'Marker not physically mounted at '+e.id)
        const point=hits[0].point
        assert.ok(Math.abs(point.z-z)<.021,'Occluded label at '+[e.id,detail,to.x,from.x,from.z,point.z,z])
        tests++
      }
      // Shoulder-level pavement approach and both oblique cab approaches.
      // Centre and flanks should all have a clear line to the brass plate.
      for(const lateral of [-1,0,1])for(const end of [-1,0,1]){
        const from=new Vector3(lateral*(detail?3.86:9.5),detail?1.636:1.932,detail?3.5:8.61)
        const to=new Vector3(w*.38*end,y,z)
        visible(from,to)
      }
      mesh.geometry.dispose();mesh.material.dispose()
    }
  }
  assert.equal(labels.size,2)
  assert.equal(types.size,12)
  assert.equal(coords.size,14)
  assert.equal(halls,8)
  assert.ok(count>410&&blades>500)
  console.log({count,halls,blades,types:types.size,tests})
}finally{await server.close()}
