import {banks} from '../flora'
import {deck,roadHalf,SaloonPose} from '../flyover'
import {rod,stem,surface,twig} from '../forms'
import {towers} from '../metro'
import {mist,vapour} from '../mist'
import {pigment} from '../pigment'
import {beam} from '../shore'
import {saloon,wheel} from '../wheels'
import {tau,tilt,type Pin,type Place,type World} from '../world'

const tar=0x1d2431,iron=0x474f67,rail=0x717d8d,amber=0xff922f,white=0xffedbe
const red=0xe1392b,green=0x127469,blue=0x476f92,cream=0xf7dba3
const light=(w:World)=>.71+.371*w.cue(15.73,20.91)+.237*w.strength
const missed=(w:World)=>w.cue(15.31,19.03)*(1-w.cue(22.11,27.13))+
  w.cue(123.73,126.19)*(1-w.cue(129.31,133.97))+w.cue(156.71,161.19)*(1-w.cue(178.31,193.91))
const coffee=(w:World)=>w.cue(54.19,55.91)*(1-w.cue(98.17,103.11))

function road(w:World,sites:Pin[]){
  const width=roadHalf
  w.piece('Loop viaduct',sites,(b,l)=>{
    surface(b,tar,163,2,(u,v)=>deck(u*tau,(v*2-1)*width))
    surface(b,iron,163,2,(u,v)=>deck(u*tau,(v*2-1)*width,-.97))
    for(const s of [-1,1]){
      surface(b,iron,163,1,(u,v)=>deck(u*tau,s*width,-.97*v))
      stem(l,amber,t=>deck(t*tau,s*(width+.037),-.291),.069,127,4,1.31)
      stem(b,rail,t=>deck(t*tau,s*width,.719),.077,127,4)
      stem(b,white,t=>deck(t*tau,s*(width-.537),.047),.047,127,4)
      for(let i=0;i<57;i++){
        const q=i*tau/57
        twig(b,rail,deck(q,s*width),deck(q,s*width,.719),.083,.063,5)
      }
    }
    for(let j=0;j<12;j++){
      const q=(j+.5)*tau/12
      const s=Math.cos(q)>0?1:-1
      const [x,y,z]=deck(q)
      if(j%3!==0){
        twig(b,iron,[x,-.719,z],[x,y-1.13,z],.793,.93,9)
        rod(b,deck(q,-2.5,-1.117),deck(q,2.5,-1.117),.31,iron)
        for(const side of [-1,1])twig(b,iron,[x,y-3.13,z],deck(q,side*2.19,-1.137),.49,.719,7)
      }
      const foot=deck(q,s*width),head=deck(q,s*width,4.371),lamp=deck(q,s*1.47,4.739)
      twig(b,rail,foot,head,.113,.067,6)
      rod(b,head,lamp,.071,rail,6)
      l.ball(.173,amber,lamp,[2.37,.73,1.59],7,2.973)
    }
  },{far:211,pigment:pigment(w,'foil'),emission:w.lens(light)})
  w.piece('Missed turning',sites,(b,l)=>{
    for(const s of [-1,1])twig(b,rail,deck(0,s*3.13),deck(0,s*3.13,7.371),.13,.137)
    rod(b,deck(0,-3.13,6.319),deck(0,3.13,6.319),.13,iron)
    b.box(7.13,3.719,.31,white,[0,18.071,0])
    b.box(6.957,3.571,.291,green,[0,18.071,.113])
    for(let j=0;j<3;j++)for(const s of [-1,1]){
      l.box(1.91,.291,.13,amber,[(j-1)*1.671,18.071+.591*s,.317],tilt(-s*.733))
    }
  },{far:199,emission:w.lens(w=>.617+1.319*missed(w))})
}

function traffic(w:World,sites:Pin[]){
  const cars=[red,cream,blue,green]
  const poses=cars.map(()=>new SaloonPose())
  w.play(w=>{
    const angle=(w.t-19.03)*tau/27.17+.119*w.cue(63.49,66.81)
    for(let j=0;j<poses.length;j++)poses[j].update(angle+j*tau/poses.length)
  })
  const foil=pigment(w,'foil')
  for(let j=0;j<cars.length;j++){
    w.piece('Circling car '+j,sites,(b,l)=>{
      saloon(b,l,cars[j],false,true)
      for(const s of [-1,1]){
        l.box(1.739,.057,.071,amber,[-.21,1.617,.853*s])
        l.box(.113,.073,.463,red,[-1.471,1.079,s*.497])
        l.ball(.093,white,[2.439,.749,s*.731],[1,1.391,2.613],7,3.317)
      }
    },
      {far:171,pigment:foil,emission:w.lens(light),motion:(_w,o)=>{
        const p=poses[j]
        o.position.set(p.x,p.y,p.z)
        o.rotation.set(0,p.yaw,p.pitch,'YZX')
      }})
  }
  beam(w,sites.flatMap(p=>Array(cars.length*2).fill(p)),white,6.917,.87,(_w,o,_f,i)=>{
    const p=poses[(i>>1)%cars.length]
    const slide=i%2?.719:-.719,x=2.489*Math.cos(p.pitch)-.741*Math.sin(p.pitch)
    o.position.set(p.x+x*Math.cos(p.yaw)+slide*Math.sin(p.yaw),p.y+2.489*Math.sin(p.pitch)+.741*Math.cos(p.pitch),
      p.z-x*Math.sin(p.yaw)+slide*Math.cos(p.yaw))
    o.rotation.set(-p.pitch+.047,p.yaw+Math.PI/2,0,'YXZ')
  },w=>.37*light(w))
  const pins=sites.flatMap(p=>Array(cars.length*2).fill(p))
  for(let side=0;side<2;side++)w.piece('Rolling wheels '+side,pins,b=>{
    wheel(b,0,0,0,.381,side?1:-1,true)
  },{far:171,pigment:foil,motion:(_w,o,_f,i)=>{
    const p=poses[(i>>1)%cars.length].hubs[2*(i%2)+side]
    o.position.set(p.x,p.y,p.z)
    o.rotation.set(0,p.steer,p.roll,'YZX')
  }})
}

function station(w:World,pins:Pin[]){
  w.piece('Filling station',pins,(b,l)=>{
    b.box(20.17,.91,10.93,iron,[0,.13,0])
    for(const s of [-1,1]){
      b.box(.619,8.371,.617,rail,[s*8.31,4.39,0])
      b.box(1.937,4.731,1.619,green,[s*7.139,2.817,1.13])
      l.box(1.591,1.193,.131,amber,[s*7.139,3.917,1.97])
      stem(b,tar,t=>[s*(7.83+.91*Math.sin(t*3.47)),1.19+2.417*t,2.17],.129,9)
    }
    b.box(21.91,1.391,11.391,green,[0,8.619,0])
    l.box(21.973,.191,11.473,white,[0,8.391,0])
    l.box(21.971,.131,11.431,amber,[0,8.931,0])
  },{far:171,emission:w.lens(light)})
  w.piece('Two paper coffees',pins,(b,l)=>{
    for(const s of [-1,1]){
      b.cyl(1.713,1.319,4.13,s<0?red:green,[s*2.13,2.659,2.13],undefined,21)
      b.cyl(1.837,1.837,.31,cream,[s*2.13,4.819,2.13],undefined,21)
      l.cyl(1.537,1.493,.371,white,[s*2.13,2.61,2.13],undefined,21)
    }
  },{far:133,motion:(w,o)=>{o.scale.setScalar(coffee(w))}})
  for(const s of [-1,1])vapour(w,'Coffee steam '+s,w.offset(pins,s*2.13,4.93,2.13),cream,1.617,2.913,.39,coffee)
}

export const missedExit:Place={
  number:85,id:'joker-james-varshava',name:'The Missed Exit',accent:'#ffa94d',duration:202.218,
  description:'Four cars circle a wet figure-eight flyover past three amber arrows and two coffees at a filling station.',
  setting:{
    light:[[0x152746,0x695779,0x424961,0xf09641,.919,.127],[0x3d304c,0xea7547,0x99545b,0xff8743,.663,.137],
      [0x171e3e,0x785072,0x453b57,0xff9549,.951,.191]],ground:['paving',0x202636,0x494058],horizon:['city',0x252943,0x855058],
    sky:'sun',air:'rain',lamps:'boulevard',haze:3.737,wet:.97,bearing:1.137,overcast:.517,changes:[.217,.301,.491,.731],
  },
  *build(w){
    const sites=w.grade(w.row(p=>p.feature()&&p.at(35.31,p.sign*4.117,1,-.213,p.outer?.119:-.119)))
    road(w,sites)
    traffic(w,sites)
    yield
    station(w,w.row(p=>!p.feature()&&p.at(23.79,p.sign*13.39,1,-.341)))
    towers(w,w.row((p,r)=>p.at(61.917,p.sign*11.13,[.891,r.range(.391,.83),.91],-.71)),
      {shell:tar,line:amber,edge:iron,light:cream,sky:blue,power:light})
    w.piece('Reflector posts',banks(w,2),(b,l)=>{
      b.box(.217,.93,.217,iron,[0,.319,0])
      l.box(.237,.391,.231,amber,[0,.571,0])
    },{far:103,emission:w.lens(light)})
    mist(w,0x8f717e,.37,w=>.39+.419*missed(w))
  },
}
