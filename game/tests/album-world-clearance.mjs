import assert from 'node:assert/strict'
import {createServer} from 'vite'
import * as T from 'three'

// Check the physical scenery against every surveyed lane, including the
// three cross-street turns and the paths used only by crossing traffic.
// Check the transformed triangles on suspect lots. An enclosing box is
// too conservative for a leaning tree, a gable or an elevated track.
const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
try{
  const {places}=await app.ssrLoadModule('/src/album/worlds/index.ts')
  const {World}=await app.ssrLoadModule('/src/album/worlds/world.ts')
  const {sky}=await app.ssrLoadModule('/src/album/worlds/sky.ts')
  const {air}=await app.ssrLoadModule('/src/album/worlds/air.ts')
  const {relief}=await app.ssrLoadModule('/src/album/worlds/relief.ts')
  const {elevation,latitude,width,FIFTH,MADISON,half}=await app.ssrLoadModule('/src/manhattan/line.ts')
  const choose=process.argv.slice(2).map(Number)
  const all=[]
  const clearance=4.65
  const matrix=new T.Matrix4(),pose=new T.Object3D(),aabb=new T.Box3()
  const triangle=new T.Triangle()
  function lane(left,right,top,bottom,id){
    const box=new T.Box3(new T.Vector3(left+.02,-.1,top+.02),new T.Vector3(right-.02,clearance,bottom-.02))
    all.push({id,box})
  }
  const top=latitude(97),bottom=latitude(57)
  for(const x of [FIFTH,MADISON])lane(x-half(x),x+half(x),top,bottom,x===FIFTH?'Fifth':'Madison')
  for(let n=58;n<=96;n++)lane(FIFTH-half(FIFTH),252,latitude(n)-width(n),latitude(n)+width(n),'E'+n)
  const samples=[.04,.24,.51,.73,.94]
  const failures=new Map()
  let reviewed=0,lots=0,checks=0
  const hand=World.prototype.piece
  const body={number:0}
  const read=(p,geo,i)=>{
    p.fromBufferAttribute(geo.attributes.position,geo.index?geo.index.getX(i):i).applyMatrix4(matrix)
    p.y-=elevation(p.z)
  }
  function test(g,lane){
    const count=g.index?.count??g.attributes.position.count
    for(let i=0;i<count;i+=3){
      read(triangle.a,g,i)
      read(triangle.b,g,i+1)
      read(triangle.c,g,i+2)
      if(lane.box.intersectsTriangle(triangle))return true
    }
    return false
  }
  for(const place of places){
    if(choose.length&&!choose.includes(place.number))continue
    reviewed++
    body.number=place.number
    const w=new World(place,0)
    const batches=[]
    w.piece=function(name,pins,draw,opt={}){
      const n=w.site.root.children.length
      hand.call(w,name,pins,draw,opt)
      const shapes=w.site.root.children.slice(n).filter(o=>o.isInstancedMesh&&o.name.startsWith(name))
      for(const mesh of shapes){
        mesh.geometry.computeBoundingBox()
        batches.push({name,pins,opt,geo:mesh.geometry})
      }
    }
    sky(w)
    air(w)
    for(const _ of relief(w))void _
    const work=place.build(w)
    if(work)for(const _ of work)void _
    for(const progress of samples){
      const duration=place.duration??210
      w.read({progress,time:duration*progress,duration,energy:.71,preview:false,paused:false},false)
      for(const {name,pins,opt,geo} of batches){
        if(!opt.motion&&progress!==samples[0])continue
        for(let i=0;i<pins.length;i++){
          const p=pins[i]
          const e=p.matrix.elements
          if(opt.motion){
            pose.position.set(0,0,0)
            pose.rotation.set(0,0,0)
            pose.scale.setScalar(1)
            const phase=Math.abs(e[14]*.063277+e[12]*.11753)%(Math.PI*2)
            opt.motion(w,pose,phase,i,p)
            if(Math.min(...pose.scale.toArray())<=0)continue
            pose.updateMatrix()
            matrix.multiplyMatrices(p.matrix,pose.matrix)
          }else matrix.copy(p.matrix)
          aabb.copy(geo.boundingBox).applyMatrix4(matrix)
          assert(Number.isFinite(aabb.min.x+aabb.max.x+aabb.min.z+aabb.max.z),name)
          lots++
          const first=elevation(aabb.min.z),last=elevation(aabb.max.z)
          aabb.min.y-=Math.max(first,last)+.3
          aabb.max.y-=Math.min(first,last)-.3
          if(aabb.max.x<FIFTH-half(FIFTH)||aabb.min.x>252||aabb.min.y>clearance||aabb.max.y<-.1)continue
          for(const lane of all){
            if(!aabb.intersectsBox(lane.box))continue
            checks++
            if(!test(geo,lane))continue
            const key=place.number+' '+name
            const result=failures.get(key)??{count:0,spots:[]}
            result.count++
            if(result.spots.length<3)result.spots.push([lane.id,progress,Math.round(e[12]),Math.round(e[14])])
            failures.set(key,result)
          }
        }
      }
    }
    w.site.dispose()
  }
  console.log(JSON.stringify({reviewed,lots,checks,failures:Object.fromEntries(failures)}))
  assert.equal(failures.size,0)
}finally{await app.close()}
