import {halos} from '../air'
import {apartments} from '../buildings'
import {banks,belt,orchard} from '../flora'
import {hoop,loft,ring,rod,stem,wire} from '../forms'
import {vapour} from '../mist'
import {pigment} from '../pigment'
import {table} from '../rooms'
import {beam} from '../shore'
import {tau,tilt,up,type Pin,type Place,type World} from '../world'

const sky=0x3381aa,ivory=0xffefc3,rose=0xb32836,copper=0xc07447,iron=0x342c49,tea=0xcf6829
const pours=[16.37,59.17,72.93,143.13,156.91]
function pouring(w:World){
  let tilt=0
  for(const t of pours)tilt+=w.cue(t-1.37,t+.49)*(1-w.cue(t+2.71,t+4.17))
  return tilt
}
const turn=(w:World)=>Math.PI*(w.cue(34.17,38.91)+w.cue(65.87,69.31)+w.cue(116.31,119.71)+w.cue(149.91,153.31))
const show=(w:World)=>w.cue(17.79,19.37)*(1-w.cue(43.17,51.71))+w.cue(60.67,62.61)*(1-w.cue(99.1,107.4))+w.cue(144.71,146.61)
const rain=(w:World)=>1-w.cue(19.71,21.39)+w.cue(46.91,55.39)*(1-w.cue(62.77,64.79))+
  w.cue(69.91,73.41)*(1-w.cue(76.31,78.17))+w.cue(129.39,138.73)*(1-w.cue(146.61,148.37))+
  w.cue(153.37,156.91)*(1-w.cue(160.31,162.41))

function footage(t:number){
  return Math.min(29.41,Math.max(0,t-17.79))+Math.min(42.371,Math.max(0,t-60.67))+Math.max(0,t-144.71)
}
function breakfast(w:World,sites:Pin[]){
  w.piece('Maple table',sites,b=>{
    table(b,0,-.53,0,25.31,2.973,11.931,0x925842)
    b.box(21.57,.13,10.731,ivory,[0,2.481,0])
    for(let i=0;i<19;i++)b.box(.19,.019,10.73,i%2?rose:sky,[-9.63+i*1.073,2.557,0])
    for(const d of [-1,1])b.box(21.49,.039,.091,rose,[0,2.591,d*5.121])
  },{far:181,pigment:pigment(w,'wood')})
  const lip=w.offset(sites,0,7.553,1.073)
  w.piece('Blue enamel teapot',lip,b=>{
    loft(b,sky,[[-4.93,1.731],[-4.61,2.19],[-3.91,2.57],[-2.61,2.78],[-1.31,2.41],[-.71,1.591],
      [-.493,1.639]].map(([h,r])=>[h,r,r,-5.191,0]),29)
    for(const h of [-4.61,-.617])ring(b,ivory,-5.191,h,0,h<-1?2.221:1.651,h<-1?2.221:1.651,.117)
    b.ball(1.681,ivory,[-5.191,-.47,0],[1,.33,1],17)
    b.ball(.393,copper,[-5.191,.227,0],1,11)
    hoop(b,sky,-7.413,-2.19,0,1.993,1.737,.27,1.079,4.131)
    stem(b,sky,t=>[-3.417*(1-t),-2.731*(1-t)-.49*Math.sin(t*tau),0],t=>.927-.553*t,27,13)
    ring(b,ivory,0,0,0,.39,.39,.11)
    for(let j=0;j<13;j++){
      const a=j*tau/13
      b.ball(.31,ivory,[-5.191+2.671*Math.cos(a),-2.387,2.671*Math.sin(a)],[1,1.173,1],9)
    }
  },{far:171,pigment:pigment(w,'foil'),motion:(w,o)=>{o.rotation.z=-.719*pouring(w)}})
  w.piece('Ribbon of tea',lip,(b,l)=>{
    stem(b,tea,t=>[.29*t*(1-t),-2.64*t,0],t=>.153-.071*t,13,9)
    stem(l,0xffb431,t=>[.29*t*(1-t),-2.64*t,.141-.071*t],.039,13,4)
  },{far:141,motion:(w,o)=>{
    const u=Math.max(0,(pouring(w)-.59)/.41)
    o.scale.set(Math.sqrt(u),u,Math.sqrt(u))
  }})
  w.piece('Turning tea tray',w.offset(sites,2.119,2.59,1.073),b=>{
    b.cyl(4.19,4.17,.193,copper,[0,.113,0],undefined,29)
    for(const s of [-1,1]){
      const x=2.119*s,c=s>0?rose:sky
      b.cyl(1.91,1.619,.19,ivory,[x,.239,0],undefined,19)
      b.cyl(1.367,1.091,2.093,c,[x,1.359,0],undefined,21)
      ring(b,ivory,x,2.417,0,1.319,1.319,.093)
      b.cyl(1.309,1.307,.051,0x592d23,[x,2.409,0],undefined,19)
      hoop(b,c,x+s*1.263,1.419,0,.577,.671,.147)
    }
  },{far:161,pigment:pigment(w,'foil'),motion:(w,o)=>{o.rotation.y=turn(w)}})
  vapour(w,'Tea steam',w.offset(sites,0,4.93,1.073),0xffdcb3,3.71,6.41,.417,w=>.193+.731*show(w)+.73*pouring(w))
}
function cinema(w:World,sites:Pin[]){
  w.piece('Projector',sites,(b,l)=>{
    for(const s of [-1,1]){
      rod(b,[9.39+s*1.93,2.47,-1.37],[9.39,6.771,-1.37],.193,copper)
      rod(b,[9.39,6.31,-1.27],[9.39+s*2.31,10.13,-1.27],.219,iron)
    }
    b.box(5.71,3.731,3.11,iron,[9.39,6.69,-1.37])
    for(let i=0;i<11;i++)b.box(.237,1.739,.173,copper,[7.331+i*.413,6.571,.19])
    b.cyl(.67,.97,1.61,iron,[5.97,7.19,-1.37],tilt(-1.571),17)
    l.cyl(.89,.89,.17,ivory,[5.13,7.19,-1.37],tilt(-1.571),17,1.713)
    wire(b,[10.61,5.41,-1.31],[10.119,2.53,-1.91],.059,iron,.73)
  },{far:161,emission:w.lens(w=>.17+show(w))})
  const discs=w.offset(sites,7.08,10.13,-1.27).concat(w.offset(sites,11.7,10.13,-1.27))
  w.piece('Twin reels',discs,b=>{
    b.cyl(1.391,1.39,1.213,iron,[0,0,0],up,21)
    for(const s of [-1,1]){
      hoop(b,copper,0,0,s*.641,2.091,2.091,.129)
      for(let i=0;i<6;i++){
        const a=i*tau/6
        rod(b,[0,0,s*.641],[2.09*Math.cos(a),2.09*Math.sin(a),s*.641],.153,copper,7)
      }
    }
    b.cyl(.371,.371,1.491,ivory,[0,0,0],up,9)
  },{far:157,motion:(w,o)=>{o.rotation.z=footage(w.t)*.871}})
  const pins=w.offset(sites,5.121,7.19,-1.37)
  halos(w,pins,ivory,8.39,8.39,.47,show)
  beam(w,pins,ivory,17.319,3.331,(_w,o)=>{o.rotation.y=-1.571},w=>.39*show(w))
  w.glow(w.offset(sites,2.133,6.87,3.419),0xffb744,14.31,w=>.371+show(w))
}
export const fivePours:Place={
  number:46,id:'ne-perezhivay',name:'The Teatime Cinema',accent:'#ffcb75',duration:197.805,
  description:'A blue pot pours five rounds of tea while a projector lights the steam and the rain passes.',
  setting:{
    light:[[0x20223d,0x60597a,0x4e5263,0x93aaff,.861,.123],[0x296182,0xfcb286,0xa57468,0xffbd7d,.491,.221],
      [0x286190,0x84c5df,0x6694a3,0xffdb7e,.159,.331]],ground:['paving',0x473753,0x77647a],horizon:['city',0x3b3951,0x54678f],
    sky:'sun',air:'rain',lamps:'gas',bearing:1.213,haze:3.819,wet:.917,changes:[.071,.167,.411,.659],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(22.91,p.sign*13.79,1,-.21,p.outer?.14:-.14))
    w.assembly(sites,161)
    breakfast(w,sites)
    cinema(w,sites)
    yield
    apartments(w,w.row((p,r)=>p.at(p.feature()?49:33,r.range(-7,7),[1.191,r.range(.67,1.31),1.171],-.31)),
      {wall:0x8a6063,band:iron,pane:0xffb459,floors:4,bays:7,balconies:true})
    orchard(w,belt(w,2,36.73,5.39),iron,[0x264544,0x3c7053,0x569268])
    w.piece('Folding café tables',banks(w,1),b=>table(b,0,-.09,0,1.571,1.137,1.119,0x995341),{far:93})
    w.clouds(w=>.13+.689*rain(w))
    w.play(w=>{w.brush.sparks.value=rain(w)})
  },
}
