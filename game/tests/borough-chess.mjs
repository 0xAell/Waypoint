import assert from 'node:assert/strict'
import {Matrix4,PerspectiveCamera,Scene} from 'three'
import {createServer} from 'vite'
import {accessible} from './borough-grid.mjs'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {Stroll}=await load('borough/stroll')
  const {addBuildings,bounds}=await load('borough/streets')
  const {alignment,services,elevation}=await load('manhattan/line')
  const {Colliders}=await load('world/colliders')
  const {BusPhysics}=await load('bus/physics')
  const {gardens}=await load('borough/gardens')
  const scene=new Scene(),col=new Colliders(),route=alignment(services[2])
  addBuildings(col)
  const draw=gardens(scene,col,{tree(){}},{shrub(){}})
  const reachable=accessible(col.all,bounds)
  const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
  const notices=[]
  const walk=new Stroll({route,bus,district:{scene,col},sky:0,coach:{people:[]},model:{doors:1},notice:m=>notices.push(m)})
  const camera=new PerspectiveCamera(73,1.6,.04,951)
  const marker=new Matrix4()
  const pos=(x,z)=>[x,elevation(z)+.17+.84,z]
  const projection=([x,y,z])=>{
    walk.camera(camera)
    const p=camera.position
    return {turn:walk.yaw-Math.atan2(p.x-x,p.z-z),look:Math.atan2(y-p.y,Math.hypot(x-p.x,z-p.z))-walk.pitch}
  }
  const view=(p,reduced)=>walk.step(1/60,projection(p),reduced)
  const pass=(n,reduced,forward=0)=>{for(let j=0;j<n;j++)walk.step(1/60,{forward},reduced)}
  const arrive=(x,z,yaw,reduced)=>{
    walk.stop()
    draw(x,z,.18,false)
    assert.ok(reachable({x,z})&&!col.circle(x,z,.32),'Guide points into an obstacle')
    bus.x=bus.z=0;bus.yaw=yaw+Math.PI/2
    const door=bus.toWorld(2.21,0,-4.38)
    bus.x=x+2.08*Math.sin(yaw)-door.x;bus.z=z+2.08*Math.cos(yaw)-door.z
    assert.ok(walk.start(),'No landing near '+[x,z])
    pass(63,reduced,1)
  }
  const back=(reduced)=>{
    walk.home()
    for(let k=0;k<310&&walk.returning;k++)walk.step(1/60,{},reduced)
    assert.ok(walk.canBoard&&!walk.returning)
  }
  for(const [x,z,name] of [[345,-1899.2,'Cross Currents'],[345,-990.36,'September Fan']]){
    arrive(x,z,0,false)
    assert.equal(walk.prompt,'Study '+name)
    assert.equal(walk.interact(),'use')
    assert.ok(notices.at(-1).includes(name))
    back(false)
  }
  let played=0
  for(const [x,z] of [[-122.24,-3116.468],[332.76,-835.593],[332.76,118.482]])for(const reduced of [false,true]){
    arrive(x,z,-Math.PI/2,reduced)
    assert.equal(walk.prompt,'Sit at chess table')
    assert.equal(walk.interact(),'use')
    pass(116,reduced)
    assert.ok(walk.seated)
    const board=walk.rest.chess
    assert.equal(walk.prompt,'Try mate in one')
    const rook=scene.getObjectByName('Garden · rook')
    assert.ok(rook?.count>0)
    const read=()=>{
      let p
      for(let k=0;k<rook.count;k++){
        rook.getMatrixAt(k,marker)
        const [x,,z]=marker.elements.slice(12,15)
        if(Math.hypot(x-board.x,z-board.z)<.62)p=marker.elements.slice(12,15)
      }
      assert.ok(p,'No rook on this board')
      return p
    }
    const origin=read()
    const square=(i,j)=>pos(board.x+(i-3.5)*.099,board.z+(j-3.5)*.099)
    assert.equal(walk.interact(),'use')
    assert.match(walk.hint,/White/)
    const file=board.file
    const target=scene.getObjectByName('Chess court · square')
    view(square(7,2),reduced)
    assert.ok(target.visible)
    walk.hideHands=()=>true
    walk.camera(camera)
    assert.ok(!target.visible)
    walk.hideHands=()=>false
    pass(1,reduced)
    assert.ok(target.visible)
    assert.equal(walk.interact(),'use')
    assert.match(notices.at(-1),/straight/)
    assert.deepEqual(read(),origin)
    view(square(file,3),reduced)
    assert.match(walk.prompt,/Play R[b-e]5/)
    walk.interact()
    pass(29,reduced)
    if(!reduced)assert.ok(Math.abs(read()[2]-origin[2]+.396)<.014)
    pass(75,reduced)
    assert.deepEqual(read(),origin)
    assert.ok(walk.seated)
    view(square(file,0),reduced)
    assert.match(walk.prompt,/Play R[b-e]8/)
    walk.interact()
    pass(34,reduced)
    assert.ok(!target.visible)
    assert.ok(Math.abs(read()[2]-origin[2]+.693)<.005,'Rook did not land on rank eight')
    assert.match(walk.hint,/Checkmate/)
    assert.equal(walk.prompt,'Reset board')
    assert.ok(!walk.strike())
    walk.interact()
    pass(34,reduced)
    assert.deepEqual(read(),origin)
    walk.step(1/60,{look:1.2},reduced)
    assert.equal(walk.prompt,'Stand up')
    walk.interact()
    assert.ok(!walk.seated)
    back(reduced)
    played++
  }
  walk.dispose()
  console.log(played,'games with an illegal move, a non-mating move, mate, reset and walk back, plus both outdoor works')
}finally{await server.close()}
