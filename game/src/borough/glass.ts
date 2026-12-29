import * as T from 'three'
import type {Box} from '../world/colliders'
import {elevation} from '../manhattan/line'
import {lots,type Entry} from './addresses'
import {film} from './wetPane'

type Coach=Box&{y?:number}
type Panel={a:number;b:number;c:number;d:number;id:number;slot:number}
const reach=102
const bounds=lots.map(l=>{
  const x=l.outline.map(v=>v.x),z=l.outline.map(v=>v.z)
  return {left:Math.min(...x),right:Math.max(...x),top:Math.min(...z),bottom:Math.max(...z),y:elevation(l.z)}
})
function bearings(n:number){
  const a=[]
  for(let k=0;k<n;k++){
    const angle=Math.PI*((k+.5)/n-.5)
    a.push({x:Math.sin(angle),z:Math.cos(angle)})
  }
  return a
}
const fine=bearings(256),coarse=bearings(128)

// Build one local horizon for all the glass in an address. The first two
// rows store the actual wall segments and roof heights. The remaining rows
// index the nearest wall by bearing from points along the shop window.
// There is no second scene render, skybox asset or reflection readback.
function profile(e:Entry,compact:boolean){
  const rays=compact?coarse:fine
  const w=rays.length,n=Math.ceil(e.width/(compact?3.14:1.51))+1
  const data=new Float32Array(w*(n+2)*4)
  const hit:(Panel|undefined)[]=new Array(w*n)
  const extent=e.width*.5+reach
  for(const l of lots){
    const {id,outline}=l
    const box=bounds[id]
    if(id===e.id||box.bottom<e.z-extent||box.top>e.z+extent||box.right<e.x-extent||box.left>e.x+extent)continue
    for(let j=0;j<outline.length;j++){
      const p=outline[j],q=outline[(j+1)%outline.length]
      const ax=p.x-e.x,az=p.z-e.z,bx=q.x-e.x,bz=q.z-e.z
      let a=ax*e.nz-az*e.nx,b=ax*e.nx+az*e.nz
      let c=bx*e.nz-bz*e.nx,d=bx*e.nx+bz*e.nz
      if(Math.max(b,d)<.381||Math.min(b,d)>reach)continue
      if(b<.381){a+=(c-a)*(.381-b)/(d-b);b=.381}
      if(d<.381){c+=(a-c)*(.381-d)/(b-d);d=.381}
      const dx=c-a,dz=d-b
      let face:Panel|undefined
      for(let i=0;i<n;i++){
        const x=e.width*(i/(n-1)-.5)
        const cross=(a-x)*dz-b*dx
        if(cross>=0)continue
        const from=Math.ceil(w*(.5+Math.atan2(a-x,b)/Math.PI)-.5)
        const to=Math.floor(w*(.5+Math.atan2(c-x,d)/Math.PI)-.5)
        for(let k=from;k<=to;k++){
          const ray=rays[k],h=i*w+k
          const depth=cross/(ray.x*dz-ray.z*dx)
          const key=4*(h+2*w)
          if(depth>=reach||depth<=0||hit[h]&&data[key+1]<=depth)continue
          hit[h]=face??={a,b,c,d,id,slot:0}
          data[key+1]=depth
        }
      }
    }
  }
  let next=1
  for(let i=0;i<hit.length;i++){
    const face=hit[i]
    if(!face)continue
    if(!face.slot){
      if(next>=w)continue
      face.slot=next++
      const {a,b,c,d,id}=face,l=lots[id]
      const y=bounds[id].y-e.y
      data.set([a,b,c,d],4*face.slot)
      data.set([y,y+l.roof,id+1,l.year],4*(w+face.slot))
    }
    data[4*(i+2*w)]=face.slot
  }
  const map=new T.DataTexture(data,w,n+2,T.RGBAFormat,T.FloatType)
  map.name=e.name+' · reflected street'
  map.needsUpdate=true
  return map
}

export function reflectCoach(glass:T.ShaderMaterial,bus:Coach){
  glass.uniforms.coach.value.set(bus.x,bus.y??elevation(bus.z),bus.z,0)
  glass.uniforms.axles.value.set(bus.hx,bus.hz,Math.sin(bus.yaw),Math.cos(bus.yaw))
}
export function glazing(e:Entry,night:number,bus:Coach,compact:boolean,climate=new T.Vector3()){
  const skyline=profile(e,compact)
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:windowVertex,fragmentShader:windowFragment,
    uniforms:{
      dark:{value:night},skyline:{value:skyline},streetFloor:{value:elevation(e.z)+.045-e.y},
      front:{value:new T.Vector4(e.x,e.y,e.z,e.width)},axis:{value:new T.Vector2(e.nx,e.nz)},
      coach:{value:new T.Vector4()},axles:{value:new T.Vector4()},climate:{value:climate}
    }
  })
  reflectCoach(material,bus)
  material.addEventListener('dispose',()=>skyline.dispose())
  return material
}

const windowVertex=`
  centroid varying vec3 panePoint,paneNormal;
  centroid varying vec4 localPane;
  void main(){
    panePoint=(modelMatrix*vec4(position,1.)).xyz;
    paneNormal=mat3(modelMatrix)*normal;
    localPane=vec4(position.xy,abs(position.xy));
    gl_Position=projectionMatrix*viewMatrix*vec4(panePoint,1.);
  }`

const windowFragment=`
  centroid varying vec3 panePoint,paneNormal;
  centroid varying vec4 localPane;
  uniform vec3 climate;
  uniform float dark,streetFloor;
  uniform sampler2D skyline;
  uniform vec4 front,coach,axles;
  uniform vec2 axis;

  float seed(vec2 v){
    vec3 p=fract(v.xyx*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  ${film}
  vec3 skyColor(float y){
    vec3 day=mix(vec3(.874,.984,1.11),vec3(.383,.628,.927),smoothstep(-.038,.74,y));
    return mix(day,vec3(.032,.073,.147),dark);
  }
  vec2 scan(vec2 ray,int row,int width){
    float x=clamp(.5+atan(ray.x,ray.y)*.318309886,0.,.99999);
    return texelFetch(skyline,ivec2(int(x*float(width)),row),0).xy;
  }
  vec3 neighborhood(vec3 R,vec3 point,out float distanceToWall){
    distanceToWall=119.;
    vec2 tangent=vec2(axis.y,-axis.x);
    vec2 heading=vec2(dot(R.xz,tangent),dot(R.xz,axis));
    float spread=max(.0001,length(heading));
    vec2 ray=heading/spread;
    float u=point.x-point.z*ray.x/max(.036,ray.y);
    float y=point.y-point.z*R.y/max(.036,heading.y);
    float grade=R.y/spread;
    vec3 color=skyColor(R.y);
    ivec2 size=textureSize(skyline,0);
    float count=float(size.y-3);
    float row=floor(clamp(u/front.w+.5,0.,1.)*count+.5);
    float offset=u-(row/count-.5)*front.w;
    vec2 cell=scan(ray,int(row)+2,size.x);
    if(cell.x>0.){
      // Correct the bearing for movement between neighboring viewpoints,
      // then solve against the selected wall in metres.
      cell=scan(ray+vec2(offset/max(.5,cell.y),0.),int(row)+2,size.x);
      int id=int(cell.x);
      vec4 wall=texelFetch(skyline,ivec2(id,0),0);
      vec4 span=texelFetch(skyline,ivec2(id,1),0);
      vec2 a=wall.xy-vec2(u,0.),edge=wall.zw-wall.xy;
      float den=ray.x*edge.y-ray.y*edge.x;
      float travel=(a.x*edge.y-a.y*edge.x)/min(-.00001,den);
      float h=y+grade*travel;
      if(id>0&&den<-.00001&&travel>0.&&travel<102.&&h>span.x-.06&&h<span.y){
        distanceToWall=travel/spread;
        float offset=dot(travel*ray-a,edge)/max(.01,length(edge));
        float shift=seed(vec2(span.z,span.w));
        float recent=step(1969.,span.w);
        vec2 meters=mix(vec2(2.98,3.35),vec2(2.46,3.),recent);
        vec2 window=vec2(offset,h-span.x)/meters;
        vec2 f=abs(fract(window)-.5);
        float fuzz=clamp(travel*.00141,.023,.136);
        float gap=mix(.288+.06*shift,.412,recent);
        float opening=(1.-smoothstep(gap-fuzz,gap+fuzz,f.x))*(1.-smoothstep(.313-fuzz,.313+fuzz,f.y));
        float bars=smoothstep(.002,.048,f.x)*smoothstep(.002,.035,f.y);
        float indoor=seed(floor(window)+span.z);
        vec3 stone=mix(vec3(.273,.112,.083),vec3(.571,.455,.323),shift);
        stone=mix(stone,vec3(.364,.417,.431),recent*.773);
        stone*=.576+.424*smoothstep(0.,8.,h-span.x);
        vec3 face=mix(stone,vec3(.041,.074,.104),opening*(.762+.238*bars));
        face*=1.-dark*.841;
        float lit=smoothstep(.757,.885,indoor)*opening*bars;
        face+=vec3(1.4,.784,.334)*lit*dark;
        color=mix(face,color,clamp(.044+travel*.00257,0.,.47));
      }
    }
    // A strip of park is visible opposite Fifth. Its soft horizon avoids
    // reflecting bare sky down to the curb between the museum wings.
    if(panePoint.x>0.&&R.x<-.02){
      float grove=(-17.2-panePoint.x)/R.x;
      float z=panePoint.z+R.z*grove;
      float H=9.2+2.84*sin(z*.353)+1.48*sin(z*.944)+.786*sin(z*2.114);
      float height=point.y+grove*R.y;
      if(grove<distanceToWall&&z<0.&&z>-3050.&&height<H){
        vec3 leaves=mix(vec3(.073,.137,.089),vec3(.174,.232,.102),height/H);
        color=mix(color,leaves*(1.-.864*dark),.763);
        distanceToWall=grove;
      }
    }
    if(R.y<-.0001){
      float road=(streetFloor-point.y)/R.y;
      if(road>0.&&road<distanceToWall){
        vec2 p=panePoint.xz+road*R.xz;
        float curb=min(abs(p.x-.9)-7.,abs(p.x-155.7)-8.);
        vec3 walk=mix(vec3(.083,.096,.122),vec3(.344,.322,.286),smoothstep(-.06,.15,curb));
        float wet=smoothstep(-.834,-.002,R.y);
        color=(walk+.136*wet)*(1.-.77*dark);
        distanceToWall=road;
      }
    }
    return color;
  }

  // A box intersection places the coach at its actual pose. Use its axle
  // spacing, livery bands and door openings in the softened reflection.
  bool waitingCoach(vec3 R,float distanceToWall,inout vec3 image){
    vec3 q=panePoint-coach.xyz;
    if(dot(q,q)>2304.)return false;
    vec2 X=vec2(axles.w,-axles.z),Z=axles.zw;
    vec3 eye=vec3(dot(X,q.xz),q.y,dot(Z,q.xz));
    vec3 d=vec3(dot(X,R.xz),R.y,dot(Z,R.xz));
    vec3 inv=mix(vec3(-1.),vec3(1.),step(vec3(0.),d))/max(vec3(.00001),abs(d));
    vec3 a=(vec3(-axles.x,.037,-axles.y)-eye)*inv;
    vec3 b=(vec3(axles.x,3.08,axles.y)-eye)*inv;
    vec3 near=min(a,b),far=max(a,b);
    float first=max(near.x,max(near.y,near.z));
    if(first<.026||first>min(distanceToWall,min(far.x,min(far.y,far.z))))return false;
    vec3 p=eye+d*first;
    bool side=abs(p.x)>axles.x-.025;
    float axle=length(vec2(p.z-(p.z<0.?-3.:2.95),p.y-.48));
    if(p.y<.313&&(!side||axle>.46))return false;
    vec3 skin=mix(vec3(.424,.048,.029),vec3(.89,.803,.643),smoothstep(1.11,1.137,p.y));
    vec3 nickel=vec3(.823,.563,.216);
    vec3 window=mix(vec3(.047,.084,.136),vec3(.144,.192,.253),clamp(p.y-1.31,0.,1.));
    if(abs(p.y-1.056)<.026||abs(p.y-2.443)<.021)skin=nickel;
    if(side){
      float divider=abs(fract((p.z+.741)/1.48)-.5);
      bool door=p.x>0.&&(abs(p.z)<.698||abs(p.z+4.44)<.627);
      if(door&&p.y<2.472){
        float leaf=abs(p.z+(p.z<-2.?4.44:0.));
        skin=abs(p.y-1.23)<.044?nickel:leaf<.053?vec3(.025,.031,.042):window*.443;
      }else if(p.y>1.301&&p.y<2.378&&divider>.061){
        skin=abs(p.y-2.15)<.037?nickel:window;
      }
      if(axle<.51){
        skin=vec3(.022,.026,.041);
        if(axle<.282)skin=axle<.143?vec3(.192,.171,.149):vec3(.49,.438,.402);
        if(abs(axle-.42)<.028)skin=vec3(.127,.119,.113);
      }
    }else{
      if(p.y>1.29&&p.y<2.394&&abs(p.x)<1.067)skin=window;
      if(abs(p.x)>.822&&abs(p.y-.872)<.131)skin=p.z<0.?vec3(1.47,1.23,.89):vec3(.97,.099,.024);
    }
    image=skin*(1.-dark*.628);
    return true;
  }

  void main(){
    vec3 N=normalize(paneNormal),dir=normalize(panePoint-cameraPosition);
    vec3 R=reflect(dir,N);
    float incidence=clamp(abs(dot(N,dir)),0.,1.);
    float grazing=pow(1.-incidence,3.26);
    vec3 delta=panePoint-front.xyz;
    vec3 point=vec3(dot(delta.xz,vec2(axis.y,-axis.x)),delta.y,dot(delta.xz,axis));
    vec3 color=skyColor(R.y);
    float alpha=.042+.143*grazing;
    if(gl_FrontFacing&&point.z>-.173&&dot(N.xz,axis)>.989&&dot(R.xz,axis)>.003){
      float depth;
      color=neighborhood(R,point,depth);
      bool coachVisible=waitingCoach(R,depth,color);
      float streak=sin(24.73*point.x+point.y*.72)+sin(81.134*point.x);
      color+=vec3(.023,.031,.036)*(.73+.143*streak);
      alpha=(.112+.462*grazing+.117*(1.-incidence))*(1.-.261*dark);
      if(coachVisible)alpha+=.073;
    }else{
      color=mix(color,vec3(.161,.207,.228),.61);
      alpha*=gl_FrontFacing?.91:.713;
    }
    if(climate.x+climate.y>0.){
      vec2 pixel=fwidth(localPane.xy);
      float fade=1.-smoothstep(3.2,9.6,length(cameraPosition-panePoint));
      // Interior display cases use this material too. Only the outer
      // windows and the two sliding leaves are exposed to the weather.
      if(fade>0.&&point.z>-.146&&point.z<.012&&dot(N.xz,axis)>.989){
        vec2 glass=localPane.xy+vec2(sign(point.x)*3.732,step(-.021,point.z)*2.92);
        if(climate.x>0.)rain(glass,fade,max(pixel.x,pixel.y),color,alpha);
        if(climate.y>0.)frost(glass,fade,color,alpha);
      }
    }
    gl_FragColor=vec4(max(vec3(0.),color),alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
