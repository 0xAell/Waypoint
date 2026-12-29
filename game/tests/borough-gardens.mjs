import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {Matrix4,Scene} from 'three'
import {createServer} from 'vite'
import {accessible} from './borough-grid.mjs'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {lots,at}=await load('borough/addresses')
  const {addBuildings,bounds,streetLevel}=await load('borough/streets')
  const {Colliders,contact}=await load('world/colliders')
  const {elevation,latitude,width}=await load('manhattan/line')
  const {seat}=await load('borough/rest')
  const root=new Scene(),col=new Colliders()
  addBuildings(col)
  const before=col.all.length,trees=[],shrubs=[]
  assert.ok(existsSync('src/borough/gardens.ts'),'Blank eastern plazas')
  const {gardens}=await load('borough/gardens')
  const {Winter}=await load('borough/winter')
  const landscape=gardens(root,col,{tree:(x,z,size)=>trees.push({x,z,size})},{shrub:(x,z)=>shrubs.push({x,z})})
  const material=name=>root.getObjectByName('Garden · '+name).material
  const timber=material('bench'),squares=material('board'),rook=material('rook')
  const winter=new Winter(root)
  assert.notEqual(material('bench'),timber,'No snow on the seats')
  assert.equal(material('board'),squares,'Snow obliterates the board')
  assert.equal(material('rook'),rook,'Snow obliterates the rook')
  winter.dispose()
  assert.equal(material('bench'),timber)
  assert.notEqual(material('coil'),timber,'No lighting on the artwork')
  const shape=new Set(),street=new Set(),features=col.all.slice(before)
  const reachable=accessible(col.all,bounds)
  let seats=0,visits=0,clear=0,cases=0
  for(const {entry:e} of lots){
    assert.ok(reachable(at(e,0,-1.03)),'Lost access to '+e.name)
    visits++
  }
  for(const f of features){
    const m=f.kind
    shape.add(m)
    street.add(f.street)
    const legal=f.x>310||f.x< -6.3&&f.z<latitude(97)-width(97)
    assert.ok(legal,'Landscaping encroaches on the driving route')
    assert.ok(Math.abs(streetLevel(f.x,f.z)-elevation(f.z)-.17)<.002,'Unpaved art footing')
    for(const other of col.near(f.x,f.z,f.hx+f.hz+1)){
      if(other===f)continue
      assert.ok(!contact(f,other),'Overlapping installations '+JSON.stringify([f,other]))
    }
    if(m==='bench'||m==='stool'){
      const x=f.x+Math.sin(f.yaw)*(f.hz+.564),z=f.z+Math.cos(f.yaw)*(f.hz+.564)
      const result=seat(f,{x,z},f.yaw)
      assert.ok(result,'Seat not registered')
      if(m==='stool'){
        const chess=features.find(t=>t.kind==='table'&&Math.hypot(f.x-t.x,f.z-t.z)<1.17)
        assert.ok(chess,'Too far to reach a chess piece')
        const {eye,yaw}=result
        assert.ok(Math.hypot(eye.x-Math.sin(yaw)*1.03-chess.x,eye.z-Math.cos(yaw)*1.03-chess.z)<.155)
      }
      assert.ok(reachable({x,z}),'No path to a seat '+JSON.stringify(f))
      assert.ok(!col.circle(result.foot.x,result.foot.z,.28))
      seats++
    }
  }
  for(let n=57;n<=97;n++){
    const a=n===97?-3137:latitude(n+1)+width(n+1),b=latitude(n)-width(n)
    for(const x of [312.12,377.57])for(let z=a+.32;z<b;z+=.536){
      assert.ok(!col.circle(x,z,.43),'Path blocked at '+[n,x,z])
      clear++
    }
    for(const z of [a+2.15,b-2.15])for(let x=310.68;x<379.7;x+=.63){
      assert.ok(!col.circle(x,z,.42),'Fell short of east-west crossing clearance at '+[n,x,z])
      clear++
    }
    assert.ok(street.has(n))
  }
  for(const p of [...trees,...shrubs]){
    assert.ok(col.circle(p.x,p.z,.02),'Unprotected trunk or hedge')
  }
  assert.ok(seats>186&&trees.length>320&&shrubs.length>310&&shape.size>6)
  const m=new Matrix4()
  let peak=0,peakCalls=0
  const sample=(x,z,compact)=>{
    landscape(x,z,1,compact)
    let triangles=0,calls=0
    root.traverseVisible(mesh=>{
      if(!mesh.isMesh)return
      const copies=mesh.isInstancedMesh?mesh.count:1
      triangles+=copies*(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3
      calls++
      if(!mesh.isInstancedMesh)return
      assert.ok(copies>0&&copies<mesh.instanceMatrix.count,'Truncated batch '+mesh.name)
      for(let i=0;i<copies;i++){
        mesh.getMatrixAt(i,m)
        assert.ok(m.elements.every(Number.isFinite)&&m.determinant()>0)
      }
    })
    peak=Math.max(peak,triangles);peakCalls=Math.max(peakCalls,calls)
    cases++
    return calls
  }
  for(const small of [false,true]){
    for(let n=57;n<=97;n++){
      const z=latitude(n)-21.1
      assert.ok(sample(339,z,small)>2)
      if(n<94)assert.equal(sample(1.7,z,small),0,'Eastern garden draws while driving down Fifth')
      assert.equal(sample(156,z,small),0,'Garden furniture draws from Madison')
    }
    sample(-86,-3119,small)
  }
  assert.ok(peak<97000&&peakCalls<24,'Peak garden rendering cost '+[peak,peakCalls])
  console.log({visits,seats,clear,forms:[...shape],features:features.length,trees:trees.length,shrubs:shrubs.length,cases,peak,peakCalls})
}finally{await server.close()}
