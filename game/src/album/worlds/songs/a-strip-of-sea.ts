import type {Object3D} from 'three'
import {smooth} from '../../../core/math'
import {banks} from '../flora'
import {hoop,rod,stem,surface,triangle,twig,type Mapping} from '../forms'
import {drop} from '../ground'
import {interludes} from '../interludes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {keepers,shingle} from '../shore'
import {tau,tilt,up,type Pin,type Place,type World} from '../world'

const ink=0x1b2033,iron=0x424450,black=0x121521,bronze=0xa37443,pale=0xf3c17f,grey=0x747483,white=0xffe3b7
const spool=8.371,axis=21.71,small=1.319,full=4.731,area=full*full-small*small
const fracture=(w:World)=>w.cue(47.11,58.79)*(1-w.cue(93.11,105.31))+w.cue(122.79,128.71)
const beam=(w:World)=>.43+.37*fracture(w)+.217*w.strength
const radius=(w:World,s:number)=>Math.sqrt(small*small+area*(s<0?1-w.p:w.p))
const run=367.913
const angle=(w:World,s:number)=>-2*run*s*(radius(w,s)-(s<0?full:small))/area
const pile=(i:number)=>3.731+1.73*Math.cos(i*7.17)
const cap=(i:number)=>pile(i)+.2355
const foreshore=24.731,along=7.71,level=-.71

/** Both rims turn at the same film speed. The square of each radius
 * gives the amount wound above the hub. Join at the common tangent. */
function spools(w:World,pins:Pin[]){
  for(const s of [-1,1]){
    w.piece('Spool '+s,pins,(b,l)=>{
      b.cyl(1.317,1.317,3.173,iron,[0,0,0],up,17)
      b.cyl(.531,.531,3.731,bronze,[0,0,0],up,13)
      for(const z of [-1.217,1.217]){
        hoop(b,iron,0,0,z,5.191,5.191,.213,0,tau,1,57)
        hoop(b,bronze,0,0,z,4.913,4.913,.117,0,tau,1,57)
        for(let j=0;j<7;j++){
          const a=tau*j/7
          b.box(4.131,.619,.273,grey,[3.017*Math.cos(a),3.017*Math.sin(a),z],tilt(a))
          b.cyl(.137,.137,.391,black,[3.719*Math.cos(a),3.719*Math.sin(a),z],up,7)
          l.ball(.109,pale,[4.73*Math.cos(a),4.73*Math.sin(a),z+.217],1,7)
        }
      }
    },{far:211,pigment:pigment(w,'foil'),emission:w.lens(beam),motion:(w,o)=>{
      o.position.set(s*spool,axis,.917)
      o.rotation.z=angle(w,s)
    }})
    w.piece('Wound film '+s,pins,b=>{
      b.cyl(1,1,1.937,ink,[0,0,0],up,59)
      for(let j=1;j<9;j++){
        const r=.19+j*.089
        hoop(b,j%3?iron:bronze,0,0,.959,r,r,.011,0,tau,1,43)
      }
    },{far:211,motion:(w,o)=>{
      const r=radius(w,s)
      o.scale.set(r,r,1)
      o.position.set(s*spool,axis,.917)
      o.rotation.z=angle(w,s)
    }})
  }
  w.piece('Film leader',pins,(b,l)=>{
    b.box(1,.173,1.37,ink,[0,0,0])
    l.box(1,.073,.117,pale,[0,.039,.671])
  },{far:211,emission:w.lens(beam),motion:(w,o)=>{
    const a=radius(w,-1),b=radius(w,1),dx=(a-b)/(2*spool),dy=Math.sqrt(1-dx*dx)
    o.position.set(dx*(a+b)/2,axis+dy*(a+b)/2,.917)
    o.rotation.z=-Math.asin(dx)
    o.scale.x=2*spool*dy
  }})
}

function projection(w:World,pins:Pin[]){
  w.piece('Four perforations',pins,(b,l)=>{
    for(const s of [-1,1]){
      b.box(3.917,18.419,4.73,ink,[s*11.391,8.319,-.391])
      for(let j=0;j<4;j++){
        const y=4.071+j*3.271
        b.box(2.937,2.137,.231,iron,[s*11.371,y,2.091])
        l.box(2.619,1.731,.23,pale,[s*11.371,y,2.13])
      }
      b.box(.371,14.917,.193,bronze,[s*9.673,9.13,2.119])
      rod(b,[s*12.13,15.13,-.731],[s*spool,axis,-.731],.337,iron)
      b.cyl(.497,.497,3.19,ink,[s*spool,axis,-2.317],up,11)
      l.box(.071,15.917,.19,white,[s*13.29,9.131,2.117])
    }
    for(const y of [1.217,16.531]){
      b.box(25.139,2.431,4.137,ink,[0,y,0])
      l.box(19.71,.093,.119,pale,[0,y+.491,2.131])
      for(let j=0;j<21;j++)b.cyl(.119,.13,.291,bronze,[(j-10)*.891,y-.391,2.13],up,7)
    }
  },{far:243,pigment:pigment(w,'foil'),emission:w.lens(beam)})
  const seam=(t:number)=>1.317*Math.cos(t*11.171)+.73*Math.sin(t*27.13)+.317*Math.cos(t*73.13)
  for(const s of [-1,1])w.piece('Fractured stone '+s,pins,(b,l)=>{
    const y=(t:number)=>1.817+13.931*t
    surface(b,s<0?grey:iron,9,49,(u,t)=>[seam(t)*(1-u)+u*s*10.71,y(t),-.319-.37*Math.sin(u*15.31+t*3.71)])
    surface(b,ink,3,49,(u,t)=>[seam(t),y(t),-.319-.37*Math.sin(t*3.71)-3.317*u])
    stem(l,white,t=>[seam(t),y(t),-.137-.37*Math.sin(t*3.71)],.069,49,5)
    for(let j=0;j<7;j++){
      const u=.099+j*.127
      stem(b,ink,t=>{
        const v=u+.065*t+.009*Math.sin(21*t),q=.391*t
        return [seam(v)*(1-q)+s*10.71*q,y(v),-.29-.37*Math.sin(q*15.31+v*3.71)]
      },t=>.119*(1-.831*t),17,5)
    }
  },{far:211,pigment:pigment(w,'stone'),emission:w.lens(w=>.091+.639*fracture(w)),motion:(w,o)=>{
    const k=fracture(w)
    o.position.set(s*(.031+8.13*k),-1.73*k,-.731-4.71*k)
    o.rotation.set(.13*k,-s*.171*k,s*.137*k)
  }})
}

/** A single bird uses the bare bronze caps. It takes off with the
 * parting stone, banks in front of the lamps, then lands feet first. */
function kittiwake(w:World){
  const pins=interludes(w,p=>[foreshore,p.sign*along,0])
  for(const p of pins)p.matrix.elements[13]+=level+drop(w.setting.ground[0])
  const chalk=0xffefcf,slate=0x92a6bb,beak=0xffab31
  const start=cap(1),end=cap(7)
  function cross(w:World,o:Object3D){
    const t=w.reduced?0:w.seconds,part=w.reduced?0:fracture(w)
    const u=smooth(.177,.811,part),arch=Math.sin(u*Math.PI)
    const reverse=smooth(88.71,90.13,t)*(1-smooth(117.39,119.17,t))
    const hop=.191*Math.sin(Math.PI*reverse)
    const yaw=Math.PI*reverse-Math.atan2(5.63*Math.PI*Math.cos(u*Math.PI),22.26)*smooth(0,.49,arch)
    const pitch=.419*(1-2*reverse)*(1-2*u)*smooth(0,.31,arch)
    o.position.set(22.26*(u-.5),start+(end-start)*u+5.871*arch+hop,5.63*arch)
    o.rotation.set(0,yaw,pitch,'YXZ')
    return arch
  }
  w.piece('Kittiwake',pins,b=>{
    b.ball(.371,chalk,[0,.59,0],[1.97,1,.87],9,2.37)
    b.ball(.293,chalk,[.413,.787,0],[1.13,1.31,.91],8,2.47)
    for(const s of [-1,1]){
      triangle(b,chalk,[-.391,.729,0],[-1.149,.749,s*.267],[-.423,.49,s*.113],2.19)
      triangle(b,slate,[-.391,.729,0],[-1.173,.751,0],[-1.149,.749,s*.267],1.73)
    }
  },{cast:false,motion:cross})
  w.piece('Kittiwake gaze',pins,b=>{
    b.ball(.273,chalk,[.091,.061,0],[1.17,1,.931],9,2.517)
    twig(b,beak,[.31,.019,0],[.673,-.051,0],.094,.021,7,2.319)
    for(const s of [-1,1]){
      b.ball(.049,black,[.239,.093,.199*s],1,6)
      b.ball(.017,white,[.251,.109,.239*s],1,5,1.931)
    }
  },{cast:false,motion:(w,o,f)=>{
    const rest=1-smooth(0,.117,cross(w,o))
    o.translateX(.457)
    o.translateY(.919)
    o.rotateY(.619*rest*Math.sin(f+w.t*.831))
    o.rotateZ(-.153*rest*(1+Math.cos(w.t*1.731+f)))
  }})
  w.piece('Webbed feet',pins,b=>{
    for(const s of [-1,1]){
      twig(b,ink,[0,0,s*.113],[-.053,-.369,s*.137],.047,.033,5)
      triangle(b,black,[-.093,-.373,.133*s],[.169,-.391,.047*s],[.151,-.391,.207*s])
    }
  },{cast:false,motion:(w,o)=>{
    const tuck=smooth(.019,.37,cross(w,o))
    o.translateY(.391)
    o.rotateZ(-1.237*tuck)
  }})
  for(const s of [-1,1])w.piece('Kittiwake wing '+s,pins,b=>{
    const wing:Mapping=(u,v)=>{
      const r=.091+.29*Math.sin((v+.17)*2.79)
      return [-.383*v+.331*Math.sin(Math.PI*v)+(2*u-1)*r,
        .113*Math.sin(Math.PI*u)+.197*Math.sin(3.713*v),s*1.83*v]
    }
    surface(b,slate,5,9,wing,1.93)
    for(let i=0;i<5;i++){
      triangle(b,black,wing(i/5,7/9),wing((i+1)/5,7/9),[-.69+.11*i,-.183,(1.831+.037*i)*s])
    }
  },{cast:false,motion:(w,o,f)=>{
    const height=cross(w,o)
    const spread=w.reduced?0:smooth(.11,.61,Math.sin(fracture(w)*Math.PI))
    const beat=.817+smooth(.11,.69,height)*(.681*Math.sin(8.71*w.t+f)-.617)
    o.translateX(.181)
    o.translateY(.711)
    o.translateZ(s*.229)
    o.rotateY(-s*1.493*(1-spread))
    o.rotateX(-s*beat*spread)
    o.scale.z=.671+.51*spread
  }})
}

export const stripOfSea:Place={
  number:90,id:'joker-james-spoyler',name:'A Strip of Sea',accent:'#ffcf86',duration:215.874,
  description:'Stone draws apart behind a four-perforation film gate and a distant lighthouse enters the frame.',
  setting:{
    light:[[0x161834,0x6d5261,0x434453,0xc78061,.893,.117],[0x10223b,0x415277,0x2b415b,0xd98557,.951,.171],
      [0x1a3451,0xe38a5f,0x8d675f,0xffbf77,.661,.113]],ground:['sea',0x11283a,0x336172],horizon:['sound',0x182e46,0x506680],
    sky:'sun',air:'spray',lamps:'dock',haze:3.873,wet:.87,bearing:1.19,overcast:.319,changes:[.217,.397,.617,.819],
  },
  *build(w){
    const base=w.row(p=>p.feature()&&p.at(38.71,p.sign*12.13,1,-.317,p.outer?.071:-.071))
    projection(w,base)
    spools(w,base)
    yield
    keepers(w,w.offset(base,0,-.27,-28.73,.591),white,0x803733,.261)
    shingle(w,banks(w,3),[iron,grey,ink])
    w.piece('Piles on the foreshore',w.row(p=>!p.feature()&&p.at(foreshore,p.sign*along,1,level)),(b,l)=>{
      for(let j=0;j<9;j++){
        const x=(j-4)*3.71,y=pile(j)
        b.cyl(.491,.719,y+2.13,iron,[x,y*.5-.917,0],undefined,7)
        b.cyl(.537,.573,.471,bronze,[x,y,0],undefined,7)
        if(j%3===0)l.cyl(.317,.431,.719,pale,[x,y+.517,0],undefined,7)
      }
    },{far:153,emission:w.lens(beam)})
    kittiwake(w)
    mist(w,0x8ba4bd,.457,w=>.81-.57*fracture(w))
    w.play(w=>{w.brush.sparks.value=.319+.617*fracture(w)})
  },
}
