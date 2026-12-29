import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Box3,Vector3} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {edges}=await server.ssrLoadModule('/src/company/objects.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const tickets=Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  const manifest=cast(tickets)
  const details={swatch:'sample',sketch:'pencil',recorder:'meter',reader:'leaf',watch:'dial'}
  const items=new Set()
  let checks=0,largestGap=0,worst
  const poses=new Map()
  for(const person of manifest.values()){
    const activity=person.activity,name=person.name
    const {fig:f,performance:act}=tailor(person)
    const prop=f.extras.item,edge=edges[activity]
    const holding=!['rest','watch','nap'].includes(activity)
    if(holding){
      assert.ok(prop,name+' has no '+activity)
      assert.equal(prop.parent,f.torso)
      items.add(activity)
    }
    if(details[activity])assert.ok(f.extras[details[activity]],'Missing '+details[activity])
    const side=person.id%2?1:-1
    const seat={x:side*.944,y:.42,z:-1.198,taken:true,vip:true,narrow:false}
    const q={id:person.id,name,x:seat.x,y:1.78,z:seat.z,gesture:person.handover.hand,reaction:'',event:'idle',time:0}
    const context={position:'wheel'}
    const world=bone=>bone.getWorldPosition(new Vector3())
    const motion=new Box3()
    const geometry=f.meshes[0].geometry,rig=f.meshes[0].skeleton
    const ids=[]
    if(holding){
      for(const [j,bone] of rig.bones.entries()){
        let p=bone
        while(p&&p!==prop)p=p.parent
        if(p)ids.push(j)
      }
      assert.ok(ids.length)
    }
    const vertices=[]
    for(let i=0;i<geometry.attributes.position.count;i++)if(ids.includes(geometry.attributes.skinIndex.getX(i)))vertices.push(i)
    if(holding)assert.ok(vertices.length>=100,'Undressed prop for '+name)
    // Step on, sit, perform a handover, return to the activity and
    // stand for departure. A hand should stay on the same object.
    const dt=1/30
    for(let j=0;j<510;j++){
      if(j===30){f.onboard=true;f.seatSide=side;f.seatPose=new SeatPose();f.root.position.set(seat.x,seat.y,seat.z)}
      if(j===55)f.sitTarget=1
      if(j===192){q.event='handover';q.time=0;context.position='aisle';context.x=0;context.z=-2.15}
      if(j===432){q.event='return';q.time=0;context.position='wheel'}
      if(j===462)f.sitTarget=0
      const t=dt*j
      if(j<65||j>=462)act.travel(f,dt,t,false)
      else act.step(f,q,undefined,context,dt,t,null)
      q.time+=dt
      f.seatPose?.follow(f,seat,dt,0)
      f.update(dt,t)
      if(!holding)continue
      const loc=world(prop).sub(f.root.position)
      const contact=d=>prop.localToWorld(new Vector3(d*edge.half,edge.y,edge.z??0))
      const gap=Math.min(...f.sleeves.map(a=>{
        const palm=new Vector3(-a.side*(edge.round?.036:.027),-.059,edge.round?0:-.015)
        return a.wrist.localToWorld(palm).distanceTo(contact(a.side))
      }))
      if(gap>largestGap){largestGap=gap;worst={name,j,gap}}
      if(j>85&&j<420)motion.expandByPoint(loc)
      if(j%35===0){
        f.root.updateMatrixWorld(true)
        const bounds=new Box3()
        const mesh=f.meshes[0],point=new Vector3()
        for(let i=0;i<vertices.length;i+=4){
          const v=vertices[i]
          mesh.applyBoneTransform(v,point.fromBufferAttribute(geometry.attributes.position,v)).applyMatrix4(mesh.matrixWorld)
          bounds.expandByPoint(point.sub(f.root.position))
        }
        assert.ok(bounds.min.z>-.602&&bounds.max.z<.002&&bounds.min.y>.52,name+' outside the row at '+t+': '+JSON.stringify(bounds))
        assert.ok(bounds.min.x>-.26&&bounds.max.x<.26,name+' intrusion at '+t+': '+JSON.stringify(bounds))
        checks++
      }
      if(j===229)poses.set(name,loc)
    }
    if(holding)assert.ok(motion.getSize(new Vector3()).length()>.02,name+' froze for the entire handover')
    f.dispose()
  }
  assert.equal(items.size,11)
  assert.ok(poses.get('June').y>poses.get('Vera').y+.21,'June should peek over her sketchbook')
  console.log([...items].join(', '),'·',checks,'sampled bounds · max hand separation',Math.round(largestGap*1000),'mm')
  assert.ok(largestGap<.003,'Lost grip '+JSON.stringify(worst))
} finally {await server.close()}
