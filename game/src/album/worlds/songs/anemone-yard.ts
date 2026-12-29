import {halos} from '../air'
import {lace} from '../fabric'
import {banks,forestEdge,orchard} from '../flora'
import {hoop,leaf,loft,ring,rod,stem,surface,twig} from '../forms'
import {clusters} from '../garden'
import {brilliant} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,tilt,type Pin,type Place,type V,type World} from '../world'

const moss=0x23443f,flax=0xf1e8d6,iron=0x171f2b,marble=0x768c89,ink=0x263449
const gold=0xf1b13f,mint=0x91ffe2,scarlet=0xc3174b
const door=(w:World)=>w.cue(57.47,65.73)*(1-w.cue(79.31,92.17))+w.cue(132.41,141.49)*(1-w.cue(178.07,183.11))
const pulse=(w:World)=>w.cue(49.711,56.39)*(1-w.cue(126.91,134.7))
const oath=(w:World)=>w.cue(87.179,96.47)*(1-w.cue(166.61,182.71))
const night=(w:World)=>.327+.931*door(w)+.419*pulse(w)

function entrance(w:World,p:Pin[]){
  w.piece('Stone piers and clematis',p,(b,l)=>{
    b.box(19.417,.931,7.17,marble,[0,.091,-.17])
    for(let i=0;i<3;i++)b.box(14.71,.217,1.071,marble,[0,.471-i*.17,3.91+i*1.071])
    for(const s of [-1,1]){
      const x=s*7.19
      b.box(2.147,12.71,2.73,marble,[x,5.87,0])
      b.box(2.879,1.071,3.17,ink,[x,.939,0])
      b.box(3.117,.419,3.291,ink,[x,12.19,0])
      b.box(2.79,.417,3.173,marble,[x,12.569,0])
      b.cyl(.971,1.271,.819,marble,[x,13.077,0],undefined,8)
      b.ball(.841,ink,[x,14.091,0],[1,1.19,1],9)
      twig(b,iron,[x,14.31,0],[x,16.111,0],.437,.009,6)
      l.box(1.11,6.619,.177,mint,[x,6.617,1.383],undefined,.791)
      for(let i=0;i<17;i++){
        const y=1.39+i*.697
        const d=i%2?s:-s
        leaf(b,i%3?moss:0x5b7543,[x,y,1.737],[x+d*1.337,y+1.13,2.091],.487,.131,d*.59)
      }
      stem(b,moss,t=>[x+.367*Math.sin(31*t),.87+11.171*t,1.731],.119,39)
      for(let k=0;k<4;k++){
        const u=x+s*(2.031+k*.817)
        rod(b,[u,.17,0],[u,5.31-k*.491,.131],.109,iron,5)
      }
      for(const y of [1.37,3.39])rod(b,[x,y,.117],[x+s*4.611,y,.117],.109,iron,5)
    }
    for(const d of [-1,1]){
      hoop(b,iron,0,11.93,d*.643,7.37,6.417,.193,0,Math.PI,1,31)
      hoop(b,marble,0,11.93,d*.643,6.731,5.81,.119,0,Math.PI,1,31)
    }
    for(let i=0;i<17;i++){
      const a=(i+.5)*Math.PI/17
      const x=7.09*Math.cos(a),y=11.93+6.11*Math.sin(a)
      rod(b,[x,y,-.639],[x,y,.641],.079,marble,5)
      hoop(b,iron,x,y,.611,.237,.237,.071,0,tau,1,9)
      if(i%3===1)l.ball(.143,mint,[x,y,.671],1,7,1.437)
    }
  },{far:203,pigment:pigment(w,'stone'),emission:w.lens(night)})
  for(const s of [-1,1])w.piece('Garden latch '+s,w.offset(p,6.17*s,.57,1.331), (b,l)=>{
    for(let i=0;i<9;i++){
      const x=-s*(.393+i*.693),h=10.471-2.131*Math.sin(i*.38)
      rod(b,[x,0,0],[x,h,0],.093,iron,6)
      twig(b,iron,[x,h-.17,0],[x,h+.933,0],.239,.003,5)
      if(i<8)hoop(b,marble,x-.347*s,4.131,.021,.349,1.47,.069,0,tau,1,15)
      if(i%2===0)l.ball(.139,mint,[x,h-.17,0],1,7,1.73)
    }
    for(const y of [.391,1.73,6.641,7.417])b.box(6.07,.261,.217,iron,[-3.03*s,y,0])
    b.box(.819,1.141,.371,ink,[-5.53*s,4.131,0])
    b.ball(.221,gold,[-5.41*s,4.277,.317],1,8)
  },{far:169,margin:9,pigment:pigment(w,'foil'),emission:w.lens(night),
    motion:(w,o)=>{o.rotation.y=s*1.419*door(w)}})
}

function veil(w:World,pins:Pin[]){
  const edge=(u:number,v:number):V=>[(u-.5)*(1.41+7.731*v),-v*(10.91-.27*Math.cos(u*43.981)),
    .231+(.257+.43*v)*Math.sin(u*31.417+v*.919)+.91*v*v]
  const lacework=lace(w,11,w=>.237+1.69*door(w))
  w.piece('Violet lace',pins,b=>{
    surface(b,flax,49,33,edge)
    for(const s of [0,1])stem(b,mint,t=>edge(s,t),.071,23,5)
    for(const y of [.91,.97,1])stem(b,flax,t=>edge(t,y),.057,51,5)
  },{far:146,cast:false,pigment:lacework})
  w.piece('Gold band with star cut',pins,(b,l)=>{
    hoop(b,gold,0,0,0,2.631,2.631,.257)
    hoop(l,0xffc95a,0,0,.221,2.633,2.633,.041,0,tau,1.973)
    brilliant(b,mint,[0,2.971,.11],[.881,1.017,.893],11,.17)
    for(const s of [-1,1]){
      rod(b,[0,2.471,.11],[s*.71,3.617,.17],.091,gold)
      for(let i=0;i<5;i++)b.box(.419,.167,.397,gold,[s*(.661+.321*i),2.491-.211*i,.11],tilt(-s*.437))
    }
  },{far:171,margin:4,pigment:pigment(w,'foil'),emission:w.lens(w=>.21+1.391*oath(w)),
    motion:(w,o,f)=>{
      o.rotation.set(.21,.317+.471*Math.sin(.27*w.t+f),-.231+.41*oath(w))
      o.position.set(0,.137+1.419*oath(w),.573)
    }})
  halos(w,pins,mint,14.931,11.41,.29,night)
  w.glow(w.offset(pins,0,-5.91,2.17),0x53d9e1,11.631,w=>1.81*night(w))
}

export const anemone:Place={
  number:29,id:'trup-nevesty',name:'Anemone Yard',accent:'#9cdccb',duration:205.288,
  description:'Past the scarlet anemones, two iron gates part for an empty lace veil and close for the last time.',
  setting:{
    light:[[0x0d2023,0x3e6654,0x3e635c,0xafe0bd,.871,.191],[0x17284b,0x8c5579,0x675c73,0xffafd9,.793,.337],
      [0x0c1527,0x223943,0x243447,0x89b5c7,.979,.119]],ground:['moor',0x122423,0x424c3c],
    horizon:['forest',0x17282b,0x3c5858],air:'leaves',sky:'moon',lamps:'gas',wet:.713,haze:4.621,bearing:1.19,
  },
  *build(w){
    const yard=w.row(p=>p.feature()&&p.at(23.91,p.sign*14.079,1,-.191,p.outer?.133:-.133))
    entrance(w,yard)
    veil(w,w.offset(yard,0,12.497,-.771))
    yield
    const posts=w.row((p,r)=>p.at(12.91,-p.sign*13.41,r.range(.831,1.47),-.13))
    w.piece('Buried urns',posts,(b,l)=>{
      loft(b,marble,[[-.641,1.231],[.413,1.091],[.681,.557],[1.17,.531],[2.41,1.47],[2.79,1.631],[3.29,1.19]],11)
      ring(b,iron,0,3.173,0,1.341,1.341,.131,1,12)
      for(let i=0;i<9;i++){
        const a=i*2.399
        const x=Math.cos(a),z=Math.sin(a)
        rod(b,[x*.217,3.11,z*.337],[x,3.811,z],.061,moss,5)
        for(let k=0;k<7;k++)b.ball(.243,scarlet,[x+.271*Math.cos(k*.891),3.79+.27*Math.sin(k*.891),z],[1,1,.51],6)
        l.ball(.143,0xf4ac49,[x,3.793,z+.173],1,6,1.419)
      }
    },{far:116,emission:w.lens(night)})
    clusters(w,banks(w,2),[scarlet,flax,0x512444])
    orchard(w,w.row((p,r)=>p.at(p.feature()?43:29,-p.sign*17,r.range(1.37,2.391),-.77)),iron,[ink,marble],undefined,true)
    forestEdge(w,[0x132634,0x0f3536,0x31514c],21)
    mist(w,0x84b9b4,.419,w=>.391+door(w))
  }
}
