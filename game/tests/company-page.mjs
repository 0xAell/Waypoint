import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {deck,bench}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const tickets=Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  const dt=1/30,mark=new Vector3(),local=new Matrix4(),vec=new Vector3()
  let turned=0,touch=0,samples=0,reverse=0,peak=0,edge=0,gap=0,bending=0,cuts=0,inside=0
  let wrist=1
  for(const part of cast(tickets).values()){
    if(part.activity!=='reader')continue
    for(const side of [-1,1]){
      const {fig:f,performance:act}=tailor(part)
      const {leaf,item,corner}=f.extras
      const seat={x:.944*side,z:bench[2],y:deck,narrow:false,vip:true,taken:true}
      const q={x:seat.x,y:1.78,z:seat.z,gesture:part.handover.hand,event:'idle',time:0}
      f.sit=f.sitTarget=1
      f.onboard=f.focus=true
      f.root.position.set(seat.x,seat.y,seat.z)
      f.seatSide=side
      f.seatPose=new SeatPose()
      const context={position:'wheel'}
      const mesh=f.meshes[0],{position,skinIndex}=mesh.geometry.attributes
      const index=mesh.skeleton.bones.indexOf(f.sleeves[1].index)
      const page=mesh.skeleton.bones.indexOf(leaf)
      const arm=f.sleeves[1]
      const hand=[arm.wrist,arm.index,arm.fingers,arm.thumb].map(b=>mesh.skeleton.bones.indexOf(b))
      const cloth=[],paper=[],fingers=[]
      for(let i=0;i<position.count;i++){
        if(skinIndex.getY(i)===index)cloth.push(i)
        if(skinIndex.getX(i)===page)paper.push(i)
        if(hand.includes(skinIndex.getX(i)))fingers.push(i)
      }
      const cover=new Matrix4(),fold=new Matrix4()
      const past=new Map()
      let count=0,held=0,old=0,previousY=0,max=0
      for(let j=0;j<=1010;j++){
        const t=(24-f.seed*3.8)/part.tempo+j*dt
        act.step(f,q,undefined,context,dt,t,null)
        q.time+=dt
        f.swayX=.056*Math.cos(t*2.67)
        f.swayZ=.074*Math.sin(t*2.691)
        f.seatPose.share(side>0,side<0,dt)
        f.seatPose.follow(f,seat,dt)
        f.update(dt,t)
        f.root.updateMatrixWorld(true)
        const angle=-leaf.rotation.y
        // Ignore a sheet resetting inside the solid block of pages.
        if(angle<old-.001&&Math.max(leaf.position.z,previousY)>.008)reverse++
        old=angle
        previousY=leaf.position.z
        if(j<20)continue
        for(const bone of [item,...f.sleeves.flatMap(a=>[a.elbow,a.wrist])]){
          bone.getWorldPosition(vec)
          edge=Math.max(edge,Math.abs(vec.x))
          const last=past.get(bone)
          if(last)peak=Math.max(peak,vec.distanceTo(last)/dt)
          past.set(bone,vec.clone())
        }
        if(angle<.18)continue
        wrist=Math.min(wrist,vec.set(0,1,0).applyQuaternion(arm.wrist.quaternion).y)
        cover.copy(item.matrixWorld).invert().multiply(mesh.matrixWorld)
        if(corner)fold.copy(corner.matrixWorld).invert().multiply(mesh.matrixWorld)
        for(const i of fingers){
          const p=mesh.applyBoneTransform(i,vec.fromBufferAttribute(position,i))
          const sheet=mark.copy(p).applyMatrix4(fold)
          p.applyMatrix4(cover)
          const x=Math.abs(p.x)*.985+p.z*.17,z=p.z*.985-Math.abs(p.x)*.17
          if(x<.098&&Math.abs(p.y)<.082&&z<.007&&z>-.012)inside++
          // The free hand slides along the underside of the turning
          // sheet. Check all four fingers, including during release.
          if(sheet.x>.054&&sheet.x<.08&&Math.abs(sheet.y)<.077&&Math.abs(sheet.z)<.001)cuts++
        }
        if(angle<.419||angle>2.594)continue
        count++
        let distance=1
        local.copy(leaf.matrixWorld).invert().multiply(mesh.matrixWorld)
        for(const i of paper){
          const p=mesh.applyBoneTransform(i,vec.fromBufferAttribute(position,i)).applyMatrix4(local)
          bending=Math.max(bending,Math.abs(p.z))
          if(p.x<.079||p.y<-.052||p.y>.068)continue
          for(const k of cloth){
            mesh.applyBoneTransform(k,mark.fromBufferAttribute(position,k)).applyMatrix4(local)
            distance=Math.min(distance,mark.distanceTo(p))
          }
        }
        if(distance<.017)held++
        max=Math.max(max,distance)
      }
      if(process.env.COMPANY_DETAIL)console.log(part.name,side,held+'/'+count,'gap',Math.round(max*1000),'mm')
      gap=Math.max(gap,max)
      samples+=count
      touch+=held
      if(count>=10)turned++
      f.dispose()
    }
  }
  console.log(turned,'readers ·',touch+'/'+samples,'page contacts · gap',Math.round(gap*1000),'mm · reverse',reverse,'· bend',Math.round(bending*1000),'mm · peak',peak.toFixed(2),'m/s · cuts',cuts,'inside',inside)
  assert.equal(turned,30)
  assert.equal(reverse,0,'A reader kept turning the same page back')
  assert.ok(touch===samples,'The page turned by itself')
  assert.ok(bending>.009,'The page was stiff as a board')
  assert.ok(!cuts&&!inside,'A hand went through the printed page')
  assert.ok(wrist>.087,'A wrist folded back on the forearm')
  assert.ok(peak<5.5&&edge<1.14,'A hand escaped the seat')
}finally{await server.close()}
