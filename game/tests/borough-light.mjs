import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {lots}=await server.ssrLoadModule('/src/borough/addresses.ts')
  const {Room}=await server.ssrLoadModule('/src/borough/rooms.ts')
  const {roomFinish}=await server.ssrLoadModule('/src/borough/light.ts')
  const {floors,surfaces}=await server.ssrLoadModule('/src/borough/finishes.ts')
  const all=process.argv.includes('--all')?lots:lots.filter(l=>l.id%17===0||l.entry.landmark||l.entry.width<2.7)
  const floor=new Set(),surface=new Set(),variants=new Set()
  let bytes=0,freed=0
  const start=performance.now()
  for(const {entry:e} of all){
    const r=new Room(e)
    const make=bits=>{
      const m=roomFinish(e,r.fixtures,bits,e.id%2,r.host,e.id%3===0)
      const contact=m.uniforms.contact?.value
      assert.ok(contact?.isDataTexture,'Per-room contact and shadow map is absent')
      const {width,height,data}=contact.image
      bytes=Math.max(bytes,data.byteLength)
      assert.ok(width>=32&&height>=32&&data.length===width*height*4)
      const at=(u,d)=>{
        const x=Math.floor((u/e.width+.5)*width),z=Math.floor(d/e.depth*height)
        const ix=(z*width+x)*4
        return data.subarray(ix,ix+4)
      }
      const palette=m.uniforms.finish.value
      floor.add(palette.x);surface.add(palette.y)
      assert.ok(palette.z>=0&&palette.z<=1)
      assert.ok(palette.w>=0&&palette.w<=3)
      variants.add(JSON.stringify(m.defines))
      const sun=m.uniforms.sun.value
      assert.ok(Math.abs((sun.x*e.nz+sun.z*e.nx)*83+88)<.001)
      assert.ok(Math.abs((sun.z*e.nz-sun.x*e.nx)*83+60)<.001)
      assert.ok(at(0,.32)[0]>214,e.id+' · dark obstruction in the aisle')
      assert.ok(at(r.host.u,r.host.d)[0]<201,e.id+' · host has no contact shadow')
      const desk=at(r.desk.u,r.desk.d)
      contact.addEventListener('dispose',()=>freed++)
      m.dispose()
      return desk
    }
    const original=make(0),broken=make(r.desk.bit)
    assert.ok(original[0]<136&&original[2]<247,e.id+' · counter floats')
    assert.ok(broken[0]-original[0]>102&&broken[2]>original[2],e.id+' · counter shadow remains after break')
    assert.ok(original[3]>broken[3]+41,e.id+' · missing occluder height')
  }
  assert.ok(bytes<=192*192*4)
  assert.equal(freed,2*all.length)
  assert.equal(floor.size,floors.length)
  assert.equal(surface.size,surfaces.length)
  assert.equal(variants.size,1,'Opening more rooms compiles new shader permutations')
  console.log(all.length,'rooms × 2 damage states, peak map',bytes,'bytes,',freed,'maps released in',
    Math.round(performance.now()-start),'ms')
}finally{await server.close()}
