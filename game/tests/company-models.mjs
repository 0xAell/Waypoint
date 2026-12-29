import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {Box3,Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {commuter}=await server.ssrLoadModule('/src/passengers/commuter.ts')
  const {Rng}=await server.ssrLoadModule('/src/core/math.ts')
  const {tailor}=existsSync('src/company/wardrobe.ts')?await server.ssrLoadModule('/src/company/wardrobe.ts'):{tailor:part=>commuter(new Rng(part.look))}
  const line=Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  const people=[...cast(line).values()]
  let tris=0,shortest=3,tallest=0
  let gloves=0,neckwear=0,hats=0,winterTriangles=0
  const sewn=(f,bone)=>{
    const mesh=f.meshes[0],{skinIndex}=mesh.geometry.attributes
    const id=mesh.skeleton.bones.indexOf(bone)
    let n=0
    for(let i=0;i<skinIndex.count;i++)if(skinIndex.getX(i)===id)n++
    return n
  }
  const palm=f=>{
    const m=f.meshes[0],{color,skinIndex}=m.geometry.attributes
    const wrist=m.skeleton.bones.indexOf(f.sleeves[0].wrist)
    for(let j=0;j<skinIndex.count;j++)if(skinIndex.getX(j)===wrist)
      return [color.getX(j),color.getY(j),color.getZ(j)].join('/')
  }
  const distinct=new Set()
  for(const part of people){
    const {fig}=tailor(part)
    const model=fig.meshes[0]
    const g=model.geometry
    assert.equal(fig.meshes.length,1,part.name+' added draw calls')
    if(part.voice){
      const other=tailor({...part,look:part.look+712363}).fig
      const twin=other.meshes[0].geometry
      assert.ok(g.attributes.color.array.every((x,i)=>x===twin.attributes.color.array[i]),part.name+' changed clothes with a different fare')
      assert.ok(g.attributes.position.array.every((x,i)=>x===twin.attributes.position.array[i]),part.name+' changed face with a different fare')
      other.dispose()
    }
    assert.ok(g.index.count/3<52000,part.name+' exceeded the triangle budget')
    const cold=tailor(part,true).fig
    assert.equal(cold.meshes.length,1,'A winter accessory added a draw call')
    assert.ok(cold.meshes[0].geometry.index.count/3<52000,'Winter wardrobe exceeded the triangle budget')
    assert.deepEqual(cold.head.scale.toArray(),fig.head.scale.toArray(),'Winter changed the person')
    if(palm(cold)!==palm(fig))gloves++
    if(sewn(cold,cold.torso)>sewn(fig,fig.torso)+120)neckwear++
    if(sewn(cold,cold.head)>sewn(fig,fig.head)+80)hats++
    const warm=cold.meshes[0],points=warm.geometry.attributes.position
    winterTriangles+=warm.geometry.index.count/3
    const bounds=new Box3(),sample=new Vector3()
    cold.root.updateMatrixWorld(true)
    for(let i=0;i<points.count;i+=4){
      warm.applyBoneTransform(i,sample.fromBufferAttribute(points,i)).applyMatrix4(warm.matrixWorld)
      bounds.expandByPoint(sample)
    }
    assert.ok(bounds.max.y<=2.02&&bounds.max.x<.40&&bounds.min.x>-.40,part.name+' winter clothes left no space to board')
    cold.dispose()
    tris+=g.index.count/3
    const {position,skinWeight}=g.attributes
    const point=new Vector3(),box=new Box3()
    fig.root.updateMatrixWorld(true)
    for(let i=0;i<position.count;i++){
      const sum=skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i)
      assert.ok(Math.abs(sum-1)<1e-6,part.name+' has an unbound vertex')
      if(i%4===0){
        model.applyBoneTransform(i,point.fromBufferAttribute(position,i)).applyMatrix4(model.matrixWorld)
        box.expandByPoint(point)
      }
    }
    assert.ok(box.min.y>-.012&&box.max.y>=1.59&&box.max.y<=2.02,part.name+' standing height '+JSON.stringify(box))
    assert.ok(box.min.x>-.40&&box.max.x<.40,part.name+' too wide for the step')
    shortest=Math.min(shortest,box.max.y)
    tallest=Math.max(tallest,box.max.y)
    distinct.add([g.index.count,fig.head.scale.x.toFixed(3),fig.scale.toFixed(3)].join('/'))
    fig.dispose()
  }
  assert.equal(distinct.size,people.length)
  assert.equal(gloves,people.length,'A passenger left their winter gloves at home')
  assert.equal(neckwear,people.length,'A rider missed their winter scarf or coat lining')
  assert.ok(hats>=10,'No hats in the snow')
  console.log(neckwear,'collars ·',hats,'hats and ear warmers ·',Math.round(winterTriangles/people.length),'winter triangles')
  console.log('Individual silhouettes',distinct.size,'·',shortest.toFixed(2),'to',tallest.toFixed(2),'m tall ·',Math.round(tris/people.length),'triangles per single skinned draw')
} finally {await server.close()}
