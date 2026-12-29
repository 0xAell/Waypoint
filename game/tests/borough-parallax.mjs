import assert from 'node:assert/strict'
import {shift} from './through-harness.mjs'
await shift(async page=>{
  const result=await page.evaluate(async()=>{
    const {city,renderer,THREE:T}=waypoint
    const {measureFaces,head,units,breadth,drop}=await import('/src/borough/sash.ts')
    city.start(2,0,493)
    const {district}=city.street
    let material,walls=0,wrong=0,bytes=0
    const seen=new Set()
    district.scene.traverse(o=>{
      if(!o.isMesh||o.name==='Beyond the route'||o.material?.name!=='Sash lights')return
      material=o.material
      const {course,tile,house,normal:n}=o.geometry.attributes
      if(!course||!house)throw Error('No physical scale or lighting plan on '+o.name)
      bytes+=course.array.byteLength+house.array.byteLength+tile.array.byteLength
      for(let i=0;i<course.count;i++){
        if(tile.getX(i)>=16)continue
        seen.add(house.getX(i))
        const outward=n.getX(i)*course.getW(i)-n.getZ(i)*course.getZ(i)
        if(outward<.996)wrong++
        walls++
        i+=3
      }
    })
    const w=576,h=384,span=4.56,aspect=w/h
    const target=new T.WebGLRenderTarget(w,h)
    target.texture.colorSpace=T.SRGBColorSpace
    const old=renderer.getRenderTarget(),scene=new T.Scene()
    scene.add(new T.HemisphereLight('#ffffff','#ffffff',2.25))
    const plane=new T.BufferGeometry()
    plane.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
    plane.setIndex([0,1,2,0,2,3])
    const mesh=new T.Mesh(plane,material)
    mesh.frustumCulled=false
    scene.add(mesh)
    // Keep every point on the wall fixed in screen space. The reveal,
    // sash and scene behind the opening can shift as the observer moves.
    const eye=new T.PerspectiveCamera(64,aspect,.01,150)
    const capture=(x,d)=>{
      eye.position.set(x,0,d)
      eye.fov=2*Math.atan(span/(2*aspect*d))*180/Math.PI
      eye.updateProjectionMatrix()
      eye.projectionMatrix.elements[8]=-x*eye.projectionMatrix.elements[0]/d
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
      renderer.setRenderTarget(target)
      renderer.info.reset()
      renderer.render(scene,eye)
      if(renderer.info.render.calls!==1)throw Error('Extra render pass')
      const data=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,data)
      return data
    }
    const rows=[]
    for(let tile=0;tile<16;tile++){
      const width=tile<12?9:9.84,height=tile<12?10.05:9
      const centre=tile<12?.5:.375
      const row=1-(1/3+(head+drop(tile)/2)/512)
      const a=-width*centre,b=-height*row
      plane.setAttribute('position',new T.Float32BufferAttribute([
        a,b,0,a+width,b,0,a+width,b+height,0,a,b+height,0
      ],3))
      plane.setAttribute('color',new T.Float32BufferAttribute(Array(12).fill(.86),3))
      plane.setAttribute('tile',new T.Float32BufferAttribute(Array(4).fill(tile),1))
      plane.computeVertexNormals()
      measureFaces(plane)
      const paint=capture(-1.3,2),back=capture(1.3,2)
      const sx=width/units(tile)*breadth(tile)*.5,sy=height*drop(tile)/1024
      let glass=0,inside=0,fixed=0,outer=0
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const x=Math.abs(i+.5-w/2)*span/w,y=Math.abs(j+.5-h/2)*span/w
        const k=(j*w+i)*4
        const diff=Math.abs(paint[k]-back[k])+Math.abs(paint[k+1]-back[k+1])+Math.abs(paint[k+2]-back[k+2])
        if(x<sx-.012&&y<sy-.012){
          glass++
          if(diff>45)inside++
        }else if(x<sx+.2&&y>sy+.183){
          fixed++
          if(diff>24)outer++
        }
      }
      rows.push({tile,changed:inside/glass,masonry:outer/fixed})
    }
    renderer.setRenderTarget(old)
    target.dispose();plane.dispose()
    return {walls,wrong,bytes,rows,plans:seen.size}
  })
  assert.ok(result.walls>8000&&result.wrong===0,'Inward shadow normal on '+result.wrong+' walls')
  assert.ok(result.plans>1300,'Repeated window lighting on adjacent lots')
  for(const row of result.rows){
    assert.ok(row.changed>.11,'Painted window has no depth on tile '+JSON.stringify(row))
    assert.ok(row.masonry<.024,'Masonry moved with the glass on tile '+JSON.stringify(row))
  }
  console.log(result.walls,'outward wall normals and',result.plans,'plans at',result.bytes,'bytes. Moved pane area',
    Math.min(...result.rows.map(q=>q.changed)),Math.max(...result.rows.map(q=>q.changed)),
    'maximum masonry movement',Math.max(...result.rows.map(q=>q.masonry)))
})
