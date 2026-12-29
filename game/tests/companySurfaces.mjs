import {Vector3} from 'three'

export function bodyProfile(f,seat,name,width=86,height=140,scale=95,rear=false){
  const point=new Vector3()
  let outer={x:0},inner={x:1}
  const mesh=f.meshes[0]
  const {position,skinIndex}=mesh.geometry.attributes
  const keys=mesh.skeleton.bones.map(b=>{
    for(const a of f.sleeves){
      if(b===a.elbow)return 'forearm'
      if(b===a.upper)return 'sleeve'
      if(b===a.wrist)return 'palm'
    }
    for(const l of f.legs)if(b===l.thigh||b===l.shin||b===l.shoe)return 'leg'
    return b===f.torso?'coat':b===f.head?'head':'other'
  })
  const points=new Float64Array(position.count*3)
  const depth=new Float32Array(width*height)
  const kind=new Array(width*height)
  // Cast parallel rays across the gap between cushions. Interpolate
  // triangle surfaces at matching heights and depths on both bodies.
  const profile=(direction,plane,j)=>{
    f.root.updateMatrixWorld(true)
    const index=mesh.geometry.index.array
    depth.fill(-Infinity)
    for(let k=0;k<position.count;k++){
      const p=mesh.applyBoneTransform(k,point.fromBufferAttribute(position,k)).applyMatrix4(mesh.matrixWorld)
      const x=Math.abs(p.x)
      if(x>outer.x)outer={x,who:name,j,kind:keys[skinIndex.getX(k)]}
      if(!rear&&x<inner.x)inner={x,who:name,j,kind:keys[skinIndex.getX(k)]}
      points[3*k]=p.x*direction
      points[3*k+1]=(seat.z-p.z+.22)*scale
      points[3*k+2]=(p.y-.65)*scale
    }
    const min=plane*direction-.176
    for(let p=0;p<index.length;p+=3){
      const a=index[p]*3,b=index[p+1]*3,c=index[p+2]*3
      const ax=points[a],bx=points[b],cx=points[c]
      if(ax<min&&bx<min&&cx<min)continue
      const ay=points[a+1],by=points[b+1],cy=points[c+1]
      const az=points[a+2],bz=points[b+2],cz=points[c+2]
      const lowY=Math.max(0,Math.ceil(Math.min(ay,by,cy))),highY=Math.min(width-1,Math.max(ay,by,cy))
      const lowZ=Math.max(0,Math.ceil(Math.min(az,bz,cz))),highZ=Math.min(height-1,Math.max(az,bz,cz))
      const det=(by-ay)*(cz-az)-(cy-ay)*(bz-az)
      if(Math.abs(det)<.000001)continue
      for(let y=lowY;y<=highY;y++)for(let z=lowZ;z<=highZ;z++){
        const u=((y-ay)*(cz-az)-(cy-ay)*(z-az))/det
        const v=((by-ay)*(z-az)-(y-ay)*(bz-az))/det
        if(u<0||v<0||u+v>1)continue
        const x=ax+(bx-ax)*u+(cx-ax)*v,k=z*width+y
        if(x>depth[k]){
          depth[k]=x
          kind[k]=keys[skinIndex.getX(index[p])]
        }
      }
    }
  }
  return {profile,depth,kind,get outer(){return outer},get inner(){return inner}}
}
