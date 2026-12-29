import {halos} from '../air'
import {apartments} from '../buildings'
import {banks} from '../flora'
import {hoop,leaf,ring,rod,stem,surface,triangle,twig} from '../forms'
import {clusters} from '../garden'
import {kitten,type Kitten} from '../kitten'
import {pigment} from '../pigment'
import {tau,tilt,up,type Pin,type Place,type V,type World} from '../world'

const cream=0xffe2b3,lemon=0xffbf32,ink=0x30213c,rose=0xeb3c71,milk=0xfff9eb
const blue=0x3591c1,lilac=0xc28ee3,berry=0x972855,teal=0x318880,mint=0x5effd7
const sunshine=(w:World)=>w.cue(29.017,34.717)-w.cue(81.137,84.519)
const flower=(w:World)=>w.cue(37.11,79.113)
const together=(w:World)=>w.cue(111.317,113.191)
const show=(w:World)=>w.cue(97.71,99.617)
const picture=(w:World)=>w.cue(99.617,100.391)
const warm=(w:World)=>.73+.39*sunshine(w)+.53*together(w)+.319*w.strength
const floor=3.13

function pier(w:World,pins:Pin[]){
  w.piece('Striped awning and quay',pins,(b,l)=>{
    b.box(37.71,1.731,14.413,ink,[0,floor-1.131,0])
    for(let i=0;i<23;i++){
      const z=(i-11)*.617
      b.box(37.913,.37,.593,i%2?cream:0xdba774,[0,floor-.179,z])
    }
    for(let j=0;j<6;j++){
      const x=(j-2.5)*6.713
      b.cyl(.831,.917,3.731,teal,[x,.931,4.817],undefined,13)
      b.cyl(.917,.991,.317,cream,[x,1.13,4.817],undefined,13)
      ring(b,blue,x,.731,4.817,.987,.987,.117)
    }
    for(const s of [-1,1]){
      const x=18.171*s
      b.cyl(.317,.417,18.719,teal,[x,12.317,-4.917],undefined,9)
      for(let j=0;j<11;j++)b.cyl(.417,.431,.271,cream,[x,4.317+j*1.571,-4.917],undefined,9)
      b.ball(.617,lemon,[x,21.713,-4.917],1,11)
      twig(b,teal,[x,15.731,-4.917],[x,20.717,2.419],.271,.131)
    }
    for(let i=0;i<19;i++){
      const x=(i-9)*1.917
      const cloth=[rose,cream,lilac,cream,teal,cream][i%6]
      surface(b,cloth,7,13,(u,v)=>[x+1.917*(u-.5),21.371-.71*v+.31*Math.sin(Math.PI*v)-.131*Math.sin(Math.PI*u),-5.317+7.173*v])
      surface(b,cloth,11,1,(u,v)=>[x+1.917*(u-.5),20.671-v*(.731+.817*Math.sin(Math.PI*u)),1.837])
      l.ball(.139,lemon,[x,19.13,1.931],1,7,1.717)
      const z=7.239
      b.box(1.931,1.391,.231,i%2?teal:blue,[x,2.317,z])
      l.ball(.139,i%3?lemon:milk,[x,2.317,z+.191],1,7)
    }
    stem(b,ink,t=>[(t-.5)*37.719,21.219,-5.017],.213,17)
    stem(b,cream,t=>[(t-.5)*37.719,20.631,1.831],.137,17)
  },{far:157,pigment:pigment(w,'wood'),emission:w.lens(warm)})
}

function blossom(w:World,pins:Pin[],to:Kitten){
  const mat=pigment(w,'cloth')
  mat.emissive.set(0x5a1031)
  w.piece('A flower for Violet',pins,(b,l)=>{
    for(let j=0;j<8;j++){
      const a=tau*j/8
      const petal=(u:number,v:number):V=>{
        const k=(v-.5)*1.037*Math.sin(Math.PI*u)**.617
        const r=.217+1.731*u
        return [r*Math.cos(a)-k*Math.sin(a),r*Math.sin(a)+k*Math.cos(a),.71*Math.sin(u*3.317)+.317*k*k]
      }
      surface(b,j%2?rose:0xf77272,9,7,petal)
      stem(l,cream,t=>petal(.391*t,.5),.079,9,5)
    }
    leaf(b,teal,[-.39,0,0],[-2.371,-.917,0],.931,.371,.17)
    l.ball(.637,lemon,[0,0,.413],[1,1,.717],15)
    l.ball(.159,milk,[.239,.117,.83],1,7)
  },{far:157,pigment:mat,emission:w.lens(warm),motion:(w,o)=>{
    const a=flower(w),d=1-a
    const x=to.ears.x
    const y=to.ears.y
    o.position.set(-15.917*d+x*a+3.171*Math.sin(5*Math.PI*a)*d,
      y*a+(13.917+2.717*Math.cos(5*Math.PI*a))*d,
      to.ears.z*a+3.71*d)
    o.scale.setScalar((.719+.281*d)*w.cue(30.71,33.131))
    o.rotation.set(.117*d*Math.sin(w.t*2.13),.31*d*Math.cos(.731*w.t),.731+.137*Math.sin(w.t*.731)+tau*3*a)
  }})
}

/** An original paper fish and two short painted waves run inside a
 * deep wooden cabinet. The fish swims across, turns and rises. */
function television(w:World,pins:Pin[]){
  const paint=pigment(w,'wood')
  w.piece('The little television',pins,(b,l)=>{
    for(const s of [-1,1]){
      twig(b,ink,[s*3.317,.137,0],[s*2.931,1.317,0],.231,.317)
      rod(b,[0,5.13,-.719],[s*1.719,6.317,-.717],.073,ink)
      l.ball(.117,lemon,[s*1.719,6.317,-.717],1,7)
    }
    b.box(8.719,4.617,2.617,berry,[0,2.931,0])
    b.box(8.317,4.191,.413,cream,[0,2.931,1.317])
    b.box(6.731,3.831,.291,ink,[-.617,2.931,1.571])
    for(let j=0;j<3;j++){
      const y=1.713+j*1.131
      b.cyl(.391,.391,.371,teal,[3.391,y,1.73],up,11)
      b.box(.431,.093,.317,cream,[3.391,y,1.831],tilt(-.391*j))
    }
    for(const y of [1.517,1.917])stem(l,mint,t=>[6.17*t-3.731,y+.117*Math.sin(31.31*t),1.891],.083,57,5)
    for(const x of [-2.91,.717])hoop(l,blue,x,3.71,1.87,.213,.213,.057)
  },{far:157,pigment:paint,emission:w.lens(picture),motion:(w,o)=>{
    o.position.y=-5.231*(1-show(w))
    o.scale.setScalar(show(w))
  }})
  w.piece('A fish in the picture',pins,(_,l)=>{
    l.ball(.813,lemon,[0,0,0],[1.13,.731,.219],17)
    l.ball(.213,ink,[.391,.137,.173],[1,1,.171],11)
    l.ball(.083,milk,[.437,.171,.209],1,7)
    for(const s of [-1,1])triangle(l,rose,[-.571,0,.073],[-1.171,.517*s,.073],[-1.131,0,.113])
    stem(l,rose,t=>[-.131+.131*Math.sin(Math.PI*t),(t-.5)*1.113,.191],.09,11,5)
  },{far:157,emission:w.lens(w=>1.631*picture(w)),motion:(w,o)=>{
    const a=.931*w.t
    o.position.set(-.617+1.819*Math.sin(a),2.991+.419*Math.sin(2.19*a),2.037)
    o.rotation.set(0,Math.PI*smoothTurn(Math.cos(a)),.17*Math.sin(3.71*w.t))
    o.scale.setScalar(picture(w))
  }})
  halos(w,w.offset(pins,0,2.319,2.217),mint,13.13,9.731,.317,picture,157)
  w.glow(w.offset(pins,0,4.917,1.231),mint,14.31,w=>1.73*picture(w))
}

function smoothTurn(v:number){
  const t=Math.min(1,Math.max(0,.5-3.73*v))
  return t*t*(3-2*t)
}

export const pictureQuay:Place={
  number:118,id:'multiki',name:'The Picture Quay',accent:'#ffa6ce',duration:156.41,
  description:'A windblown flower finds a lilac kitten’s ear before two kittens settle in to watch a fish on an old television.',
  setting:{
    light:[[0x495387,0xc493bd,0x765b8f,0xffbf8d,.597,.147],[0x53a5db,0xffd89d,0xdda774,0xffcf7b,.317,.319],
      [0x623087,0xff849b,0xa44781,0xff8b83,.671,.157]],ground:['river',0x392d6b,0x5964a1],horizon:['city',0x33254c,0x734477],
    sky:'sun',disc:.093,air:'rain',lamps:'platform',wet:.891,haze:3.913,bearing:1.131,overcast:.271,changes:[.181,.237,.59,.661],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(39.17,p.sign*10.317,1,-.231,p.outer?.071:-.071))
    w.assembly(sites,157)
    const stage=w.offset(sites,0,floor,0)
    pier(w,sites)
    kitten(w,stage,-1)
    const violet=kitten(w,stage,1)
    yield
    blossom(w,stage,violet)
    television(w,w.offset(stage,0,0,4.317,.817))
    clusters(w,banks(w,2),[rose,milk,blue,lilac],teal)
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(37.31,p.sign*13.13,r.range(.917,1.37),-.231)),
      {wall:0xd78173,band:berry,trim:teal,pane:lemon,bays:5,floors:5,balconies:true,power:warm})
    w.glow(w.offset(sites,0,12.317,7.137),rose,21.73,w=>1.731*together(w))
    w.play(w=>{w.brush.sparks.value=(.71+.317*w.strength)*(1-sunshine(w))*(1-show(w))})
    w.clouds(w=>.817-.671*sunshine(w)-.531*show(w))
  },
}
