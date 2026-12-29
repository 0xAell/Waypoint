import {halos} from '../air'
import {banks,reeds,willow} from '../flora'
import {hoop,leaf,ring,stem,surface,twig} from '../forms'
import {brilliant,enamel} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const brown=0x6b372c,cane=0xac6443,reed=0xd59143,amber=0xffb74b,ivory=0xffefb3,flame=0xff462b
const pine=0x214f48,moss=0x538153,green=0x67b468
const moon=(w:World)=>w.cue(108.01,111.19)
const burn=(w:World)=>w.cue(53.917,55.731)-w.cue(61.117,65.117)+w.cue(86.013,88.719)
  -w.cue(101.319,106.719)+w.cue(117.13,119.731)-w.cue(126.371,132.319)+w.cue(146.93,149.71)-w.cue(164.713,168.91)
const hue=(w:World)=>.531+.417*w.strength+.579*burn(w)+.371*moon(w)
const heat=(w:World)=>.919+.931*moon(w)+.29*w.strength
const apex=22.571,bow=13.713,base=4.917,drop=.571
const arc=(u:number):V=>[bow*Math.cos(Math.PI*u),base+(apex-base)*Math.sin(Math.PI*u),0]
const weaving=(w:World)=>w.cue(56.317,59.731)-w.cue(96.13,103.317)+w.cue(117.31,122.971)-w.cue(149.71,151.917)

/** Each continuous willow rod alternates sides of thirty-six uprights.
 * Four strands wrap the arch. A little copper twist holds the thread. */
function basket(w:World,pins:Pin[]){
  w.piece('Willow and water',pins,(b,l)=>{
    for(let j=0;j<36;j++){
      const a=j*tau/36,x=Math.cos(a),z=Math.sin(a)
      twig(b,j%2?reed:brown,[10.71*x,-.317,10.71*z],[13.917*x,5.713,13.917*z],.217,.139,7)
    }
    for(let i=0;i<9;i++){
      const height=.21+.571*i
      const line=(u:number):V=>{
        const a=u*tau,r=10.917+.53*height+.311*(i%2?1:-1)*Math.cos(18*a)
        return [r*Math.cos(a),height+.071*Math.sin(a*11),r*Math.sin(a)]
      }
      stem(b,i%3?cane:reed,line,.21,163,6)
    }
    for(let i=0;i<4;i++){
      const line=(u:number):V=>{
        const a=tau*(u*17.31+i/4),c=Math.cos(Math.PI*u),s=Math.sin(Math.PI*u)
        const [x,y]=arc(u)
        const r=.437*Math.cos(a)
        return [x+c*r,y+s*r,.431*Math.sin(a)]
      }
      stem(b,[brown,reed,cane,reed][i],line,.331,219,6)
    }
    hoop(l,amber,0,apex,0,.839,.839,.071)
    for(let j=0;j<7;j++){
      const [x,y]=arc(.47+j*.01)
      stem(b,brown,u=>[x,y+.831*Math.cos(u*tau),.831*Math.sin(u*tau)],.171,23)
    }
    for(let j=0;j<14;j++){
      const u=j<7?.09+.047*j:.591+.051*(j-7)
      const [x,y,z]=arc(u)
      const reach=(j%2?1:-1)*(u>.5?-1:1)
      leaf(b,j%3?moss:green,[x,y,z],[x+2.719*reach,y-1.831,1.47],.731,.47,.13,7)
      twig(b,pine,[x,y,z],[x+1.71*reach,y-.713,1.191],.071,.037)
    }
    b.cyl(11.171,10.531,1.417,pine,[0,.33,0],undefined,53)
    for(let j=0;j<4;j++)ring(l,moss,0,1.071,0,6.713+j*1.13,6.713+j*1.13,.073)
  },{far:157,pigment:pigment(w,'wood'),emission:w.lens(hue)})
  w.piece('Bound in copper',pins,(_,l)=>{
    for(const s of [-1,1])stem(l,s>0?amber:flame,u=>{
      const a=tau*(3.131*u+s*.231),r=13.917+s*.173
      return [r*Math.cos(a),.391+4.917*u,r*Math.sin(a)]
    },.117,169,5)
  },{far:157,emission:w.lens(hue),motion:(w,o)=>{
    const d=weaving(w)
    o.scale.y=d
    o.rotation.y=.19*w.t+4.17*d
  }})
}

const angle=(w:World)=>.137*Math.sin(.731*w.t)+.091*Math.sin(1.53*w.t)
const length=(w:World)=>drop+4.117*moon(w)

function crescent(w:World,pins:Pin[]){
  w.piece('Crescent thread',pins,(_,l)=>{
    l.cyl(.079,.079,1,ivory,[0,-.5,0],undefined,7)
  },{far:157,emission:w.lens(heat),motion:(w,o)=>{
    o.position.y=apex
    o.scale.y=length(w)
    o.rotation.z=angle(w)
  }})
  w.piece('Willow moon',pins,(b,l)=>{
    const slice=(u:number,v:number,s:number):V=>{
      const a=(u-.5)*Math.PI*1.197,d=Math.sin(u*Math.PI)**.871
      const x=-5.471*(Math.cos(a)-Math.cos(.5985*Math.PI))+3.517*v*d
      const y=5.437*(Math.sin(a)-Math.sin(.5985*Math.PI))
      return [x,y,s*d*(.771+.53*Math.sin(v*Math.PI))]
    }
    for(const s of [-1,1]){
      surface(l,s>0?amber:ivory,61,7,(u,v)=>slice(u,v,s))
      for(const v of [.031,.97])stem(l,ivory,t=>slice(t,v,s),.079,61,5)
    }
    for(const v of [0,1])surface(l,reed,61,3,(u,s)=>slice(u,v,2*s-1))
    hoop(b,reed,0,0,0,.271,.271,.093)
    for(let j=0;j<9;j++){
      const k=.137+j*.091
      const [x,y,z]=slice(k,.473,1)
      brilliant(b,brown,[x,y,z+.093],[.171,.171,.179],9)
    }
  },{far:157,pigment:pigment(w,'foil'),emission:enamel(w,heat),motion:(w,o)=>{
    const a=angle(w),r=length(w)
    o.position.set(r*Math.sin(a),apex-r*Math.cos(a),0)
    o.rotation.set(0,.317*Math.cos(.717*w.t),a+.17,'ZYX')
    o.scale.setScalar(.17+.831*moon(w))
  }})
  halos(w,w.offset(pins,-3.137,12.717,1.971),amber,21.713,19.731,.571,moon,157)
  w.glow(w.offset(pins,-2.913,10.317,1.137),amber,19.731,w=>2.917*moon(w))
}

function leaves(w:World,pins:Pin[]){
  const [x,y]=arc(.713)
  const red=pigment(w,'foil')
  red.emissive.set(0xb52d0e)
  w.piece('The copper leaf',pins,(b,l)=>{
    const blade=(u:number,v:number):V=>{
      const width=(2*v-1)*1.531*Math.sin(u*Math.PI)**.73
      return [u*4.391-2.193,.671*Math.sin(u*Math.PI)+width,.173+width*width*.23]
    }
    surface(b,reed,19,7,blade)
    stem(l,ivory,t=>blade(t,.5),t=>.119-.071*t,21)
    for(const s of [0,1])stem(l,amber,t=>blade(t,s),.067,21)
    for(let j=0;j<7;j++)for(const s of [0,1]){
      const a=.09+.097*j
      twig(b,flame,blade(a,.5),blade(a+.157,s),.073,.027)
    }
  },{far:157,pigment:red,emission:w.lens(hue),motion:(w,o)=>{
    const t=Math.max(0,Math.min(1,(w.seconds-89)/1.91))
    const roll=w.reduced?0:t
    o.position.set(x+1.93+4.171*t+1.131*Math.sin(t*tau),y-1.193-(y-2.391)*t*t,1.317+3.713*t)
    o.rotation.set(-.17+1.741*roll,.191*Math.sin(w.t*.43),-.739+.671*t+.71*Math.sin(roll*tau*2))
  }})
  const n=11
  w.piece('Seeds of red pepper',pins.flatMap(p=>Array(n).fill(p)),(_,l)=>{
    l.ball(.317,flame,[0,0,0],[.871,1.719,1],11,2.913)
    l.ball(.171,ivory,[0,.371,0],1,7,1.317)
  },{far:157,emission:w.lens(hue),motion:(w,o,_f,i)=>{
    const j=i%n,t=w.seconds-98.817-.271*j
    if(t<0||t>1.713){o.scale.setScalar(0);return}
    o.position.set(3.13+3.137*Math.cos(j*2.317)+.917*t,15.693-4.905*t*t,2.917*Math.sin(j*2.317))
    o.scale.setScalar(Math.min(1,4.731*t,9.13*(1.713-t)))
  }})
  w.glow(w.offset(pins,0,2.17,1.31),flame,23.17,w=>2.917*burn(w))
}

export const willowCage:Place={
  number:114,id:'kantsler-gi-vedma',name:'Willow Cage',accent:'#ffb14e',duration:171.433,
  description:'A copper leaf falls into a woven basket before a golden crescent descends on a thread from its willow handle.',
  setting:{
    light:[[0x25172f,0xaa3447,0x5b2538,0xf16e3f,.871,.173],[0x2c1642,0x9b3971,0x501f4a,0xff9057,.953,.137],
      [0x0e2637,0x437261,0x23463c,0x92d9ba,.917,.117]],ground:['river',0x14253a,0x225345],horizon:['forest',0x172337,0x254643],
    sky:'nebula',disc:.037,air:'embers',lamps:'lantern',wet:.91,haze:4.131,bearing:1.117,overcast:.27,changes:[.173,.377,.541,.673],
  },
  *build(w){
    const sites=w.grade(w.row(p=>p.feature()&&p.at(43.71,p.sign*11.413,1,-.17,p.outer?.09:-.09)))
    w.assembly(sites,157)
    basket(w,sites)
    crescent(w,sites)
    yield
    leaves(w,sites)
    willow(w,w.row((p,r)=>!p.feature()&&p.at(35.317,p.sign*11.317,r.range(.917,1.73),-.517)),cane,[pine,moss,green],amber)
    reeds(w,banks(w,2),[moss,green,cane],reed)
    mist(w,0xc36b43,.231,w=>.719+.619*burn(w))
    w.play(w=>{w.brush.sparks.value=.137+1.137*burn(w)})
  },
}
