import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {lots}=await load('borough/addresses')
  const {Builder}=await load('core/builder')
  const {finishRoom}=await load('borough/interior')
  const shells=[]
  const make=id=>{
    const e=lots[id].entry
    const b=new Builder('indexed'),g=new Builder('indexed')
    finishRoom(e,b,g)
    const surfaces=[b.mesh(),g.mesh()]
    const count=surfaces.reduce((s,m)=>s+m.geometry.index.count/3,0)
    shells.push([e.name,count])
    const ray=(p,v)=>{
      const hit=new T.Raycaster(new T.Vector3(...p),new T.Vector3(...v),0,28).intersectObjects(surfaces,false)[0]
      assert.ok(hit,e.name+' · no surface at '+p.join('/')+' toward '+v.join('/'))
      return hit
    }
    for(let side=-1;side<=1;side++)for(let y=.32;y<2;y+=.39){
      const wall=ray([side*.436,y,-.149],[0,0,-1])
      assert.ok(wall.point.z<.5-e.depth,e.name+' · architecture interrupts the visitor aisle')
    }
    const sky=(x,z)=>ray([x,1.636,z],[0,1,0]).point.y
    const end=(x,y)=>ray([x,y,-1.061],[0,0,-1])
    return {e,count,sky,end,ray,lit:surfaces[1],release:()=>surfaces.forEach(m=>m.geometry.dispose())}
  }
  {
    const {e,count,sky,end,lit,release}=make(421)
    for(const z of [-2.72,-7.77,-12.72]){
      const crown=sky(.463,z),a=sky(-3.531,z),b=sky(3.531,z)
      assert.ok(crown>8.16&&a<crown-1.12&&b<crown-1.12,'The Met has a flat ceiling')
    }
    let glass=0
    for(let u=-2.981;u<3;u+=.179)for(let y=4.042;y<7.831;y+=.197)if(end(u,y).object===lit)glass++
    assert.ok(glass>154,e.name+' · no luminous fanlight behind the desk')
    assert.ok(count>12000&&count<62500,e.name+' · shell triangles '+count)
    release()
  }
  {
    const {e,count,sky,ray,release}=make(248)
    const heights=new Set()
    for(let i=0;i<71;i++)heights.add(sky(-3.676+i*.103,-3.779).toFixed(3))
    assert.ok(heights.size>=5&&count>8975&&count<54000,e.name+' · no depth in the oak coffers')
    const face=ray([0,.66,-5.51],[1,0,0])
    assert.ok(face.point.x>e.width*.5-.292)
    release()
  }
  {
    const {e,count,sky,ray,release}=make(879)
    const heights=new Set()
    for(let i=0;i<61;i++)heights.add(sky(-3.624+i*.117,-6.177).toFixed(3))
    assert.ok(heights.size>=8&&count>14000&&count<64500,e.name+' · no ceiling medallions')
    const art=ray([0,1.941,-1.71],[-1,0,0])
    const edge=ray([0,2.723,-1.71],[-1,0,0])
    assert.ok(art.distance-edge.distance>.032,e.name+' · picture frame has no carved edge')
    release()
  }
  {
    const {e,count,sky,release}=make(165)
    for(const z of [-.442,-3.482,-6.522,-9.562]){
      const crown=sky(0,z),arch=sky(1.13,z)
      assert.ok(crown<e.height-.1&&arch<crown-.312,e.name+' · no cross vault at '+z)
    }
    assert.ok(count>6730&&count<46700)
    release()
  }
  {
    const {e,count,sky,ray,lit,release}=make(728)
    const heights=[]
    for(let j=0;j<81;j++)heights.push(sky(.713,-.384-j*.134))
    assert.ok(Math.max(...heights)-Math.min(...heights)>.181,e.name+' · concrete waffle slab has no relief')
    let lights=0
    for(let j=0;j<38;j++)if(ray([0,3.137,-1.164-.217*j],[1,0,0]).object===lit)lights++
    assert.ok(lights>4,e.name+' · no projecting clerestory')
    assert.ok(count>4100&&count<31600)
    release()
  }
  {
    const {e,count,sky,release}=make(660)
    const heights=new Set()
    for(let j=0;j<67;j++)heights.add(sky(-3.136+j*.094,-4.954).toFixed(3))
    assert.ok(count>7911&&count<45300&&heights.size>6,e.name+' · no stepped ceiling')
    release()
  }
  {
    const {e,count,sky,lit,release}=make(1308)
    const depths=[]
    for(let j=0;j<31;j++)depths.push(sky(-.875+j*.058,-6.607))
    assert.ok(Math.min(...depths)>2.923&&Math.min(...depths)<3.567,e.name+' · missing dropped chandelier')
    assert.ok(depths.filter(y=>y<4.631).length>17,e.name+' · few chandelier branches')
    assert.ok(count<74200&&lit.geometry.index.count/3>3176,e.name+' · light budget '+count)
    release()
  }
  console.log(Object.fromEntries(shells))
}finally{await server.close()}
