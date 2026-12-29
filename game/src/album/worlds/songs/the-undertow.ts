import * as T from 'three'
import {banks} from '../flora'
import {boulder,ring,stem,surface,twig} from '../forms'
import {interludes} from '../interludes'
import {pigment} from '../pigment'
import {mist} from '../mist'
import {shingle} from '../shore'
import {tau,type Pin,type Place,type V,type World} from '../world'

const blue=0x0f263b,teal=0x295970,foam=0xcce5e3
const edge=22.737,twist=14.93,pace=.913
const tide=(w:World)=>.071+.131*w.cue(19.31,31.43)*(1-w.cue(50.93,58.61))+
  .817*w.cue(51.17,62.73)*(1-w.cue(73.91,96.83))+.931*w.cue(109.113,117.391)*(1-w.cue(156.71,183.83))

const seaTime=(w:World)=>w.t-Math.max(0,Math.min(3.93,w.t-42.97))

function dory(w:World){
  const pins=interludes(w,p=>[18.21+.84*Math.cos(p.phase),p.sign*1.9,.113*Math.sin(p.phase)])
  const timber=pigment(w,'wood'),paint=w.lens(()=>.56)
  // Cool light off the rising sea catches the wet boards and post.
  w.play(w=>timber.emissive.setHex(0x164259).multiplyScalar(.31+.337*tide(w)))
  const ochre=0xdf824a,rail=0xb5dfd4,cedar=0x865447
  const post=new T.Vector3(6.34,1.83,0),eye=new T.Vector3(3.69,1.27,0),length=2.74
  w.piece('Tide gauge',pins,b=>{
    b.cyl(.193,.241,3.46,0x4f636b,[6.52,.84,0],undefined,9)
    b.cyl(.222,.219,.311,ochre,[6.52,2.39,0],undefined,9,1.57)
    b.cyl(.231,.218,.076,foam,[6.52,2.573,0],undefined,9,1.83)
    for(let j=0;j<8;j++){
      const long=j%4===0
      b.box(long?.32:.163,.062,.051,foam,[long?6.52:6.447,.29+j*.177,.21],undefined,2.13)
    }
    for(const y of [1.78,1.858])ring(b,0xcdb98e,6.52,y,0,.213,.213,.043,1.37,10)
  },{cast:false,pigment:timber})

  // The pin through the bow follows the roll and pitch. Solve the
  // remaining horizontal distance so the rope never stretches or slips.
  const bow=new T.Vector3(),line=new T.Vector3(),toward=new T.Vector3(-1,0,0)
  function swing(w:World,o:T.Object3D,f:number){
    const t=seaTime(w),swell=w.reduced?0:.63+.37*tide(w),a=1.31*t+f
    o.rotation.set(.081*swell*Math.sin(1.59*t+f),.093*swell*Math.sin(.63*t+f),
      .059*swell*Math.sin(a),'YXZ')
    bow.copy(eye).applyQuaternion(o.quaternion)
    const dy=bow.y+.157*swell*Math.sin(a+.92)-post.y
    const dz=.31*swell*Math.sin(.79*t+f)
    line.set(-Math.sqrt(length*length-dy*dy-dz*dz),dy,dz)
    o.position.copy(post).add(line).sub(bow)
  }
  w.piece('Taut painter',pins,(_,l)=>{
    twig(l,0xc9bd9b,[0,0,0],[-length,0,0],.034,.034,6)
    for(const x of [.16,2.57])twig(l,ochre,[-x,0,0],[-x-.11,0,0],.061,.061,7)
  },{cast:false,emission:paint,motion:(w,o,f)=>{
    swing(w,o,f)
    o.position.copy(post)
    o.quaternion.setFromUnitVectors(toward,line.normalize())
  }})

  w.piece('Empty dory',pins,(b,l)=>{
    // Low stern with a squared transom, a high bow and curved strakes.
    function hull(t:number,v:number,s:number):V{
      const r=2*t-1
      return [r*(3.03+.52*v)+.14*v,
        -.78+1.57*v+(.43*r*r+.17*Math.max(0,r)**3)*(.71+.29*v),
        s*(.57+.59*v)*(.81*(1-r*r)+.239*(1-r))]
    }
    for(const s of [-1,1]){
      const boards=[blue,0x307a82,0x77b6b5,0x276075,0x4a8e92]
      for(let j=0;j<5;j++){
        surface(b,boards[j],14,2,(t,v)=>{
          const p=hull(t,(j+v)/5,s)
          p[2]+=.024*s*Math.sin(Math.PI*v)*Math.sin(Math.PI*t)
          return p
        },2.11)
      }
      stem(l,rail,t=>hull(t,1,s),.056,16,5)
      stem(b,ochre,t=>hull(t,.884,s),.039,14,5,2.71)
      for(const t of [.22,.49,.73]){
        const a=hull(t,.96,s),c=hull(t,.32,s)
        twig(b,cedar,c,a,.05,.066,5)
      }
    }
    surface(b,cedar,1,5,(u,v)=>hull(0,v,2*u-1))
    surface(b,teal,14,1,(u,v)=>hull(u,0,2*v-1))
    twig(b,ochre,hull(1,0,0),[3.697,1.45,0],.117,.103,7,1.94)
    for(const t of [.24,.51,.73]){
      const [x,y,z]=hull(t,.93,1)
      b.box(.373,.087,2*z+.07,0xb37c5b,[x,y,0])
      if(t!==.51)twig(b,teal,[x,y,.65],[x,1.129,.65],.067,.055,5)
    }
    // A single ash oar left along the near rail.
    twig(b,0xf1c283,[-2.32,1.15,.63],[2.09,1.12,.659],.055,.06,7,1.63)
    b.box(.231,.131,.133,cedar,[2.09,1.12,.659])
    surface(b,ochre,6,7,(u,v)=>{
      const r=.023+.14*Math.sin(Math.PI*u)**.6
      return [-2.89+.94*u,1.151+.052*Math.cos(tau*v),.63+r*Math.sin(tau*v)]
    },1.83)
  },{motion:swing,cast:false,pigment:timber,emission:paint})
}

function waves(w:World,pins:Pin[]){
  const water={value:new T.Vector2()}
  w.play(w=>water.value.set(seaTime(w),tide(w)))
  const mat=w.site.material(new T.ShaderMaterial({
    uniforms:{...w.brush,water},side:T.DoubleSide,
    vertexShader:/*glsl*/`
      varying vec3 world;
      varying vec2 plane;
      varying float crest,level,ring;
      uniform vec2 water;
      void main(){
        float q=length(position.xz)/${edge};
        float a=atan(position.x,position.z);
        float c=water.y;
        float t=water.x;
        ring=q;
        float phase=2.*a-${twist}*q+${pace}*t;
        float wind=.5-.5*cos(a);
        float curve=pow(max(0.,sin(3.141593*q)),.81);
        crest=exp(2.137*(cos(phase)-1.));
        float sweep=.13+.87*wind*wind;
        float ripple=.39*sin(9.*a-34.7*q+1.79*t)+.237*cos(13.*a+21.3*q-1.13*t);
        level=curve*(.53+c*(.813+sweep*16.73*(.33+.67*crest)+ripple))-.31;
        float radius=${edge}*q-1.137*c*curve*sin(phase);
        vec3 shift=vec3(radius*sin(a),level,radius*cos(a));
        plane=shift.xz;
        vec4 p=instanceMatrix*vec4(shift,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec3 world;
      varying vec2 plane;
      varying float crest,level,ring;
      uniform vec2 water;
      uniform vec3 highSky,skyline,solar,glowTint,fogTone;
      uniform float fogRate;
      uniform sampler2D field;
      void main(){
        float q=length(plane)/${edge};
        float t=water.x;
        float a=atan(plane.x,plane.y);
        vec2 uv=vec2(q*2.73,sin(a+.39*t)+.27*level);
        vec2 curl=vec2(sin(a+.219*t),cos(a+.219*t))*q;
        vec3 stroke=texture2D(field,curl*1.37+.041*level).rgb;
        vec3 lines=texture2D(field,uv+stroke.rg*.171-vec2(.09*t,.117*t)).rgb;
        vec3 fine=texture2D(field,curl*6.19+lines.gb*.171).rgb;
        float grain=.41*stroke.r+.397*lines.g+.193*fine.b;
        vec3 eye=normalize(cameraPosition-world);
        vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
        if(dot(normal,eye)<0.)normal=-normal;
        normal=normalize(normal+(fine-.5)*.173+(lines-.5)*.193);
        vec3 ray=reflect(-eye,normal);
        float fresnel=.079+.73*pow(1.-clamp(dot(normal,eye),0.,1.),3.);
        float moon=pow(clamp(dot(ray,solar),0.,1.),71.);
        vec3 sky=mix(skyline,highSky,smoothstep(.017,.71,ray.y));
        float lip=smoothstep(.23,.89,crest);
        float phase=2.*a-${twist}*ring+${pace}*t;
        float seam=.5+.5*cos(phase*3.+lines.g*4.317-.39*t);
        float lace=smoothstep(.53,.719,grain*.61+.239*seam+.291*lip);
        float inlet=smoothstep(.09,.37,q);
        float head=smoothstep(.19,.93,water.y)*smoothstep(.31,6.17,level);
        vec3 deep=vec3(.003,.017,.037);
        vec3 jade=vec3(.019,.19,.21);
        vec3 base=mix(deep,jade,inlet*(.71*crest+.29*lines.r)*(.31+.91*head));
        vec3 body=mix(base,sky,fresnel*.419)+glowTint*moon*.731;
        float froth=lace*(.31+.691*lip)*(.19+.81*head);
        float white=smoothstep(.789,.91,crest)*smoothstep(.29,.61,grain)*.591*head;
        vec3 colour=mix(body,vec3(.639,.873,.917),clamp(froth+white,0.,.97));
        float mist=fogRate*distance(cameraPosition,world);
        gl_FragColor=vec4(mix(fogTone,colour,exp(-mist*mist)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  w.piece('Twin spiral breakers',pins,b=>{
    // Keep the inner hole under a metre. The ambient sea fills the
    // trough and closes the join beneath the curling outer skirt.
    surface(b,teal,163,71,(u,v)=>{
      const r=.119+(edge-.119)*v,a=tau*u
      return [r*Math.sin(a),17.13*Math.sin(Math.PI*v),r*Math.cos(a)]
    })
  },{far:183,cast:false,pigment:mat})
  const n=259
  w.piece('Spray above the two lips',pins.flatMap(p=>Array(n).fill(p)),(_,l)=>{
    l.ball(.093,foam,[0,0,0],[1,1.31,.917],5)
  },{far:131,cast:false,reflect:false,motion:(_w,o,_f,i)=>{
    const j=i%n,t=water.value.x,k=water.value.y
    if(k<.13){o.scale.setScalar(0);return}
    const age=(.6731*j+t)%1,launch=t-age
    const q=.171+.67*((.81791*j)%1)
    const a=(twist*q-pace*launch)*.5+(j%2)*Math.PI
    const wind=.5-.5*Math.cos(a),curve=Math.sin(Math.PI*q)**.81
    const sweep=.13+.87*wind*wind
    const ripple=.39*Math.sin(9*a-34.7*q+1.79*launch)+.237*Math.cos(13*a+21.3*q-1.13*launch)
    const y=curve*(.53+k*(.813+sweep*16.73+ripple))-.31
    const r=edge*q-age*(1.713+.713*Math.cos(j))
    o.position.set(r*Math.sin(a)-age*1.431*Math.cos(a),y+4.905*age*(1-age),r*Math.cos(a)+age*1.431*Math.sin(a))
    o.scale.setScalar(Math.min(1,age*11,(1-age)*7)*k*(.671+.527*Math.cos(13.17*j)))
  }})
}

export const undertow:Place={
  number:94,id:'more',name:'The Undertow',accent:'#84dacf',duration:192.976,
  description:'Two curling arms of a dark sea rise over the breakwater, freeze for a breath, then settle.',
  setting:{
    light:[[0x051128,0x2b4b62,0x182839,0x6b8fbd,.971,.231],[0x081129,0x184259,0x0f293b,0x77c4cd,.973,.179],
      [0x17294b,0x69869a,0x485f74,0xaed1e6,.771,.147]],ground:['sea',0x081326,0x153749],horizon:['sound',0x0c1b2b,0x1b4251],
    sky:'storm',disc:.003,air:'spray',lamps:'dock',haze:4.137,wet:.919,bearing:.91,overcast:.871,changes:[.211,.323,.791,.953],
  },
  *build(w){
    const sites=w.grade(w.row(p=>p.feature()&&p.at(37.719,p.sign*6.917,1,-.39)))
    waves(w,sites)
    yield
    w.piece('Outer breakwaters',w.row(p=>!p.feature()&&p.at(39.913,p.sign*9.931,1,-.731)),(b,l)=>{
      for(let j=0;j<17;j++){
        const x=(j-8)*2.137
        boulder(b,j%3?blue:teal,[x,-1.791,1.331*Math.cos(j)],[2.317,3.173+.93*Math.sin(j),3.119],1371+j)
      }
      for(const s of [-1,1]){
        twig(b,blue,[s*13.317,0,0],[s*13.317,6.917,0],.531,.173,9)
        l.ball(.219,foam,[s*13.317,6.917,0],1,7)
      }
    },{far:171})
    dory(w)
    shingle(w,banks(w,2),[blue,teal,0x263848])
    mist(w,0x658796,.37,w=>.37+.57*tide(w))
    w.play(w=>{
      w.brush.sparks.value=.19+1.39*tide(w)
      w.brush.breeze.value=.13+1.57*tide(w)
    })
  },
}
