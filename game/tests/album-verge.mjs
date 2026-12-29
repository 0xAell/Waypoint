import assert from 'node:assert/strict'
import {after,test} from 'node:test'
import {Box3,Matrix4,PerspectiveCamera,Triangle,Vector3} from 'three'
import {createServer} from 'vite'

// Exercise the actual verge props through a typical left window, including
// the grade under them and a moving seat at 8 m/s. No browser or recording.
const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
after(()=>app.close())
const load=path=>app.ssrLoadModule('/src/'+path+'.ts')
const {World,plots}=await load('album/worlds/world')
const {places}=await load('album/worlds/places')
const {sky}=await load('album/worlds/sky')
const {air}=await load('album/worlds/air')
const {relief}=await load('album/worlds/relief')
const {elevation,half}=await load('manhattan/line')
const {quayWidth}=await load('elsewhere/surface')
const {drop}=await load('album/worlds/ground')
const point=m=>new Vector3().setFromMatrixPosition(m)
const close=(a,b,eps=.001)=>assert(Math.abs(a-b)<eps,`${a} ≠ ${b}`)
const block=plots.find(p=>p.i===94&&p.lane===1)
const floor=(p,soil)=>p.y-elevation(p.z)-.17+drop(soil)

function scene(number,check){
  const place=places.find(p=>p.number===number),w=new World(place,0)
  const bus={x:-4.14,z:block.z,v:8,yaw:Math.PI}
  try{
    sky(w);air(w)
    for(const _ of relief(w))void _
    for(const _ of place.build(w))void _
    const read=(time,z=block.z,reduced=false,small=false)=>{
      bus.z=z
      w.read({time,progress:time/place.duration,duration:place.duration,energy:.46,preview:false},reduced)
      w.site.update(bus,time,small,reduced)
    }
    const piece=name=>{
      const mesh=w.site.root.getObjectByName(name)
      assert(mesh,'Missing '+name)
      return mesh
    }
    check(read,piece,bus)
  }finally{w.site.dispose()}
}

function local(mesh,lot=block){
  const out=[]
  for(let i=0;i<mesh.count;i++){
    const m=new Matrix4()
    mesh.getMatrixAt(i,m)
    const {x,z}=point(m)
    const d=(x-lot.centre)*lot.sign-half(lot.centre)
    if(d>0&&d<60&&Math.abs(z-lot.z)<32)out.push(m)
  }
  return out
}

function vertices(mesh,m){
  const pos=mesh.geometry.attributes.position
  return Array.from({length:pos.count},(_,i)=>new Vector3().fromBufferAttribute(pos,i).applyMatrix4(m))
}

// Project a bounding rectangle through the same wide horizontal window
// during a pass, measured in pixels at 1080p before glass and foreground.
function windowSize(z,points){
  const c=new PerspectiveCamera(73,16/9,.01,500)
  c.position.set(-4.14+.944,elevation(z)+1.747,z-.31)
  c.lookAt(c.position.clone().add(new Vector3(Math.sin(1.31),Math.tan(.068),Math.cos(1.31))))
  c.updateMatrixWorld()
  const b=new Box3().setFromPoints(points.map(p=>p.clone().project(c)))
  if(b.min.x< -1||b.max.x>1||b.min.y< -1||b.max.y>1)return 0
  return (b.max.y-b.min.y)*540
}

test('84 · a velvet seat swings up on its two pivots without striking either arm or its back',()=>{
  scene(84,(read,piece)=>{
    const seats=piece('Velvet tip seats'),frame=piece('Empty seats'),gold=piece('Velvet tip seats · lamps')
    let high=0,low=Infinity,raised=0,visible=0
    for(let i=0;i<163;i++){
      const time=140+i*.05,z=block.z+(time-145)*8
      read(time,z)
      const base=local(frame)[0].invert(),poses=local(seats)
      assert.equal(poses.length,2)
      let lifted=0
      for(const [k,pose] of poses.entries()){
        const m=base.clone().multiply(pose)
        const edge=point(m)
        close(Math.abs(edge.x),1.3085)
        close(edge.y,1.229)
        close(edge.z,5.245)
        assert.deepEqual(local(gold)[k].elements,pose.elements)
        high=Math.max(high,m.elements[9]);low=Math.min(low,m.elements[9])
        if(m.elements[9]>.73){
          lifted++
          if(windowSize(z,vertices(gold,pose))>11)visible++
        }
        for(const p of vertices(seats,m)){
          assert(Math.abs(p.x-edge.x)<.9695,'arm')
          const back=4.71+.2085/Math.cos(.171)-(p.y-1.898)*Math.tan(.171)
          assert(p.z>back,'upholstery crosses the back')
          assert(p.y>.519,'below the riser')
        }
      }
      assert(lifted<=1,'only one place should move in the row')
      raised+=lifted
    }
    assert(high>.92&&low<.02&&raised>32&&visible>24,JSON.stringify({high,low,raised,visible}))
  })
})

test('84 · one perforated ticket curls on the join, returning to the paving after the gust',()=>{
  scene(84,(read,piece)=>{
    const paper=piece('Flying ticket · lamps'),end=piece('Ticket counterfoil · lamps')
    let min=Infinity,max=0,twist=0,readable=0
    for(let i=0;i<165;i++){
      const time=140+i*.05,z=block.z+(time-145)*8
      read(time,z)
      const [a]=local(paper),[b]=local(end)
      const normal=m=>new Vector3(0,1,0).transformDirection(m)
      twist=Math.max(twist,normal(a).angleTo(normal(b)))
      for(const sign of [-1,1]){
        const joint=new Vector3(0,0,sign*.267)
        assert(joint.clone().applyMatrix4(a).distanceTo(joint.applyMatrix4(b))<.0005)
      }
      const cloud=[...vertices(paper,a),...vertices(end,b)]
      for(const p of cloud){
        const h=floor(p,'paving')
        assert(h>0,'paper sank')
        min=Math.min(min,h);max=Math.max(max,h)
      }
      if(windowSize(z,cloud)>16)readable++
    }
    assert(min<.04&&max>1.8&&twist>.53&&readable>16,JSON.stringify({min,max,twist,readable}))
    read(144.19)
    const old=local(end)[0]
    read(43)
    read(144.19,block.z,false,true)
    assert.deepEqual(local(end)[0].elements,old.elements)
    read(11,block.z,true)
    const still=local(end)[0]
    read(145,block.z,true)
    assert.deepEqual(local(end)[0].elements,still.elements)
    assert(floor(point(still),'paving')<.05)
  })
})

// Inspect the entire moving paper volume, including its relief seal, against
// every triangle of the stationary shell and the flap in letter space.
function clears(box,mesh,m){
  const g=mesh.geometry,index=g.index,attr=g.attributes.position
  const tri=new Triangle()
  const collect=(v,i)=>v.fromBufferAttribute(attr,index?index.getX(i):i).applyMatrix4(m)
  for(let i=0;i<(index?.count??attr.count);i+=3){
    collect(tri.a,i);collect(tri.b,i+1);collect(tri.c,i+2)
    if(box.intersectsTriangle(tri))return false
  }
  return true
}

test('98 · the sealed letter clears both brass lips and the swinging flap for a complete return',()=>{
  scene(98,(read,piece)=>{
    const pillar=piece('Postal cabinet'),flap=piece('Posting flap')
    const envelope=piece('Ivory letter · lamps')
    envelope.geometry.computeBoundingBox()
    const paper=envelope.geometry.boundingBox.clone().expandByScalar(.001)
    let readable=0,open=0,high=0,previous
    for(let i=0;i<=350;i++){
      const time=224.36+i*.022,z=block.z+8*(time-228)
      read(time,z)
      const [base]=local(pillar),[hinge]=local(flap),[letter]=local(envelope)
      const inverse=letter.clone().invert(),toCabinet=base.clone().invert()
      const pose=toCabinet.clone().multiply(letter),gate=toCabinet.multiply(hinge)
      const position=point(pose)
      close(gate.elements[13],1.975)
      close(gate.elements[14],.842)
      assert(clears(paper,pillar,inverse.clone().multiply(base)),'cabinet at '+time)
      assert(clears(paper,flap,inverse.multiply(hinge)),'flap at '+time)
      if(previous)assert(position.distanceTo(previous)<.083,'jump at '+time)
      previous=position
      if(windowSize(z,vertices(envelope,letter))>17&&position.y>3)readable++
      if(gate.elements[6]>.97)open++
      high=Math.max(high,position.y)
    }
    assert(high>4&&readable>33&&open>38,JSON.stringify({high,readable,open}))
  })
})

test('98 · the returning letters stay over the water on all four verges',()=>{
  scene(98,(read,piece,bus)=>{
    const letter=piece('Ivory letter · lamps')
    for(const lot of plots.filter(p=>!p.feature())){
      bus.x=lot.centre
      for(const time of [225.8,226.3,226.8,227.1,227.3,227.6,227.9,228.2,228.7]){
        read(time,lot.z)
        const [m]=local(letter,lot)
        for(const p of vertices(letter,m)){
          const d=(p.x-lot.centre)*lot.sign-half(lot.centre)
          assert(d>quayWidth,`letter crossed the footway at ${lot.i}/${lot.lane} during ${time}`)
        }
      }
    }
  })
})

test('98 · the last letter arrives with the large one, then rests inside the housing',()=>{
  scene(98,(read,piece)=>{
    const pillar=piece('Postal cabinet'),envelope=piece('Ivory letter · lamps'),flap=piece('Posting flap')
    const relative=(time,object=envelope,reduced=false,small=false)=>{
      read(time,block.z,reduced,small)
      return local(pillar)[0].invert().multiply(local(object)[0])
    }
    const approach=relative(228.93)
    assert(point(approach).z>.65&&point(approach).z<.91)
    close(approach.elements[6],-1)
    const home=relative(229.4)
    close(point(home).z,-.03)
    close(point(home).y,1.78)
    close(relative(230.4,flap).elements[6],0)
    for(const time of [232,251,261]){
      const rest=point(relative(time))
      close(rest.z,-.03);close(rest.y,2.409)
    }
    assert.deepEqual(approach.elements,relative(228.93,envelope,false,true).elements)
    assert.deepEqual(relative(26,envelope,true).elements,relative(201,envelope,true).elements)
  })
})
