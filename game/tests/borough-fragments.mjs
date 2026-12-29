import assert from 'node:assert/strict'
import {Group,Matrix4,Vector3} from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const {Fragments}=await server.ssrLoadModule('/src/borough/fragments.ts')
 const root=new Group(),spray=new Fragments(root)
 const hit={x:1.43,y:1.27,z:7.89,nx:.6,nz:-.8,floor:.16,spread:1.66,force:1,substance:'glass',seed:287}
 const bounds={left:-.41,right:.078,low:.99,high:1.442}
 spray.burst({...hit,bounds})
 const glass=root.getObjectByName('Fragments')
 assert.ok(glass.material.transparent&&!glass.material.depthWrite,'A glass shard is as opaque as a brick')
 const m=new Matrix4(),n=new Vector3()
 let higher=0,lower=0
 for(let j=0;j<glass.count;j++){
   glass.getMatrixAt(j,m)
   const a=m.elements
   const along=(a[12]-hit.x)*hit.nz-(a[14]-hit.z)*hit.nx
   assert.ok(along>bounds.left-.001&&along<bounds.right+.001&&a[13]>=bounds.low-.001&&a[13]<bounds.high+.001,
      'Moving shards escaped the original frame before impact')
   n.set(a[4],a[5],a[6]).normalize()
   assert.ok(Math.abs(n.x*hit.nx+n.z*hit.nz)>.87,'Shard did not start in the actual plane of the glass')
   if(a[13]>hit.y)higher++
   if(a[13]<hit.y)lower++
 }
 assert.ok(higher>8&&lower>8)
 const stone=root.getObjectByName('Broken fittings')
 const start=glass.count
 spray.burst({...hit,substance:'brick'})
 assert.equal(glass.count,start)
 assert.ok(stone.count>12&&stone.visible&&!stone.material.transparent)
 for(let i=0;i<12;i++)spray.burst({...hit,seed:i,substance:i%3?'glass':'metal'})
 const peak=glass.count+stone.count
 assert.ok(peak<=212)
 let touches=0
 for(let i=0;i<100;i++){
   spray.update(1/60)
   for(const layer of [glass,stone])for(let j=0;j<layer.count;j++){
     layer.getMatrixAt(j,m)
     const a=m.elements
     assert.ok(a.every(Number.isFinite))
     assert.ok(a[13]>=hit.floor-.001,'Fell through the paving')
     if(a[13]<hit.floor+.05)touches++
   }
 }
 assert.ok(touches>100)
 assert.ok(!glass.visible&&!stone.visible&&glass.count+stone.count===0)
 spray.burst(hit)
 spray.clear()
 assert.ok(root.children.every(p=>!p.visible))
 let disposed=0
 for(const o of root.children)for(const resource of [o.material,o.geometry])resource.addEventListener('dispose',()=>disposed++)
 spray.dispose()
 assert.equal(root.children.length,0)
 assert.equal(disposed,6)
 console.log(start,'transparent shards in the original plane, mixed debris bounded at',peak,',',touches,'close floor contacts')
}finally{await server.close()}
