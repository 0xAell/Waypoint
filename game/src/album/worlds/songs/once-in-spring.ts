import {halos} from '../air'
import {banks,belt,conifers,forestEdge} from '../flora'
import {boulder,leaf,ring,stem,Strokes,surface,twig} from '../forms'
import {clusters} from '../garden'
import {flame} from '../hearth'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,tilt,type Pin,type Place,type V,type World} from '../world'

const fern=0x2c784e,green=0x85c751,berry=0xcd184a,amber=0xff8e21,russet=0x6f3926,peat=0x302a34
const fire=(w:World)=>w.cue(8.97,15.71)*(1-w.cue(33.81,43.11))
const open=(w:World)=>w.cue(4.173,22.541)*(1-.53*w.cue(48.61,61.719))+
  .53*w.cue(91.14,104.29)-.679*w.cue(118.41,138.171)
const uproot=(w:World)=>w.cue(45.379,52.431)*(1-w.cue(69.11,87.17))+w.cue(109.137,116.971)*(1-.37*w.cue(143.11,157.61))
const light=(w:World)=>.137+1.517*fire(w)+.81*w.cue(96.41,104.871)

function crozier(w:World,site:Pin[],s:number){
  const count=29,segment=.71
  const leaflets=site.flatMap(p=>Array.from({length:count},()=>p))
  const pose=Array.from({length:count},()=>({x:0,y:0,a:0,width:1}))
  // March an arc by a fixed length. Even the tightly rolled tip has a
  // complete row of pinnae, each following its own piece of the rachis.
  w.play(w=>{
    const rolled=1-open(w)
    let x=s*.91,y=1.31+3.791*uproot(w)
    for(let j=0;j<count;j++){
      const t=(j+.5)/count
      const angle=s*(.137+.871*t+.531*t*t+8.971*rolled*t*t)+.093*Math.sin(w.t*.373+t*3.91)
      const p=pose[j]
      p.x=x;p.y=y;p.a=angle
      p.width=.193+1.041*(1-.59*rolled)*Math.sin(t*Math.PI)**.71
      x+=segment*Math.sin(angle)
      y+=segment*Math.cos(angle)
    }
  })
  w.piece('Fern fronds '+s,leaflets,(b,l)=>{
    twig(b,green,[0,-.079,0],[0,segment+.079,0],.171,.139,6)
    for(const d of [-1,1]){
      const end:V=[d*3.91,.93,.97]
      leaf(b,d>0?fern:0x387243,[0,.113,0],end,.361,.41,.179,11)
      stem(b,green,t=>[end[0]*t,.143+.819*t+.451*Math.sin(Math.PI*t),.977*t],.047,7,4)
      const veins=new Strokes()
      for(let k=1;k<9;k++){
        const t=k/10,h=.11+.817*t+.421*Math.sin(Math.PI*t)
        for(const q of [-1,1]){
          const a:V=[end[0]*t,h,.981*t]
          const p:V=[a[0]+d*.37,h+.079,.961*t+q*.361]
          veins.line(a,p,.027,.27)
        }
      }
      veins.merge(l,green,.97)
      l.ball(.071,amber,end,1,6,1.937)
    }
  },{far:162,margin:27,pigment:pigment(w,'cloth'),emission:w.lens(light),motion:(_w,o,_f,i)=>{
    const q=pose[i%count]
    o.position.set(q.x,q.y,0)
    o.rotation.z=-q.a
    o.scale.x=q.width
  }})
}

function bloom(w:World,sites:Pin[]){
  w.piece('Soil and exposed roots',sites,b=>{
    for(let i=0;i<19;i++){
      const angle=tau*i/19
      const x=Math.cos(angle),z=Math.sin(angle)
      stem(b,russet,t=>[(1+4.37*t)*x+.311*Math.sin(t*11.13+i),1.31-4.87*t,(1+3.41*t)*z],t=>.251-.207*t,13,6)
      if(i%2)twig(b,russet,[x*2.91,-.63,z*2.31],[x*4.47,-3.171,z*4.311],.17,.019,6)
      boulder(b,i%3?peat:russet,[x*1.73,.43,z*1.93],[1.49,1.37,1.491],297+i,7)
    }
    stem(b,fern,t=>[.53*Math.sin(t*7),6.71*t,0],t=>.311-.149*t,19)
    for(let i=0;i<11;i++){
      const a=tau*i/11,x=2.49*Math.cos(a),z=2.49*Math.sin(a)
      surface(b,i%3?berry:amber,7,7,(u,v)=>{
        const d=(u-.5)*Math.sin(v*Math.PI)*.571
        return [x*v+z*d,6.11+1.17*v+.691*v*v-(u-.5)**2*v,z*v-x*d]
      })
    }
  },{far:147,pigment:pigment(w,'wood'),margin:9,motion:(w,o)=>{o.position.y=3.791*uproot(w)}})
  const heat=w.offset(sites,0,6.41,.31,1.611)
  flame(w,heat,fire)
  halos(w,heat,berry,14.61,12.71,.413,fire)
  w.glow(heat,amber,13.49,w=>4.11*fire(w))
  w.piece('Stone inlay',sites,(b,l)=>{
    ring(l,amber,0,.21,0,7.71,7.71,.137,1,51)
    for(let i=0;i<18;i++){
      const a=tau*i/18,x=Math.sin(a)*8.91,z=Math.cos(a)*8.91
      boulder(b,i%3?0x505356:peat,[x,.13,z],[1.431,.931,1.313],9731+i,7)
      l.box(.191,.13,1.071,amber,[x,.817,z],tilt(-.23))
    }
  },{far:141,emission:w.lens(light)})
}

export const springFern:Place={
  number:38,id:'paporotnik',name:'Once in Spring',accent:'#b4eb60',duration:165.396,
  description:'Two fiddleheads uncoil over a fire flower, exposing the roots beneath their stone circle.',
  setting:{
    light:[[0x20132a,0xb12849,0x63273d,0xffbe67,.81,.173],[0x210f28,0x6e264d,0x53273f,0xff5087,.87,.231],
      [0x122b2b,0x3f854f,0x486d4c,0xc4fb61,.793,.343]],ground:['moor',0x272425,0x4f5129],horizon:['forest',0x1d2332,0x2d5644],
    air:'fireflies',lamps:'bough',sky:'crescent',wet:.741,bearing:-.419,haze:4.173,changes:[.181,.473,.561,.71],
  },
  *build(w){
    const plots=w.row(p=>p.feature()&&p.at(24.617,p.sign*13.717,1,-.217,p.outer?.177:-.177))
    w.assembly(plots,157)
    crozier(w,plots,-1)
    crozier(w,plots,1)
    bloom(w,plots)
    yield
    conifers(w,belt(w,2,43.31,5.91,.73,1.61),[0x1b3231,fern,0x2b6547],undefined,17)
    forestEdge(w,[0x14312f,0x274641,0x47503f],23)
    clusters(w,banks(w,3),[berry,green,amber])
    mist(w,0x96c69e,.347,w=>.33+.813*uproot(w))
  }
}
