import * as T from 'three'
import {halos} from '../air'
import {banks} from '../flora'
import {hoop,ring,rod,stem,surface,twig} from '../forms'
import {fireGlass} from '../glaze'
import {interludes} from '../interludes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {roll} from '../turns'
import {across,tau,tilt,up,type Pin,type Place,type V,type World} from '../world'

const iron=0x2d2230,steel=0x70505c,copper=0xab5447,crimson=0xb91027
const red=0xff162d,white=0xffe3cd
const closes=[67.3,69.3,71.4,73.5,75.8,77.7,79.8,81.9]
const opening=[15.391,18.717] as const,turnTime=1.379
const valve=(w:World,j:number)=>w.cue(closes[j],closes[j]+turnTime)
function fuel(w:World){
  let flow=0
  for(let j=0;j<8;j++)flow+=1-valve(w,j)
  return (.23+.77*w.cue(...opening))*flow*.125
}
const coals=(w:World)=>.217+.719*fuel(w)+.371*w.cue(82.91,89.13)*(1-w.cue(107.71,122.13))

/** Integrate heat through the volume behind the vessel. Ray length
 * comes from the box exit, so the flame narrows in profile. The noise
 * coordinates rise through the flame independently of the vehicle. */
function forge(w:World,pins:Pin[]){
  const level={value:0}
  w.play(w=>{level.value=fuel(w)})
  const fire=w.site.material(new T.ShaderMaterial({
    uniforms:{...w.brush,level},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:/*glsl*/`
      varying vec3 front,path,world;
      void main(){
        vec4 loc=instanceMatrix*vec4(position,1.);
        world=loc.xyz;
        front=position;
        mat3 axis=mat3(instanceMatrix);
        vec3 ratio=vec3(dot(axis[0],axis[0]),dot(axis[1],axis[1]),dot(axis[2],axis[2]));
        path=transpose(axis)*(world-cameraPosition)/ratio;
        gl_Position=projectionMatrix*viewMatrix*loc;
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec3 front,path,world;
      uniform float seconds,fogRate,level,pressure;
      uniform sampler2D field;
      void main(){
        vec3 d=normalize(path);
        vec3 advance=(.5-sign(d)*front)/max(abs(d),vec3(.00001));
        float lengthInside=min(min(advance.x,advance.y),advance.z);
        float reach=lengthInside/21.;
        vec3 stepSize=d*reach;
        vec3 p=front+.5*stepSize;
        vec3 heat=vec3(.0);
        float t=seconds;
        for(int i=0;i<21;i++){
          float y=p.y+.5;
          vec2 plane=vec2(p.x+.093*p.z,y);
          vec2 flow=plane*vec2(1.131,.411)+vec2(.017*t,-.171*t);
          vec3 wave=texture2D(field,flow).rgb;
          vec3 wisp=texture2D(field,flow*vec2(2.73,1.731)+wave.rg*.47-vec2(.19,.137)*t).rgb;
          float n=.671*wave.r+.131*wave.g+.198*wisp.r;
          float side=p.x+.13*(n-.5)+y*(.061*sin(t*3.13-7.*y)+.031*cos(2.11*t+13.*y));
          float r=length(vec2(side,p.z*.931));
          float head=smoothstep(0.,.19,y)*(1.-smoothstep(.71,1.,y));
          float burn=.5-.31*y+.23*head+.13*pressure-.11*(1.-level);
          float lick=.5+.5*cos(39.13*side+2.17*wave.r+1.917*sin(9.17*y-3.71*t));
          float fire=burn-r-n*.631+(.37-lick)*.191*smoothstep(.07,.71,y);
          float outer=smoothstep(.017,.097,fire);
          float core=smoothstep(.137,.359,fire);
          vec3 tone=mix(vec3(.931,.003,.009),vec3(1.41,.269,.057),core);
          tone+=vec3(.43,.51,.311)*smoothstep(.29,.417,fire);
          heat+=tone*outer*head*reach*1.917;
          p+=stepSize;
        }
        float m=fogRate*distance(cameraPosition,world);
        gl_FragColor=vec4(heat*exp(-m*m)*level,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  w.piece('Red flame',pins,b=>b.box(1,1,1,red,[0,0,0]),{
    far:169,reflect:false,cast:false,pigment:fire,motion:(_w,o)=>{
      const h=23.731*level.value**.591
      o.position.set(0,8.717+h*.5,-8.317)
      o.scale.set(29.91,h,8.319)
    }})
  halos(w,w.offset(pins,0,17.73,-4.91),red,53.19,41.17,.71,fuel)
}

function vessel(w:World,pins:Pin[]){
  const expansion=(w:World)=>1+.031*coals(w)*Math.sin(w.t*3.731)
  const pulse=fireGlass(w,crimson,0xff652d,w=>coals(w)*(1.39+.391*w.strength))
  const body=(u:number,v:number):V=>{
    const t=tau*u,f=Math.cos(v),s=Math.sin(t),c=Math.cos(t)
    const x=16*s*s*s
    const y=13*c-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)
    return [.531*f*x,.531*f*(2.91+y),3.171*Math.sin(v)]
  }
  w.piece('Heart reservoir',pins,(b,l)=>{
    surface(l,0xffffff,93,31,(u,v)=>body(u,(v-.5)*Math.PI))
    for(const a of [-.913,-.53,0,.53,.913]){
      stem(b,copper,t=>body(t,a),.173,93,6)
      for(let j=0;j<31;j++)b.ball(.193,iron,body(j/31,a),1,7)
    }
    for(let j=0;j<11;j++){
      const a=(j+.5)/11
      stem(b,iron,t=>body(a,(t-.5)*Math.PI),.091,27,5)
    }
    hoop(b,iron,0,0,3.171,1.731,1.731,.317)
    b.cyl(1.719,1.719,.517,iron,[0,0,3.137],up,23)
  },{far:183,pigment:pigment(w,'foil'),emission:pulse,motion:(w,o)=>{
    o.position.y=12.391
    o.scale.setScalar(expansion(w))
  }})
  w.piece('Pressure gauge',pins,(b,l)=>{
    l.cyl(1.479,1.479,.13,white,[0,12.391,3.73],up,29)
    for(let j=0;j<17;j++){
      const a=2.357*(j-8)/8
      b.box(.071,.317,.071,iron,[1.177*Math.sin(a),12.391+1.177*Math.cos(a),3.819],tilt(-a))
    }
    b.cyl(.173,.191,.317,copper,[0,12.391,3.931],up,9)
  },{far:153,emission:w.lens(w=>.53+.31*coals(w)),motion:(w,o)=>{
    const p=expansion(w)
    o.position.y=12.391*(1-p)
    o.scale.setScalar(p)
  }})
  w.piece('Gauge needle',pins,b=>{
    twig(b,crimson,[0,-.331,0],[0,1.137,0],.117,.031)
  },{far:153,motion:(w,o)=>{
    o.position.set(0,12.391,3.913*expansion(w))
    o.scale.setScalar(expansion(w))
    o.rotation.z=2.357-4.71*fuel(w)
  }})
  w.glow(w.offset(pins,0,8.717,6.91),red,29.717,w=>2.917*coals(w))
}

function works(w:World,pins:Pin[]){
  w.piece('Eight supply pipes',pins,(b,l)=>{
    b.box(31.71,3.137,15.71,iron,[0,.717,-2.37])
    b.box(31.93,.317,15.93,steel,[0,2.19,-2.39])
    b.cyl(2.97,3.217,4.317,copper,[0,3.17,-.31],undefined,21)
    for(const y of [2.97,3.739,4.519])ring(b,iron,0,y,-.31,3.191,3.191,.173)
    for(const s of [-1,1]){
      const x=s*12.917
      b.cyl(2.73,2.73,12.31,steel,[x,8.31,-3.713],undefined,21)
      for(let j=0;j<7;j++)ring(b,iron,x,2.717+j*1.917,-3.713,2.791,2.791,.139)
      ring(l,red,x,14.617,-3.713,2.791,2.791,.13)
      b.cyl(1.931,2.79,.731,iron,[x,14.817,-3.713],undefined,19)
      for(let i=0;i<4;i++){
        const x0=s*(5.917+i*2.517),y=8.917+i*1.919
        stem(b,copper,t=>[x0,2.317+(y-2.317)*t,3.37-4.39*t**2],.419,13,8)
        rod(b,[x0,y,-1.019],[x,y,-3.713],.419,copper)
        for(const h of [3.317,4.317,6.917])b.cyl(.49,.49,.217,iron,[x0,h,3.37-4.39*((h-2.317)/(y-2.317))**2],undefined,9)
        b.cyl(1.173,1.173,1.417,iron,[x0,5.71,3.31],up,13)
      }
      rod(b,[s*13.19,12.117,-4.17],[s*6.93,12.117,-.417],.719,steel)
      rod(b,[s*13.19,13.93,-4.17],[s*6.93,13.93,-.417],.319,iron)
    }
  },{far:191,pigment:pigment(w,'foil'),emission:w.lens(coals)})
  w.piece('Fuel wheels',pins.flatMap(p=>Array(8).fill(p)),(b,l)=>{
    hoop(b,crimson,0,0,0,1.131,1.131,.179)
    for(let j=0;j<5;j++){
      const a=j*tau/5
      twig(b,copper,[0,0,0],[1.137*Math.sin(a),1.137*Math.cos(a),0],.137,.091)
    }
    l.ball(.171,white,[0,1.137,.131],1,7,1.317)
    b.cyl(.391,.317,.691,steel,[0,0,.031],up,11)
  },{far:171,pigment:pigment(w,'foil'),emission:w.lens(coals),motion:(w,o,_f,i)=>{
    const j=i%8
    o.position.set((j%2?1:-1)*(5.917+Math.floor(j/2)*2.517),5.71,4.119)
    o.rotation.z=-Math.PI*valve(w,j)
  }})
}

/** Before any valve moves the inlet has already reached full speed.
 * This lets us subtract each closed eighth directly from the intake.
 * Integrating the flow gives an exact angle even on a backwards seek. */
function feedPump(w:World){
  const pins=interludes(w,p=>[14.913+1.117*Math.cos(p.phase),p.sign*(1.171+1.917*Math.sin(p.phase)),.111*Math.cos(p.phase)])
  const metal=pigment(w,'foil'),polished=0xffc481,silver=0xffe9c5
  const x=-2.31,y=1.791,z=.817,r=.741,length=2.651
  metal.emissive.setHex(0xaa4933)
  let angle=0
  w.play(w=>{
    const t=w.reduced?0:Math.min(w.seconds,closes[7]+turnTime)
    let distance=.23*t+.77*roll(t,...opening)
    for(const shut of closes)distance-=roll(t,shut,shut+turnTime)/8
    angle=2.177*distance
    metal.emissiveIntensity=.047+.191*coals(w)
  })
  w.piece('Feed pump',pins,b=>{
    b.box(8.537,.419,2.271,iron,[.337,.107,.317])
    b.box(8.691,.097,2.379,copper,[.337,.311,.317])
    for(const s of [-1,1]){
      rod(b,[x+.919*s,.313,-.331],[x,y,-.331],.181,steel,6)
      b.box(2.43,.177,.217,copper,[.261,y-.397,z+s*.293])
      b.box(.239,.995,.751,iron,[.307+s*.799,.837,z])
    }
    b.cyl(.317,.317,.93,iron,[x,y,-.163],up,12)
    b.box(2.13,.917,1.137,steel,[2.971,.783,z])
    b.cyl(.641,.641,2.591,crimson,[2.911,y,z],across,16)
    for(const h of [1.637,2.113,3.71,4.187]){
      b.cyl(.703,.703,.157,iron,[h,y,z],across,16)
      b.cyl(.721,.721,.053,polished,[h,y,z],across,16)
    }
    for(const h of [2.413,3.417]){
      b.cyl(.139,.139,.61,steel,[h,2.567,z],undefined,9)
      b.cyl(.211,.211,.111,polished,[h,2.553,z],undefined,9)
    }
    stem(b,copper,t=>[2.915-.502*Math.cos(Math.PI*t),2.867+.5*Math.sin(Math.PI*t),z],.133,13)
    rod(b,[2.413,y,-.413],[2.413,y,.419],.191,copper)
    b.cyl(.191,.191,1.857,copper,[2.413,.989,-.413],undefined,9)
    for(const h of [.47,1.637])b.cyl(.269,.269,.107,steel,[2.413,h,-.413],undefined,9)
  },{pigment:metal,cast:false})
  w.piece('Flywheel',pins,(b,l)=>{
    hoop(b,copper,0,0,0,1.241,1.241,.121,0,tau,1,28)
    for(let j=0;j<8;j++){
      const a=j*tau/8
      twig(b,j?crimson:polished,[0,0,0],[1.247*Math.cos(a),1.247*Math.sin(a),0],.154,.061,5)
    }
    b.cyl(.251,.251,.373,iron,[0,0,.023],up,12)
    b.cyl(.131,.131,.059,polished,[0,0,.21],up,9)
    b.cyl(.173,.173,.483,copper,[r,0,.221],up,9)
    // A short pale balance mark makes the last half turn readable.
    hoop(l,0xff9b51,0,0,.114,1.231,1.231,.052,0,tau,1,28)
    hoop(l,white,0,0,.127,1.097,1.097,.061,-.317,.634,1,6)
  },{pigment:metal,cast:false,emission:w.lens(w=>.197+.713*coals(w)),motion:(_w,o,f)=>{
    o.position.set(x,y,.411)
    o.rotation.z=f-angle
  }})
  const span=(a:number)=>Math.sqrt(length*length-(r*Math.sin(a))**2)
  w.piece('Pitman arm',pins,b=>{
    b.box(length,.217,.163,silver,[length*.5,0,0])
    b.box(length-.33,.073,.039,copper,[length*.5,0,.091])
    for(const h of [0,length]){
      b.cyl(.219,.219,.213,steel,[h,0,0],up,11)
      b.cyl(.109,.109,.081,polished,[h,0,.127],up,7)
    }
  },{pigment:metal,cast:false,motion:(_w,o,f)=>{
    const a=f-angle
    o.position.set(x+r*Math.cos(a),y+r*Math.sin(a),z)
    o.rotation.z=Math.atan2(-r*Math.sin(a),span(a))
  }})
  w.piece('Pump plunger',pins,b=>{
    b.box(.553,.083,.739,iron,[0,-.267,0])
    for(const s of [-1,1])b.box(.451,.537,.199,crimson,[0,0,s*.217])
    b.cyl(.129,.129,.731,polished,[0,0,0],up,9)
    b.cyl(.117,.117,2.7,silver,[1.35,0,0],across,9)
  },{pigment:metal,cast:false,motion:(_w,o,f)=>{
    const a=f-angle
    o.position.set(x+r*Math.cos(a)+span(a),y,z)
  }})
}

export const reservoir:Place={
  number:100,id:'ne-gori',name:'Red Reservoir',accent:'#ff2439',duration:126.293,
  description:'Eight red valves close one by one, cutting the fuel to a glass heart in a crimson refinery.',
  setting:{
    light:[[0x271423,0x813042,0x4b1f2a,0xff6247,.931,.191],[0x290410,0xee1b24,0x83101c,0xff200e,.917,.131],
      [0x070d1b,0x422038,0x251221,0x823b51,.997,.117]],ground:['basalt',0x130f18,0x431423],horizon:['works',0x1f0e16,0x5c161d],
    sky:'eclipse',disc:.119,air:'embers',lamps:'mast',wet:.871,haze:5.713,bearing:1.17,overcast:.71,changes:[.119,.159,.391,.661],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(36.371,p.sign*9.931,1,-.13,p.outer?.091:-.091))
    w.assembly(sites,173)
    forge(w,sites)
    vessel(w,sites)
    yield
    works(w,sites)
    w.piece('Small tanks',w.row((p,r)=>!p.feature()&&p.at(33.73,p.sign*7.31,r.range(.817,1.31),-.517)),(b,l)=>{
      b.cyl(7.137,7.13,9.917,steel,[0,4.31,0],undefined,23)
      b.cyl(5.93,7.319,1.17,iron,[0,9.817,0],undefined,23)
      for(const h of [1.73,5.317,9.11])ring(b,copper,0,h,0,7.219,7.219,.173)
      for(const x of [-.517,.517])rod(b,[x,0,7.371],[x,11.317,7.371],.093,iron)
      for(let j=0;j<19;j++)rod(b,[-.517,.391+j*.561,7.371],[.517,.391+j*.561,7.371],.071,iron)
      ring(l,red,0,10.53,0,5.971,5.971,.113)
    },{far:207,pigment:pigment(w,'foil'),emission:w.lens(coals)})
    w.piece('Pipe ends',banks(w,2),b=>{
      for(let j=0;j<3;j++)b.cyl(.391,.391,.391+.273*j,copper,[j-.93,.071,0],undefined,11)
    },{far:103})
    feedPump(w)
    mist(w,0xa31927,.531,w=>.19+.619*fuel(w))
    w.play(w=>{w.brush.sparks.value=.071+1.317*fuel(w)})
  },
}
