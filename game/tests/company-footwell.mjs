import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {deck,bench,housing}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const {BUS}=await server.ssrLoadModule('/src/bus/physics.ts')
  const {saloonLine}=await server.ssrLoadModule('/src/bus/runner.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const tickets=Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  const point=new Vector3(),worst={}
  const dt=1/30
  let samples=0
  for(const part of cast(tickets).values()){
    const {fig:f,performance:act}=tailor(part,!!process.env.COMPANY_WINTER)
    f.onboard=f.focus=true
    f.sit=f.sitTarget=1
    const mesh=f.meshes[0],{position,skinIndex,skinWeight}=mesh.geometry.attributes
    const bones=[]
    for(const leg of f.legs){
      for(const key of ['shoe','shin','thigh']){
        const bone=leg[key],index=mesh.skeleton.bones.indexOf(bone),vertices=[]
        for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===index&&skinWeight.getX(i)>.999)vertices.push(i)
        bones.push({bone,vertices,key})
      }
    }
    for(const [row,x] of [[0,-.49],[0,.49],[1,-.944],[1,.944],[1,-.503],[1,.503],[7,-.378],[8,-.378]]){
      const seat={x,y:deck,z:bench[row],taken:true,vip:row===1,narrow:row===0}
      f.root.position.set(x,deck,seat.z)
      f.seatPose=new SeatPose()
      f.seatSide=Math.sign(x)
      const q={x,y:1.78,z:seat.z,gesture:part.handover.hand,event:'idle',time:0}
      const context={position:'wheel'}
      const at=(type,value,key,j)=>{
        const k=type==='floor'?type:type+' '+row+' '+key
        if(worst[k]&&worst[k].gap<value)return
        worst[k]={gap:value,name:part.name,x,j,key,xyz:point.toArray().map(v=>Math.round(v*1000))}
      }
      for(let j=0;j<195;j++){
        if(j===41){q.event=context.event='flood';q.time=0;context.water=.163}
        if(j===92){q.event=context.event='boat';q.time=0}
        if(j===134){q.event=context.event='land';q.time=0;context.water=0}
        f.swayX=.093*Math.cos(j*.11)
        f.swayZ=-.097*Math.sin(j*.086)
        act.step(f,q,undefined,context,dt,j*dt,null)
        q.time+=dt
        f.seatPose.follow(f,seat,dt,0)
        f.update(dt,j*dt)
        if(j<18||j%6!==0)continue
        f.root.updateMatrixWorld(true)
        for(const {bone,vertices,key} of bones){
          for(const index of vertices){
            const {x,y,z}=point.fromBufferAttribute(position,index).applyMatrix4(bone.matrixWorld)
            if(y>1.13)continue
            if(key==='shoe'){
              const mat=z> -3.9&&z<5.069&&Math.abs(x-saloonLine(z))<.268
              at('floor',y-deck-(mat?.011:0),key,j)
            }
            const rear=z>0
            const dz=Math.abs(z-(rear?BUS.rear:BUS.front))
            if(dz>.817||Math.abs(x)<.467)continue
            let i=1
            while(i<housing.length-1&&y>housing[i][0])i++
            const [h1,d1,w1]=housing[i-1],[h2,d2,w2]=housing[i]
            const a=Math.max(0,Math.min(1,(y-h1)/(h2-h1)))
            const inside=rear?.602:w1+a*(w2-w1)
            at('wheel',Math.max(y-1.12,inside-Math.abs(x),dz-d1-a*(d2-d1)),key,j)
            samples++
          }
        }
      }
    }
    f.dispose()
  }
  console.log(samples,'footwell samples',Object.entries(worst).map(([k,v])=>k+' '+v.name+' '+Math.round(1000*v.gap)+'mm').join(' · '))
  if(process.env.COMPANY_DETAIL)console.log(worst)
  assert.ok(worst.floor.gap>-.003,'A shoe went through the deck')
  for(const [key,value] of Object.entries(worst))if(key!=='floor')assert.ok(value.gap>.001,'Through a wheel box '+key+' '+JSON.stringify(value))
}finally{await server.close()}
