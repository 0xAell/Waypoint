import assert from 'node:assert/strict'
import {Bone,Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {face,Portrait}=await server.ssrLoadModule('/src/passengers/portrait.ts')
  const {style}=await server.ssrLoadModule('/src/company/styles.ts')
  const {Sculpt}=await server.ssrLoadModule('/src/passengers/sculpt.ts')
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const castList=cast(Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true})))
  let wide=0,narrow=1,closed=-1,checks=0
  for(const part of castList.values()){
    const b=new Sculpt(),p=new Portrait()
    face(b,new Bone(),p,'local',style(part).skin)
    const vertices=bone=>{
      const id=b.bones.indexOf(bone),v=[]
      for(let i=0;i<b.binding.length;i+=4)if(b.binding[i]===id)v.push(new Vector3().fromArray(b.vertices,i/4*3))
      return v
    }
    // Read the real opening from both skinned lids, in socket space.
    // A relaxed face should leave some of the iris under the upper lid.
    for(const {top,bottom} of p.eyes){
      const up=vertices(top),down=vertices(bottom)
      const width=2*Math.max(...up.map(v=>v.x))
      const point=new Vector3()
      const edge=(points,bone,sign)=>{
        let y=1
        for(const v of points){
          if(Math.abs(v.x)>width*.082)continue
          point.copy(v).applyQuaternion(bone.quaternion)
          if(point.z<-width*.33)y=Math.min(y,point.y*sign)
        }
        assert.ok(y<1)
        return y
      }
      const gap=(pose={})=>{
        // The seed and time keep this measurement between automatic blinks.
        p.animate(0,.9,0,1,0,0,0,true,undefined,pose)
        return (edge(up,top,1)+edge(down,bottom,-1))/width
      }
      const rest=gap(),smile=gap({smile:.79}),surprise=gap({raise:1})
      const shut=gap({lids:1})
      assert.ok(rest>.24&&rest<.396,part.name+' resting lid opening '+rest)
      assert.ok(smile<rest-.025&&surprise>rest+.039,part.name+' lost the different expressions')
      assert.ok(shut<0,part.name+' leaves a gap during a blink')
      wide=Math.max(wide,rest)
      narrow=Math.min(narrow,rest)
      closed=Math.max(closed,shut)
      checks++
    }
  }
  assert.equal(checks,228)
  console.log(checks,'eyes · resting openings',narrow.toFixed(3),'to',wide.toFixed(3),'· blink overlap',(-closed).toFixed(3))
}finally{await server.close()}
