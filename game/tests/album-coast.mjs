import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {after,test} from 'node:test'
import {Box3,Matrix4,Object3D,PerspectiveCamera,Ray,Vector3} from 'three'
import {createServer} from 'vite'

// Inspect the same assemblies the window sees, without a renderer.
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
const {drop}=await load('album/worlds/ground')
const {quayWidth,slip}=await load('elsewhere/surface')
const {focus,present}=await load('album/saloon/landmarks')
const {portrait}=await load('album/saloon/picture')
const markers=JSON.parse(readFileSync(new URL('../src/album/saloon/sights.json',import.meta.url),'utf8'))
const lot=plots.find(p=>p.i===94&&p.lane===1)
const point=(m,x=0,y=0,z=0)=>new Vector3(x,y,z).applyMatrix4(m)
const close=(x,y,eps=.0001)=>assert(Math.abs(x-y)<eps,x+' vs '+y)
function windowView(bus){
  const c=new PerspectiveCamera(73,16/9,.01,500)
  c.position.set(bus.x+.944,elevation(bus.z)+1.747,bus.z-.31)
  c.lookAt(c.position.clone().add(new Vector3(Math.sin(1.31),Math.tan(.068),Math.cos(1.31))))
  c.updateMatrixWorld()
  return c
}
const atStop=(sites,bus)=>sites.findIndex(p=>{
  const {x,z}=point(p.matrix)
  return x>0&&x<41&&Math.abs(z-bus.z)<11
})

function scene(number,check){
  const place=places.find(p=>p.number===number),w=new World(place,0)
  const bus={x:-4.14,z:lot.z,v:8,yaw:Math.PI},rows=new Map()
  const piece=w.piece.bind(w)
  w.piece=(name,pins,draw,opt={})=>{
    const at=w.site.root.children.length
    piece(name,pins,draw,opt)
    rows.set(name,{name,pins,opt,meshes:w.site.root.children.slice(at)})
  }
  try{
    sky(w);air(w)
    for(const _ of relief(w))void _
    for(const _ of place.build(w))void _
    function row(name){
      assert.ok(rows.has(name),'Missing '+name+' on '+number)
      return rows.get(name)
    }
    function read(cue,reduced=false,preview=false){
      const progress=cue/place.duration,duration=preview?120:place.duration,time=preview?duration*progress:cue
      w.read({time,progress,duration,energy:.51,preview},reduced)
      w.site.update(bus,time,false,reduced)
      return time
    }
    function matrix(name,index=0){
      const {opt,pins}=row(name),p=pins[index],e=p.matrix.elements
      const pose=new Object3D(),phase=Math.abs(e[14]*.063277+e[12]*.11753)%(Math.PI*2)
      opt.motion?.(w,pose,phase,index,p)
      pose.updateMatrix()
      return new Matrix4().multiplyMatrices(p.matrix,pose.matrix)
    }
    read(34)
    check({w,row,rows,read,matrix,bus})
  }finally{w.site.dispose()}
}

test('12 · the suspension stays on its pulley and the sphere disappears below the waterline',()=>{
  scene(12,({w,row,read,matrix})=>{
    const sites=row('Sounding davit').pins
    let strokes=0
    for(const t of [34,83,86,88,89,93.5,99,101,105,108,110,113]){
      read(t)
      for(let i=0;i<sites.length;i++){
        const sphere=matrix('Glass sampler',i),rope=matrix('Sounding line',i),wheel=matrix('Brass sheave',i)
        close(point(rope,0,1).distanceTo(point(wheel)),.36)
        close(point(rope).distanceTo(point(sphere)),0)
        close(point(rope).x,point(rope,0,1).x)
        const p=point(sphere,0,t===93.5?0:-2.53)
        const height=p.y-elevation(p.z)-.17+drop(w.setting.ground[0])
        if(t===93.5)assert.ok(height<-.4,'sphere failed to dive')
        if(t===34||t===113)assert.ok(height>.36,'sphere did not surface')
        strokes++
      }
    }
    assert.ok(strokes>450)
    for(const [t,splash] of [[84,false],[87,true],[93.5,false],[100,false],[104,true],[112,false]]){
      read(t)
      assert.equal(row('Disturbed water').meshes[0].count>0,splash,'contact ripple at '+t)
    }
  })
})

test('39 · both bills come to rest above the sea for the stopped groove, then separate',()=>{
  scene(39,({row,read,matrix})=>{
    const ivory='Ivory swan',rose='Rose swan'
    const sites=row(ivory).pins
    let nearest=Infinity,widest=0
    for(const t of [12,34,40,57.11,61.39,65.93,71,83,127,158,174]){
      read(t)
      for(let i=0;i<sites.length;i++){
        const a=matrix(ivory,i),b=matrix(rose,i)
        for(const bird of [a,b]){
          const p=point(bird)
          close(p.y,elevation(p.z)+.17-drop('sea'),.13)
        }
        const gap=point(a,1.799,2.105).distanceTo(point(b,1.799,2.105))
        nearest=Math.min(nearest,gap)
        widest=Math.max(widest,gap)
        if(t>=57.11&&t<=65.93)assert.ok(gap<.38,'the birds missed each other')
      }
    }
    read(57.11)
    const start=matrix(ivory)
    read(65.93)
    assert.deepEqual(start.elements,matrix(ivory).elements)
    read(73)
    assert.ok(point(start).distanceTo(point(matrix(ivory)))>1)
    assert.ok(nearest>.08&&widest>3,'touching or rigid pair')
  })
})

test('47 · the two homeward flights reach the entrances in the order of the embers',()=>{
  scene(47,({row,read,matrix})=>{
    const basket=row('Heather skeps'),bees=row('Homeward workers')
    assert.equal(bees.pins.length,2*basket.pins.length)
    const wood=basket.meshes[0].geometry.attributes.position
    for(let i=0;i<wood.count;i++)if(wood.getY(i)>1.21){
      assert.ok(Math.abs(wood.getZ(i))<1.39,'a coil stands clear of its bindings')
    }
    for(const [t,count] of [[34,2],[64,2],[128,2],[180,1],[204,0],[180,1],[34,2]]){
      read(t)
      assert.equal(bees.meshes[0].count,count*basket.meshes[0].count)
    }
    for(const [j,at] of [[0,179.709],[1,203.309]]){
      read(at)
      const inverse=matrix('Heather skeps').invert()
      const local=point(matrix('Homeward workers',j)).applyMatrix4(inverse)
      close(local.x,j?-1.07:1.58,.02)
      close(local.y,j?1.119:1.023,.02)
      close(local.z,j?1.193:.893,.02)
    }
    for(const t of [34,64]){
      read(t)
      const start=bees.pins.map((_,i)=>matrix('Homeward workers',i))
      read(t+.01)
      for(const [i,m] of start.entries()){
        const facing=point(m,1).sub(point(m)).setY(0).normalize()
        const velocity=point(matrix('Homeward workers',i)).sub(point(m)).setY(0).normalize()
        assert.ok(facing.dot(velocity)>.99,'flying backwards')
      }
    }
  })
})

test('90 · a kittiwake crosses the unlit piles as the gate opens and closes',()=>{
  scene(90,({row,read,matrix,bus})=>{
    const bird='Kittiwake',sites=row(bird).pins
    const perch=point(sites[0].matrix)
    const j=row('Piles on the foreshore').pins.findIndex(p=>point(p.matrix).distanceTo(perch)<.01)
    assert.ok(j>=0,'perch not registered to the actual pilings')
    const pier=matrix('Piles on the foreshore',j)
    for(const [t,k] of [[34,1],[43,1],[61,7],[91,7],[106,1],[129,7],[154,7]]){
      read(t)
      const post=point(pier,(k-4)*3.71,3.731+1.73*Math.cos(k*7.17)+.2355)
      close(point(matrix('Webbed feet'),0,-.391).distanceTo(post),0)
    }
    read(52.9)
    const silhouette=point(matrix(bird,atStop(sites,bus)),0,.61).project(windowView(bus))
    assert.ok(silhouette.y>.303,'bird lost against the lamp at the crest')
    for(const preview of [false,true])for(const t of [52.9,99.21,125.71]){
      read(t,false,preview)
      const start=matrix(bird),facing=point(start,1).sub(point(start))
      read(t+.01,false,preview)
      assert.ok(point(matrix(bird)).sub(point(start)).dot(facing)>0,'bird faced away from the landing post')
    }
    for(let i=0;i<=240;i++){
      read(47+i/20)
      const body=matrix(bird)
      const local=point(body).applyMatrix4(pier.clone().invert())
      for(const s of [-1,1]){
        const shoulder=point(body,.181,.711,s*.229)
        close(shoulder.distanceTo(point(matrix('Kittiwake wing '+s))),0)
      }
      if(Math.abs(local.x)<8)assert.ok(local.y>6.61&&local.z>2.2,'crossed a pile')
    }
  })
})

test('103 · the seals keep their shoulders on the ice while the morning star draws their gaze',()=>{
  scene(103,({row,read,matrix,bus})=>{
    const floe='Seal floe'
    const heads=['Grey seal','Whitecoat']
    const family=atStop(row(floe).pins,bus)
    const adult=point(matrix(heads[0],family),.13,.33).project(windowView(bus))
    assert.ok(adult.x>-.53&&adult.x<-.31,'face lost against the blue ice')
    const rest=heads.map(()=>new Vector3()),lift=heads.map(()=>0)
    for(const t of [0,31,47,84,119,137,141,189,217,248,264,270]){
      read(t)
      for(let i=0;i<row(floe).pins.length;i++){
        const ice=matrix(floe,i),p=point(ice)
        close(p.y,elevation(p.z)+.17-drop('sea'),.13)
        const local=ice.clone().invert()
        for(const [j,name] of heads.entries()){
          const head=matrix(name,i).premultiply(local)
          if(!t&&!i)rest[j].copy(point(head))
          close(point(head).distanceTo(rest[j]),0)
          const sight=point(head,1).sub(point(head)).normalize().y
          if(!t&&!i)lift[j]=sight
          if(t===264)assert.ok(sight>lift[j]+.37,'no response to the star')
        }
        const a=point(matrix(heads[0],i),.819,.31),b=point(matrix(heads[1],i),.819,.31)
        assert.ok(a.distanceTo(b)>.29,'heads overlap')
      }
    }
  })
})

test('107 · the watcher follows a real glider in the window with both hands on the binoculars',()=>{
  scene(107,({row,read,matrix,bus})=>{
    const stations=row('Weather station').pins,planes=row('Red glider').pins
    const craft=planes.map((_,i)=>point(matrix('Red glider',i)))
    const target=stations.map((p,i)=>{
      const optics=matrix('Forecast optics',i),eye=point(optics)
      const axis=point(optics,1).sub(eye).normalize()
      const index=craft.findIndex(v=>axis.dot(v.clone().sub(eye).normalize())>.999999)
      assert.ok(index>=0&&point(p.matrix).distanceTo(point(planes[index].matrix))<160,'aircraft outside the local survey')
      return index
    })
    const visible=craft[target[atStop(stations,bus)]].clone().project(windowView(bus))
    assert.ok(visible.x>.1&&visible.x<.9&&Math.abs(visible.y)<.8,'following an aircraft outside the picture')
    let looks=0
    for(const t of [0,20,27,31,34,42,70,81,92,98,103,106,110,151,157,166.39]){
      read(t)
      for(const [i,j] of target.entries()){
        const optics=matrix('Forecast optics',i),eye=point(optics)
        const axis=point(optics,1).sub(eye).normalize()
        const plane=point(matrix('Red glider',j)).sub(eye).normalize()
        assert.ok(axis.dot(plane)>.999999,'watcher lost the aircraft')
        for(const s of [-1,1]){
          const k=2*i+(s>0?1:0)
          const upper=matrix('Oilskin sleeves',k),cuff=matrix('Reflective cuffs',k)
          close(point(upper,0,.447).distanceTo(point(cuff)),0)
          close(point(cuff,0,.437).distanceTo(point(optics,.303,-.051,s*.197)),0)
        }
        looks++
      }
    }
    assert.ok(looks>700)
    const cup=()=>new Vector3(1,0,0).transformDirection(matrix('Wind cups'))
    for(const preview of [false,true])for(const [t,speed] of [[66,1.61],[92,3.4],[117,1.61]]){
      const at=read(t,false,preview),before=cup()
      const delta=read(t+.01,false,preview)-at
      close(before.angleTo(cup())/delta,speed)
    }
  })
})

const anchors=[[12,'Sounding davit'],[39,'Ivory swan'],[47,'Heather skeps'],
  [90,'Kittiwake'],[103,'Seal floe'],[107,'Weather station']]

// Union the swept bounds of all limbs at each address. This is stricter
// than a ray through a single pose or through a gap between components.
for(const [n,anchor] of anchors)test(n+' · clearance, reflections, reduced motion and film views',()=>{
  scene(n,({row,rows,read,matrix})=>{
    const units=new Map(row(anchor).pins.map(p=>[p.assembly,new Box3()]))
    const parts=[...rows.values()].filter(r=>units.has(r.pins[0]?.assembly))
    let meshes=0,triangles=0
    for(const part of parts){
      part.bounds=new Box3()
      for(const mesh of part.meshes){
        assert.ok(mesh.isInstancedMesh&&!mesh.castShadow&&mesh.layers.isEnabled(27),mesh.name)
        mesh.geometry.computeBoundingBox()
        part.bounds.union(mesh.geometry.boundingBox)
        meshes++
        triangles+=mesh.geometry.index.count/3*part.pins.length/units.size
      }
    }
    assert.ok(meshes<=6&&triangles<4000,'secondary scenery budget')
    function poses(t,reduced=false){
      read(t,reduced)
      return parts.flatMap(({name,pins,bounds})=>pins.map(({assembly},i)=>{
        const at=matrix(name,i)
        units.get(assembly).union(bounds.clone().applyMatrix4(at))
        return at
      }))
    }
    const rest=poses(34,true)
    assert.ok(poses(159,true).every((m,i)=>m.equals(rest[i])),'moves in reduced motion')
    const start=poses(34)
    for(const t of [0,12,52.9,61,86,93.7,104.6,141,158])poses(t)
    assert.ok(poses(34).every((m,i)=>m.equals(start[i])),'pose changed after a seek')

    const addresses=new Set()
    for(const [{base,far},box] of units){
      assert.equal(far,118)
      const p=point(base)
      const l=plots.find(l=>Math.abs(l.z-p.z)<14&&l.sign*(p.x-l.centre)>0&&Math.abs(p.x-l.centre)<42)
      assert.ok(l&&!present(n,l),'a primary subject already occupies this lot')
      addresses.add(l.centre+'/'+l.i)
      box.expandByScalar(.25)
      for(const x of [box.min.x,box.max.x])assert.ok((x-l.centre)*l.sign>half(l.centre)+quayWidth,'on the quay')
      for(const z of [box.min.z,box.max.z])assert.ok(Math.abs(z-l.z)<l.span/2-slip,'in a cross street')
    }
    assert.equal(addresses.size,units.size,'both sides of one street occupied')
    assert.equal(units.size,plots.filter(l=>!present(n,l)).length/2)
    const hit=new Vector3()
    function clear(eye,target){
      const ray=new Ray(eye,target.clone().sub(eye).normalize())
      for(const box of units.values()){
        if(ray.intersectBox(box,hit))assert.ok(eye.distanceTo(hit)>eye.distanceTo(target),'obscures a principal subject')
      }
    }
    for(const l of plots.filter(p=>present(n,p))){
      const {x,y,z}=focus(n,l,markers[n-1]),dir=l.lane<2?-1:1
      for(const lead of [-8,0,12,27,43,59,75]){
        const at=z+dir*lead
        const eye=new Vector3(l.centre+4.14*dir+l.sign*.944,elevation(at)+1.747,at)
        for(const h of [-1,0,1])clear(eye,new Vector3(x,y+h,z))
      }
      const {station,subject,width}=portrait(n,{x:l.centre+l.sign*4.14,z:l.z,v:0,yaw:0},8)
      for(const d of [-.19,0,.19])clear(station,subject.clone().add(new Vector3(0,0,d*width)))
    }
  })
})
