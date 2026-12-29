import * as T from 'three'
import {halos} from '../air'
import {apartments} from '../buildings'
import {banks,orchard} from '../flora'
import {boulder,loft,ring,rod,stem,surface,twig} from '../forms'
import {rose} from '../garden'
import {drape,interludes} from '../interludes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type World} from '../world'

const azure=0x3a526c,rosewood=0x61383a,dark=0x192337,brass=0xa37343,white=0xd6e8ef
const ice=0x8297bd
const honey=0xffa843,wax=0xffdb8d,crimson=0xc72336
const thaw=(w:World)=>.579*w.cue(44.53,78.91)*(1-w.cue(87.13,97.17))+w.cue(115.73,181.17)
const fire=(w:World)=>w.cue(16.43,18.57)*(.53+.419*thaw(w)+.81*w.cue(99.19,106.47)*(1-w.cue(115.31,124.91)))
const burn=(w:World)=>1-.43*w.cue(18.57,210.43)
const foot=4.917,height=7.731

/** Integrate the luminous envelope through a small volume at the wick.
 * Removing the cool centre keeps a clear blue foot and a bright mantle. */
function taper(w:World,pins:Pin[]){
  const flame=w.site.material(new T.ShaderMaterial({
    uniforms:{...w.brush},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:/*glsl*/`
      varying vec3 origin,ray,where;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        origin=position;
        ray=transpose(mat3(instanceMatrix))*(p.xyz-cameraPosition);
        where=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec3 origin,ray,where;
      uniform float seconds,fogRate,pressure;
      void main(){
        vec3 along=normalize(ray)*.223;
        vec3 light=vec3(.0);
        float height=4.17+.193*sin(3.13*seconds)+.113*cos(4.97*seconds)+.237*pressure;
        vec3 p=origin+along*.5;
        for(int j=0;j<19;j++){
          float y=clamp(p.y/height,0.,1.);
          float tilt=y*y*.613*sin(2.19*seconds-4.73*y)+.079*y*sin(11.13*y-4.91*seconds);
          float width=max(.0001,pow(max(0.,sin(y*3.14159)),.61)*(1.43-1.13*y));
          float d=length(p.xz-vec2(tilt,.117*y*sin(9.71*y-3.19*seconds)))/width;
          float flame=1.-smoothstep(.71,1.07,d);
          float cold=(1.-smoothstep(.03,.71,y))*(1.-smoothstep(.31,.93,d));
          float edge=smoothstep(.77,1.,d);
          vec3 fuel=mix(vec3(1.417,.73,.147),vec3(.913,.171,.019),edge);
          vec3 blue=vec3(.037,.139,.637)*(1.-smoothstep(.019,.27,y));
          light+=flame*(fuel*(1.-cold)+blue)*.239;
          p+=along;
        }
        float m=fogRate*distance(cameraPosition,where);
        gl_FragColor=vec4(light*exp(-m*m),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  const candle=w.offset(pins,0,foot,2.139)
  w.piece('Window candle',candle,(b,l)=>{
    loft(b,wax,[[0,1.91],[.73,1.83],[height-1.91,1.861],[height-.371,1.787],[height,1.73],[height-.171,1.137]],33)
    b.cyl(1.219,1.317,.217,0xc67731,[0,height-.217,0],undefined,17)
    for(let j=0;j<13;j++){
      const a=tau*j/13,x=Math.sin(a),z=Math.cos(a),d=1.031+.93*(1+Math.cos(1.739*j))
      twig(b,wax,[1.69*x,height-.13,1.69*z],[1.831*x,height-d,1.831*z],.27,.137,8)
      b.ball(.191,wax,[1.837*x,height-d,1.837*z],1,9)
    }
    stem(b,dark,t=>[.157*t*t,height-.13+t*.971,0],.117,7,7)
    l.ball(.093,honey,[.157,height+.77,.071],1,7)
  },{far:177,pigment:pigment(w,'paint'),emission:w.lens(fire),motion:(w,o)=>{o.scale.y=burn(w)}})
  w.piece('Blue foot and golden mantle',candle,b=>{
    b.box(3.17,4.917,3.171,white,[0,2.439,0])
  },{far:177,pigment:flame,cast:false,reflect:false,motion:(w,o)=>{
    o.position.y=height*burn(w)
    o.scale.setScalar(fire(w))
  }})
  halos(w,w.offset(candle,0,7.731,1.91),honey,17.31,17.31,.731,fire)
  w.glow(w.offset(candle,0,7.731,3.17),honey,13.731,w=>3.17*fire(w))
}

function casement(w:World,pins:Pin[]){
  w.piece('Snow in the casement',pins,b=>{
    b.box(25.17,24.139,9.719,azure,[0,11.337,-7.319])
    b.box(17.171,17.771,1.91,dark,[0,12.391,-2.071])
    for(const x of [-7.731,7.731]){
      b.box(.717,18.731,1.73,rosewood,[x,12.391,-.617])
      b.box(.237,18.931,.317,brass,[x,12.391,.319])
      b.box(.517,6.71,.517,rosewood,[x*.491,16.73,-.771])
      for(let j=0;j<3;j++)b.box(3.731,.317,.571,rosewood,[x*1.297,9.117+j*4.719,-1.971])
    }
    b.box(16.317,.371,.519,rosewood,[0,18.031,-.517])
    for(const y of [4.071,21.31]){
      b.box(18.731,.931,8.31,rosewood,[0,y,.971])
      b.box(18.913,.191,8.37,brass,[0,y+.413,.971])
    }
    b.cyl(3.697,2.713,.719,brass,[0,4.719,2.139],undefined,23)
    ring(b,honey,0,5.11,2.139,3.391,3.391,.171)
    for(let j=0;j<29;j++){
      const x=(j-14)*.617
      boulder(b,white,[x,21.917,4.317],[.931,.519,.971],1713+j,6)
      const y=21.117-(1+Math.cos(1.731*j))*.871
      twig(b,white,[x,21.51,5.091],[x,y,5.091],.237,.011,5)
    }
    for(const x of [-9.917,9.917])for(let j=0;j<4;j++){
      b.box(2.739,2.917,.219,dark,[x,5.91+4.117*j,-2.317])
      b.box(3.139,.371,.891,white,[x,4.391+4.117*j,-2.017])
    }
    b.ball(1,white,[0,-.731,6.93],[17.319,2.071,6.731],31)
  },{far:213,pigment:pigment(w,'wood')})
  for(const s of [-1,1])w.piece('Green shutters '+s,pins,b=>{
    b.box(3.619,15.791,.617,0x315a57,[-s*1.891,0,0])
    for(let j=0;j<19;j++)b.box(3.117,.591,.371,0x28413f,[-s*1.891,(j-9)*.767,.317],[.319,0,0])
    for(const h of [-7.31,7.31])b.box(3.591,.291,.73,brass,[-s*1.891,h,0])
  },{far:179,motion:(w,o)=>{
    o.position.set(s*7.797,12.479,.237)
    o.rotation.y=s*(.931+1.391*thaw(w))
  }})
  w.glow(w.offset(pins,0,6.73,11.13),wax,16.91,w=>1.79*w.cue(99.73,106.131))
  const n=13
  w.piece('Red flowers on snow',pins.flatMap(p=>Array(n).fill(p)),b=>{
    rose(b,[0,0,0],.771,crimson)
    rod(b,[0,-.113,0],[.731,-.571,.117],.079,0x324437)
  },{far:163,pigment:pigment(w,'cloth'),motion:(w,o,_f,i)=>{
    const j=i%n,t=w.seconds-100.617-.31*j
    if(t<0){o.scale.setScalar(0);return}
    const time=Math.min(1.97,t)
    const end=1.619*(j-6)+.731*Math.sin(2.91*1.97+j),z=7.13+1.437*Math.sin(2.713*j)
    const ground=-.731+2.071*Math.sqrt(1-(end/17.319)**2-((z-6.93)/6.731)**2)
    o.position.set(1.619*(j-6)+.731*Math.sin(2.91*time+j),ground+.073+4.905*(1.97**2-time**2),z)
    o.rotation.set(3.31*(time-1.97)+.19*Math.cos(j),2.137*time+j,1.17*(time-1.97)+.171*Math.sin(j))
    o.scale.setScalar(Math.min(1,t*3))
  }})
}

function bench(w:World){
  const pins=interludes(w,p=>[10.15+.57*Math.sin(p.phase),p.sign*(9.21+.697*Math.cos(p.phase)),.39+.147*Math.sin(p.phase)])
  const wool=0xb52942,cream=0xffe7b9,arm=1.439,yarn=.151,width=.719
  const slats=pigment(w,'wood')
  slats.emissive.setHex(0x17172a)
  w.piece('Winter seat',pins,b=>{
    for(const s of [-1,1]){
      const x=s*arm
      for(const d of [-1,1]){
        stem(b,azure,t=>[x,.013+.647*t,d*(.473-.119*Math.sin(Math.PI*t))],.073,7,7)
        b.box(.253,.087,.217,dark,[x,.0435,d*.473])
        b.ball(.307,white,[x,.047,d*.473],[1.31,.39,.87],6,1.87)
      }
      b.box(.161,.119,1.183,azure,[x,.487,.021])
      twig(b,azure,[x,.461,-.329],[x,1.71,-.644],.091,.071,7)
      twig(b,azure,[x,.531,.391],[x,1.181,.561],.077,.059,7)
      stem(b,brass,t=>[x,.879+.193*Math.sin(t*tau),.319+.173*Math.cos(t*tau)],.034,13,5,1.77)
      b.box(.181,.141,1.131,rosewood,[x,1.197,.073],undefined,1.93)
      b.ball(.107,brass,[x,1.193,.631],1,7,1.43)
    }
    for(let i=0;i<4;i++)b.box(4.231,.113,.253,rosewood,[0,.594,-.359+.281*i],undefined,1.79)
    for(let i=0;i<3;i++){
      const y=.911+i*.297,z=-.359-i*.073
      b.box(4.237,.241,.121,rosewood,[0,y,z],[-.243,0,0],1.87)
      for(const s of [-1,1])b.ball(.049,brass,[arm*s,y,z+.059],1,5,2.31)
    }
    // One side of the back rail has already shed its cap.
    stem(b,white,t=>[-2.041+3.717*t,1.67+.029*Math.sin(11.71*t),-.541],
      t=>.031+.089*Math.sin(Math.PI*t)**.53,23,7,2.61)
    surface(b,wool,9,6,(u,v)=>[arm+width*(u-.5),1.301+.031*Math.sin(Math.PI*v)*Math.cos(17*u),
      -.349+1.082*v],4.17)
  },{cast:false,pigment:slats})

  w.piece('Settling snow',w.offset(pins,0,.651,0),(_,l)=>{
    surface(l,white,23,6,(u,v)=>{
      const height=.179+.031*Math.sin(13.7*u)+.049*Math.cos(11.73*v+5.731*u)
      return [4.187*(u-.5),height*(Math.sin(Math.PI*u)*Math.sin(Math.PI*v))**.43,1.113*v-.497]
    })
    for(let j=0;j<11;j++){
      const x=1.87*Math.cos(3.17+.29*j),end=-.257-.161*Math.cos(2.39*j)
      twig(l,ice,[x,.057,.573],[x,end,.601],.049,.004,5)
    }
  },{cast:false,emission:w.lens(w=>.31+.147*thaw(w)),motion:(w,o)=>{o.scale.y=1-.821*thaw(w)}})

  const cloth=pigment(w,'cloth')
  w.play(w=>cloth.emissive.setHex(0x741729).multiplyScalar(.73+.23*fire(w)))
  drape(w,'Knitted scarf',w.offset(pins,arm,1.301,.733),{
    length:yarn,stripes:[wool,wool,0x92253d,wool,cream,wool],pigment:cloth,
    band:b=>{
      surface(b,0xffffff,11,2,(u,v)=>[width*(u-.5),-yarn*v,.037*Math.sin(Math.PI*v)*Math.cos(u*17)],2.91)
    },
    fringe:b=>{
      b.box(width,.047,.031,wool,[0,-.023,0],undefined,2.97)
      for(let j=0;j<13;j++){
        const x=(j-6)*width/13
        twig(b,j%3?wool:cream,[x,-.03,0],[x+.019*Math.sin(j),-.161-.029*Math.cos(j*2),.031*Math.sin(j)],.021,.011,5,2.93)
      }
    },
    angle:(w,f,j)=>{
      if(w.reduced)return .179
      const wind=.5+.5*Math.cos(1.91*w.t+f-j*.271+.219*Math.sin(.78*w.t-.237*j))
      return .103+.036*j+(.57+.083*j)*(1-.43*thaw(w))*wind
    },
  })
}

export const lastWinter:Place={
  number:91,id:'joker-james-vse-peremenitsya',name:'The Last Winter',accent:'#ffb562',duration:217.437,
  description:'Thirteen red flowers fall on the snow below a lone candle burning down between green shutters.',
  setting:{
    light:[[0x111735,0x414b73,0x2d3553,0x7f9ace,.977,.157],[0x20264a,0x604760,0x3c3b5c,0xbd7891,.891,.131],
      [0x2b4463,0xe99365,0x996970,0xffae69,.537,.173]],ground:['snow',0x6b799d,0xa9c3d9],horizon:['city',0x21233f,0x7b5c70],
    sky:'moon',air:'snow',lamps:'frost',wet:.673,haze:4.791,bearing:1.173,overcast:.491,changes:[.191,.393,.571,.873],
  },
  *build(w){
    const homes=w.row(p=>p.feature()&&p.at(34.37,p.sign*11.13,1,-.171,p.outer?.093:-.093))
    w.assembly(homes,181)
    taper(w,homes)
    casement(w,homes)
    yield
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(37.731,p.sign*8.73,r.range(.81,1.137),-.417)),
      {wall:azure,band:dark,trim:rosewood,pane:ice,floors:6,bays:6,bright:.03,snow:true,power:w=>.171+.217*thaw(w)})
    orchard(w,w.row((p,r)=>p.at(23.371,-p.sign*17.31,r.range(1.137,1.91),-.171)),rosewood,[],undefined,true)
    w.piece('Drifts of snow',banks(w,3),b=>boulder(b,white,[0,-.173,0],[1.731,.819,1.311],9173,9),{far:117})
    bench(w)
    mist(w,0x908fa7,.31,w=>.741-.47*thaw(w))
    w.play(w=>{w.brush.sparks.value=1.11-.819*thaw(w)})
  },
}
