import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Raycaster,Vector3} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {lots,at}=await load('borough/addresses')
  const {Builder}=await load('core/builder')
  const {frame}=await load('borough/front')
  const {panes}=await load('borough/rooms')
  const {streetLevel}=await load('borough/streets')
  const down=new Vector3(0,-1,0)
  let graded=0,steps=0,hits=0,highest=0
  for(const {entry:e} of lots){
    const r=panes(e)[0].w*.5+.095
    const apron=x=>{
      const p=at(e,x,-.806)
      return e.y-streetLevel(p.x,p.z)
    }
    const grade=apron(0)<.146
    if(grade)graded++
    else steps++
    for(const detail of [false,true]){
      const b=new Builder('indexed')
      frame(e,b,0,detail,new Builder('indexed'))
      const mesh=b.mesh()
      const point=(x,z)=>{
        const hit=new Raycaster(new Vector3(x,.176,z),down,0,1.073).intersectObject(mesh,false)[0]
        assert.ok(hit,e.id+' · no connection at '+x+'/'+z)
        hits++
        return hit.point.y
      }
      for(const x of [-r+.04,0,r-.04]){
        const lip=point(x,.806)+apron(x)
        highest=Math.max(highest,lip)
        assert.ok(lip>=.002&&lip<=(grade?.027:.199),e.id+' · lip '+lip.toFixed(4)+' m')
        assert.ok(Math.abs(point(x,.139))<.044,e.id+' · high or detached sill')
      }
      if(!grade){
        const levels=[.268,.47,.692].map(z=>point(.264,z))
        assert.ok(levels[0]>.001+levels[2]&&levels[1]<=levels[0]+.012&&levels[1]>=levels[2]-.012,e.id+' · no separate tread')
      }
      mesh.geometry.dispose()
    }
  }
  console.log(graded,'graded threshold plates,',steps,'stoops,',hits,'physical rays, highest riser',highest.toFixed(3),'m')
}finally{await server.close()}
