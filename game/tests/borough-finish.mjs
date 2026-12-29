import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {lots,halls}=await server.ssrLoadModule('/src/borough/addresses.ts')
  const {Builder}=await server.ssrLoadModule('/src/core/builder.ts')
  const {finishRoom}=await server.ssrLoadModule('/src/borough/interior.ts')
  const {lamps}=await server.ssrLoadModule('/src/borough/light.ts')
  const plans=[...new Set(lots.map(l=>l.entry.kind))].map(kind=>({...lots[926].entry,kind}))
  const shells=new Set(),spots=new Set(),staff=[]
  const draw=e=>{
    const b=new Builder('indexed'),glow=new Builder('indexed')
    finishRoom(e,b,glow)
    const geo=b.geometry(),light=glow.geometry()
    for(const g of [geo,light]){
      g.computeBoundingBox()
      const {min,max}=g.boundingBox
      assert.ok(min.x>=-e.width*.5-.1&&max.x<=e.width*.5+.1,e.id+' · wall across property line')
      assert.ok(min.z>=-e.depth-.1&&max.z<.073,e.id+' · wall blocks entrance')
      assert.ok(min.y>=-.123&&max.y<=(halls[e.id]?.well?.roof??e.height)+.14,e.id+' · floor or ceiling outside the aperture')
      assert.ok(g.index.count<260000,e.id+' · room shell exceeds triangle budget')
    }
    const points=lamps(e)
    assert.ok(points.length>=2&&points.length<=8)
    for(const p of points)assert.ok(Math.abs(p.x)<e.width*.5&&p.y>2.02&&p.y<e.height&&p.z>-e.depth&&p.z<0)
    return [geo.index.count/3,light.index.count/3]
  }
  for(const e of plans){
    const [geometry,lights]=draw(e)
    shells.add(geometry);spots.add(lights)
    staff.push([e.kind,geometry])
  }
  assert.equal(shells.size,12,'The rooms share one identical shell')
  assert.ok(spots.size>=6,'All ceilings use the same light fixture')
  const all=process.argv.includes('--all')?lots:lots.filter(l=>l.entry.landmark||l.entry.width<2.7||l.entry.height<3.1)
  let peak=0
  for(const {entry:e} of all){
    const [geometry]=draw(e)
    peak=Math.max(peak,geometry)
  }
  console.log(all.length,'architectural checks, peak triangles',peak,Object.fromEntries(staff))
}finally{await server.close()}
