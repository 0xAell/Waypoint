import * as T from 'three'
import {atmosphere} from './horizon'
import {roadHeight,trace,trackWidth,type Circuit,type patrol} from './rover'
import type {Site} from './site'

const vertex=/*glsl*/`
  varying vec2 across;
  varying vec3 location;
  void main(){
    location=position;
    across=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(location,1.);
  }
`
const input=atmosphere+/*glsl*/`
  varying vec3 location;
  varying vec2 across;
  void coat(vec3 tint,float strength){
    float far=length(location-cameraPosition)*fogRate;
    gl_FragColor=vec4(tint,strength*exp(-far*far)*(1.-cloud));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function imprint(site:Site,fragment:string,level:number){
  const material=site.material(new T.ShaderMaterial({
    uniforms:site.u,transparent:true,depthWrite:false,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-level,polygonOffsetUnits:-level,
    vertexShader:vertex,fragmentShader:input+fragment,
  }))
  material.forceSinglePass=true
  return material
}

const grooves=/*glsl*/`
  void main(){
    vec4 grit=texture2D(field,location.xz*.211);
    float u=abs(across.x)+.29*(grit.g-.5);
    float meters=across.y;
    float span=meters/.16511;
    float rib=.5+.5*cos(6.283185*(span-.31*abs(across.x)));
    rib=mix(rib,.46,smoothstep(.16,.71,fwidth(span)));
    float lip=(1.-smoothstep(.045,.139,abs(u-.71)))*(1.-smoothstep(.18,.64,fwidth(u)));
    float rut=1.-smoothstep(.389,.741,u);
    float beam=1.-smoothstep(.38,.99,u);
    float mark=.127*beam+rut*(.14+.269*rib);
    float clean=.61+.41*grit.r+.2*grit.b;
    vec3 color=mix(vec3(.068,.025,.019),vec3(.473,.201,.079),lip);
    coat(color*(1.-.923*dark),(mark+.143*lip)*clean);
  }
`

const contact=/*glsl*/`
  void main(){
    vec2 p=across;
    vec2 q=vec2(abs(p.x)-1.158,abs(p.y));
    float row=min(q.y,abs(q.y-1.371));
    float track=1.-smoothstep(.146,.625,length(vec2(q.x,row*.748)));
    float hull=length(max(vec2(0.),abs(p)-vec2(.681,1.26)));
    float shade=.574*(1.-smoothstep(0.,1.162,hull))+.527*track;
    // A small pool under each headlamp is carried by the same surface.
    float left=abs(abs(p.x)-.629);
    float wash=length(vec2(left*.85,(p.y-3.76)*.384));
    float beam=(1.-smoothstep(.127,1.,wash))*smoothstep(1.53,2.75,p.y);
    float lamp=(.014+.418*dark)*beam;
    vec3 tint=mix(vec3(.026,.014,.023)*(1.-.92*dark),vec3(.373,.561,.617),min(1.,beam*1.14));
    coat(tint,min(.929,shade+lamp));
  }
`

// Follow the middle wheel of each side round its actual path, with
// room for the front and rear tires to swing wide on a curve.
function strip({q,height}:Circuit){
  const p:number[]=[],uv:number[]=[],faces:number[]=[]
  const n=Math.round(q.rz*19.64)
  for(const side of [-1,1]){
    let a=0,b=0,distance=0
    for(let i=0;i<=n;i++){
      const t=trace(q,i*2*Math.PI/n)
      const x=t.x+side*trackWidth*t.c,z=t.z-side*trackWidth*t.s
      if(i)distance+=Math.hypot(x-a,z-b)
      a=x;b=z
      for(const u of [-1,0,1]){
        const dx=x+t.c*u*.387,dz=z-t.s*u*.387
        const j=p.length/3
        p.push(dx,roadHeight(height,dx,dz)+.018,dz)
        uv.push(u,distance)
        if(i!==n&&u!==1)faces.push(j,j+3,j+1,j+1,j+3,j+4)
      }
    }
  }
  const grid=new T.BufferGeometry()
  grid.setAttribute('position',new T.Float32BufferAttribute(p,3))
  grid.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  grid.setIndex(faces)
  return grid
}

export function* ruts(site:Site,jobs:Circuit[]){
  const tracks=new T.Group()
  tracks.name='Rover tracks'
  const layer=imprint(site,grooves,1)
  site.root.add(tracks)
  for(const [j,plan] of jobs.entries()){
    const mesh=new T.Mesh(strip(plan),layer)
    mesh.name='Compacted regolith'
    mesh.renderOrder=-4
    tracks.add(mesh)
    const {x,z}=plan.q
    site.move.push(()=>{
      mesh.visible=(x-site.focus.x)**2+(z-site.focus.z)**2<(site.small?88:139)**2
    })
    if(j%4===3)yield
  }
}

/** The ground in this valley is not planar. Re-project a compact
 * contact grid onto both the dune triangles and exposed paving. */
export function contacts(site:Site,n:number){
  const nx=12,nz=20,per=(nx+1)*(nz+1)
  const p=new Float32Array(3*per*n)
  const uv=new Float32Array(2*per*n)
  const faces:number[]=[]
  for(let k=0;k<n;k++){
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const v=k*per+j*(nx+1)+i
      uv[v*2]=-2.63+i*5.26/nx
      uv[v*2+1]=-2.94+j*9.63/nz
      if(i<nx&&j<nz)faces.push(v,v+nx+1,v+1,v+1,v+nx+1,v+nx+2)
    }
  }
  const grid=new T.BufferGeometry()
  const points=new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage)
  grid.setAttribute('position',points)
  grid.setAttribute('uv',new T.BufferAttribute(uv,2))
  grid.setIndex(faces)
  const mesh=new T.Mesh(grid,imprint(site,contact,2))
  mesh.frustumCulled=false
  mesh.name='Rover contact'
  mesh.renderOrder=-3
  site.root.add(mesh)
  let count=0
  return {
    roll(v:ReturnType<typeof patrol>,plan:Circuit){
      if((site.focus.x-v.x)**2+(site.focus.z-v.z)**2>(site.small?62:114)**2)return
      const a=count++*per,c=Math.cos(v.yaw),s=Math.sin(v.yaw)
      for(let j=0;j<per;j++){
        const u=uv[j*2],w=uv[j*2+1]
        const x=v.x+u*c+w*s,z=v.z+w*c-u*s
        points.setXYZ(a+j,x,roadHeight(plan.height,x,z)+.032,z)
      }
    },
    finish(){
      mesh.visible=count>0
      points.clearUpdateRanges()
      points.addUpdateRange(0,3*count*per)
      points.needsUpdate=true
      grid.setDrawRange(0,count*nx*nz*6)
      count=0
    },
  }
}
