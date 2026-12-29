import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Group,Mesh,PerspectiveCamera,Vector3} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {lots,at}=await server.ssrLoadModule('/src/borough/addresses.ts')
  const {Sight}=await server.ssrLoadModule('/src/borough/sight.ts')
  const cam=new PerspectiveCamera(73,1,.055,1200)
  const geometry=new Group().add(new Mesh())
  const sight=new Sight()
  const outer=new Mesh(),glass=new Vector3()
  let hidden=0,samples=0
  for(const {entry:e} of lots){
    const p=at(e,(e.width-.84)*(e.id%11/10-.5),.38+(e.depth-1.01)*(e.id%19)/18)
    cam.position.set(p.x,e.y+1.636,p.z)
    cam.aspect=[.43,1.71,2.97][e.id%3]
    cam.fov=cam.aspect<.89?86:73
    cam.updateProjectionMatrix()
    for(const pitch of [-1.24,-.067,.475,1.23]){
      for(let i=0;i<19;i++){
        cam.rotation.set(pitch,e.yaw+i*.331,.006,'YXZ')
        cam.updateMatrixWorld(true)
        sight.frame(cam,geometry,e)
        assert.ok(cam.layers.test(geometry.children[0].layers),'Room vanished')
        const exterior=cam.layers.test(outer.layers)
        samples++
        if(exterior)continue
        hidden++
        for(const u of [-.5,-.21,0,.13,.376,.5])for(const y of [.01,.5,1.61,2.42,e.height]){
          const q=at(e,e.width*u,0)
          glass.set(q.x,e.y+y,q.z).project(cam)
          assert.ok(Math.max(Math.abs(glass.x),Math.abs(glass.y),Math.abs(glass.z))>=1,
            'A visible section of the street disappeared at '+e.id)
        }
      }
    }
    sight.clear()
    assert.equal(cam.layers.mask,1)
    assert.equal(geometry.children[0].layers.mask,1)
  }
  assert.ok(hidden>samples*.28,'Too conservative to improve indoor rendering')
  console.log(hidden,'fully indoor views of',samples,'without culling a single visible window')
}finally{await server.close()}
