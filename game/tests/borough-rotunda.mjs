import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {lots,halls}=await load('borough/addresses')
  const {Builder}=await load('core/builder')
  const {finishRoom}=await load('borough/interior')
  const {lamps}=await load('borough/ceiling')
  const {entry:e}=lots[283]
  const h=halls[e.id],w=h.well
  assert.ok(e.depth>15.5&&w&&w.roof>13,'The Guggenheim has a flat, shop-height ceiling')
  assert.ok(Math.abs(w.x)+w.r<e.width*.5&&w.d-w.r>5&&w.d+w.r<e.depth-.6)
  // All four corners of the additional cut are inside the existing
  // tapered drum, including its narrow lower edge.
  for(const side of [-1,1])for(const edge of [-1,1]){
    const x=h.offset+w.x+side*(w.r+.14)-13.4,z=h.front-w.d+edge*(w.r+.14)+15.33
    assert.ok(Math.hypot(x,z)<10.515,'Interior cuts through the outside of the spiral')
  }
  const b=new Builder('indexed'),g=new Builder('indexed')
  finishRoom(e,b,g)
  const sample=[b.mesh(),g.mesh()]
  let faces=0
  for(const m of sample){
    const p=m.geometry.attributes.position
    for(let k=0;k<p.count;k++)if(p.getY(k)>e.height+.14){
      assert.ok(p.getY(k)<=w.roof+.12&&Math.hypot(p.getX(k)-w.x,p.getZ(k)+w.d)<w.r+.134,
        'Balcony outside the well')
    }
    faces+=m.geometry.index.count/3
  }
  assert.ok(faces<86000)
  for(const p of lamps(e))assert.ok(Math.hypot(p.x-w.x,p.z+w.d)>w.r+.13,'Lamp hangs from empty air')
  let sky=0
  for(let x=-1.501;x<1.54;x+=.375)for(let z=-1.501;z<1.54;z+=.375){
    if(Math.hypot(x,z)>1.591)continue
    const ray=new T.Raycaster(new T.Vector3(w.x+x,1.636,-w.d+z),new T.Vector3(0,1,0),0,24)
    const first=ray.intersectObjects(sample,false)[0]
    assert.ok(first&&first.point.y>w.roof-.891&&first.point.y<w.roof+.12,
      'Blocked or missing skylight at '+[x,z,first?.point.y])
    sky++
  }
  let rails=0
  const offsets=[]
  for(let j=0;j<13;j++){
    const a=j*Math.PI*2/13
    const start=new T.Vector3(w.x+Math.sin(a)*2.48,e.height-.21,-w.d+Math.cos(a)*2.48)
    const hits=new T.Raycaster(start,new T.Vector3(0,1,0),0,22).intersectObjects(sample,false)
    const levels=[]
    for(const hit of hits)if(hit.point.y<w.roof-1&&(!levels.length||hit.point.y-levels.at(-1)>.967))
      levels.push(hit.point.y)
    assert.ok(levels.length>=3,'Missing real overhead galleries at bearing '+j)
    offsets.push(levels[0]);rails+=levels.length
  }
  assert.ok(Math.max(...offsets)-Math.min(...offsets)>1.541,'Stacked flat rings, no rising ramp')
  console.log(sky,'open skylight rays,',rails,'ascending deck crossings,',faces,'shell triangles')
  for(const v of sample)v.geometry.dispose()
}finally{await server.close()}
