import * as T from 'three'

/** Integrate area-weighted normals on a large indexed relief one batch
 * at a time. Adjacent batches accumulate into the same vertex array. */
export function* normals(g:T.BufferGeometry){
  const p=g.attributes.position.array,index=g.index!.array
  const n=new Float32Array(p.length)
  const batch=24576*3
  for(let first=0;first<index.length;first+=batch){
    const last=Math.min(first+batch,index.length)
    for(let i=first;i<last;i+=3){
      const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3
      const u=p[c]-p[b],v=p[c+1]-p[b+1],w=p[c+2]-p[b+2]
      const j=p[a]-p[b],k=p[a+1]-p[b+1],l=p[a+2]-p[b+2]
      const x=v*l-w*k,y=w*j-u*l,z=u*k-v*j
      n[a]+=x;n[a+1]+=y;n[a+2]+=z
      n[b]+=x;n[b+1]+=y;n[b+2]+=z
      n[c]+=x;n[c+1]+=y;n[c+2]+=z
    }
    yield
  }
  for(let i=0;i<n.length;i+=3){
    const x=n[i],y=n[i+1],z=n[i+2]
    const inv=1/(Math.sqrt(x*x+y*y+z*z)||1)
    n[i]=x*inv;n[i+1]=y*inv;n[i+2]=z*inv
  }
  g.setAttribute('normal',new T.BufferAttribute(n,3))
}

interface Tile {box:T.Box3;first:number;end:number}
interface Strip {part:T.Mesh;tiles:Tile[]}

/** The game, a wing mirror and the lake can all look in different
 * directions in a frame. Choose the relevant range of each row for the
 * camera that Three is currently visiting. All rows share vertex data. */
export function* strips(grid:T.BufferGeometry,material:T.Material,nx:number,name:string,distant=false){
  const field=new T.LOD()
  field.name=name
  const rows:Strip[]=[]
  const projection=new T.Matrix4()
  const frustum=new T.Frustum()
  field.update=camera=>{
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection.multiply(field.matrixWorld))
    // A distant peak is moved along the eye ray to stay within the far
    // plane. Its angular extent and the four side planes are unchanged.
    if(distant)frustum.planes[4].constant=Infinity
    for(const {tiles,part} of rows){
      let lo=Infinity,hi=0
      for(const tile of tiles){
        if(!frustum.intersectsBox(tile.box))continue
        lo=Math.min(lo,tile.first)
        hi=tile.end
      }
      part.visible=hi>0
      if(hi>0)part.geometry.setDrawRange(lo,hi-lo)
    }
  }
  const p=grid.attributes.position
  const source=grid.index!.array
  const width=nx-1,depth=p.count/nx-1
  const dz=Math.ceil(depth/(distant?12:8)),dx=Math.ceil(width/16)
  const vector=new T.Vector3()
  for(let row=0;row<depth;row+=dz){
    const bottom=Math.min(depth,row+dz)
    const index=new Uint32Array(width*(bottom-row)*6)
    const tiles:Tile[]=[]
    let end=0
    for(let col=0;col<width;col+=dx){
      const box=new T.Box3()
      const right=Math.min(width,col+dx),first=end
      for(let j=row;j<=bottom;j++){
        for(let i=col;i<=right;i++)box.expandByPoint(vector.fromBufferAttribute(p,j*nx+i))
        if(j===bottom)break
        const a=(j*width+col)*6,b=(j*width+right)*6
        index.set(source.subarray(a,b),end)
        end+=b-a
      }
      tiles.push({box:box.expandByScalar(.016),first,end})
    }
    const g=new T.BufferGeometry()
    for(const [key,attribute] of Object.entries(grid.attributes))g.setAttribute(key,attribute)
    g.setIndex(new T.BufferAttribute(index,1))
    const part=new T.Mesh(g,material)
    part.name=name
    part.frustumCulled=false
    part.receiveShadow=true
    if(distant)part.renderOrder=5
    rows.push({part,tiles})
    field.add(part)
    if(rows.length%4===0)yield
  }
  return field
}
