import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import * as T from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  assert.ok(existsSync('src/borough/sash.ts'),'No common aperture for the paint, glass and masonry')
  const {sash,measureFaces,storeys,cornice}=await load('borough/sash')
  const {lots}=await load('borough/addresses')
  const {beyond}=await load('borough/horizon')
  // Evaluate all pixel centres on the original 16 painted cards. Negative
  // repeats occur in the courses below grade and along tilted side walls.
  let tests=0,glass=0
  for(let f=0;f<16;f++){
    const bays=f>11?4:3,breadth=f>11?.85:f%3===0?.75:.52
    for(let i=0;i<512;i++)for(let j=0;j<512;j++){
      const x=(i+.5)/512,y=(j+.5)/512
      const s=x*bays-Math.floor(x*bays),t=(y*3-Math.floor(y*3))*512/3
      const pane=Math.abs(s-.5)<breadth*.5&&t>=31&&t<31+97+(f%3)*8
      const hit=sash(f,x-3+(j%7),1-y-5+(i%11))
      if(pane!==hit)throw Error('Aperture mismatch at '+[f,i,j])
      if(pane)glass++
      tests++
    }
  }
  assert.ok(!sash(16,.5,.5)&&!sash(17,.5,.5)&&!sash(18,.5,.5))
  let bands=0
  for(const {roof:h,entry} of lots)for(let f=0;f<16;f++){
    if(entry.landmark)continue
    const floors=storeys(h,f)
    const cut=cornice(h,floors)
    for(const [low,high] of [[cut.lower-.133,cut.lower+.133],[cut.upper-.06,cut.upper+.06],
      [h-.366,h-.258],[h-.258,h-.016]]){
      if(h<=12&&low<h-.5)continue
      for(let j=0;j<=6;j++){
        const v=(low+(high-low)*j/6)*floors/(3*h)
        assert.ok(!sash(f,f>11?.375:.5,v),'Stone band across window at '+[entry.id,h,f,v])
      }
      bands++
    }
  }
  // Recover metres per repeat and correct local viewing directions on
  // every surveyed wall. A viewer looking from the right sees the right
  // jamb close up, independent of the bearing or width of the wall.
  const positions=[],texture=[],tiles=[]
  for(const {outline,roof} of lots){
    for(let j=0;j<outline.length;j++){
      const a=outline[j],b=outline[(j+1)%outline.length]
      const tile=j%16,bay=tile>11?4:3
      const n=Math.round(Math.hypot(b.x-a.x,b.z-a.z)/(tile>11?2.46:2.98))
      if(!n)continue
      const u=n/bay,v=Math.max(1,Math.round(roof/(tile>11?3:3.35)))/3
      positions.push(a.x,0,a.z,b.x,0,b.z,b.x,roof,b.z,a.x,roof,a.z)
      texture.push(0,0,u,0,u,v,0,v)
      tiles.push(tile,tile,tile,tile)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(texture,2))
  g.setAttribute('tile',new T.Uint8BufferAttribute(tiles,1))
  measureFaces(g)
  const scene=new T.Group(),material=new T.MeshLambertMaterial()
  scene.add(new T.Mesh(g,material))
  for(let j=-2;j<=32;j++)beyond(j,scene,material)
  let walls=0,bytes=0,peak=0
  for(const mesh of scene.children){
    const {position:p,tile,uv,course:q,house}=mesh.geometry.attributes
    assert.equal(house?.count,p.count,'No lighting plan')
    assert.equal(q?.count,p.count,'Missing scale on '+mesh.name)
    assert.equal(q.itemSize,4)
    assert.ok(q.array.BYTES_PER_ELEMENT<=2)
    if(mesh.material===material)assert.ok(tile.array.BYTES_PER_ELEMENT+house.array.BYTES_PER_ELEMENT<=3)
    bytes+=q.array.byteLength
    for(let i=0;i<p.count;i++){
      if(tile.getX(i)>=16)continue
      const dx=p.getX(i+1)-p.getX(i),dz=p.getZ(i+1)-p.getZ(i),h=p.getY(i+2)-p.getY(i)
      const w=Math.hypot(dx,dz)
      const sx=q.getX(i)*16,sy=q.getY(i)*16
      const u=uv.getX(i+1)-uv.getX(i),v=uv.getY(i+2)-uv.getY(i)
      const err=Math.max(Math.abs(u*sx/w-1),Math.abs(v*sy/h-1),Math.abs(dx/w-q.getZ(i)),Math.abs(dz/w-q.getW(i)))
      assert.ok(err<.001,'Bad frame on '+[mesh.name,i,u,v,w,h,sx,sy])
      peak=Math.max(peak,err)
      walls++
      i+=3
    }
  }
  assert.ok(walls>9200)
  console.log({tests,glass,bands,walls,bytes,peak})
}finally{await server.close()}
