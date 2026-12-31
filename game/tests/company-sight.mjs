// A customer standing at the window pair should see a glance underneath a
// salute or over the rims of Vera’s glasses. Test the actual deformed palm
// and sleeve, with the nearby eye looking up at an aisle-height visitor.
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const source=id=>server.ssrLoadModule('/src/'+id+'.ts')
  const {cast}=await source('company/casting')
  const {action}=await source('company/reactions')
  const {tailor}=await source('company/wardrobe')
  const {SeatPose}=await source('bus/seatPose')
  const {bench,deck}=await source('bus/saloon')
  const all=cast(Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true})))
  const eye=new Vector3(),gaze=new Vector3(),dot=new Vector3()
  const dt=1/60
  let checks=0
  const covered=[]
  for(const part of all.values()){
    if(part.voice!=='leon'&&part.voice!=='vera')continue
    for(const winter of [false,true])for(const sign of [-1,1])for(const ahead of [.41,1.1]){
      const {fig:f,performance:act}=tailor(part,winter)
      const seat={x:sign*.944,z:bench[2],y:deck,narrow:false,vip:true,taken:true}
      f.root.position.set(seat.x,seat.y,seat.z)
      f.sit=f.sitTarget=1
      f.onboard=f.focus=true
      f.seatSide=sign
      f.seatPose=new SeatPose()
      const q={x:seat.x,y:1.78,z:seat.z,gesture:action(part,'greet')[0],event:'idle',time:0}
      const ctx={position:'wheel'}
      const mesh=f.meshes[0],{position,skinIndex}=mesh.geometry.attributes
      const sleeve=new Set(f.sleeves.flatMap(arm=>[arm.elbow,arm.wrist,arm.thumb,arm.index,arm.fingers]).map(b=>mesh.skeleton.bones.indexOf(b)))
      const points=[]
      for(let i=0;i<position.count;i++)if(sleeve.has(skinIndex.getX(i)))points.push(i)
      assert(points.length>200)
      let gap=1
      for(let j=0;j<220;j++){
        if(j===96){
          q.time=0
          q.event='greet'
          Object.assign(ctx,{position:'aisle',x:0,y:2.017,z:seat.z-ahead,quiet:true})
        }
        const age=(q.time-part.delay)*part.tempo
        act.step(f,q,undefined,ctx,dt,j*dt,null)
        q.time+=dt
        f.seatPose.follow(f,seat,dt)
        f.update(dt,j*dt)
        if(j<96||age<.64||age>1.03||j%4)continue
        f.root.updateMatrixWorld(true)
        const near=f.portrait.eyes.find(e=>e.side===-sign)
        eye.set(0,0,-.0416).applyMatrix4(near.gaze.matrixWorld)
        gaze.set(ctx.x,ctx.y,ctx.z).sub(eye).normalize()
        if(f.extras.rims&&age>.83){
          // Allow a view of both pupils above the upper tortoiseshell rim.
          for(const {side,gaze:iris} of f.portrait.eyes){
            const pupil=new Vector3(0,0,-.0416).applyMatrix4(iris.matrixWorld)
            const line=new Vector3(ctx.x,ctx.y,ctx.z).sub(pupil).normalize()
            const lens=dot.set(side*.073,.043,-.206).applyMatrix4(f.extras.rims.matrixWorld).sub(pupil)
            const rise=lens.y-line.y*lens.dot(line)
            assert(rise<-.008, 'Glasses cover the eye at '+Math.round(rise*1000)+' mm')
          }
        }
        for(const i of points){
          const v=mesh.applyBoneTransform(i,dot.fromBufferAttribute(position,i)).applyMatrix4(mesh.matrixWorld).sub(eye)
          const z=v.dot(gaze)
          if(z>=0)gap=Math.min(gap,v.addScaledVector(gaze,-z).length())
        }
        checks++
      }
      if(gap<.021)covered.push([part.name,winter,sign,ahead,Math.round(gap*1000)])
      f.dispose()
    }
  }
  console.log(checks,'held gestures checked ·',covered)
  assert(checks>=64)
  assert.deepEqual(covered,[],'The sleeve hid the eye during a greeting')
}finally{await server.close()}
