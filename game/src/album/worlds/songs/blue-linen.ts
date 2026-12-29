import {halos} from '../air'
import {apartments} from '../buildings'
import {banks,belt,orchard} from '../flora'
import {hoop,loft,rod,stem,Strokes,surface,triangle,twig,wire} from '../forms'
import {clusters} from '../garden'
import {pigment} from '../pigment'
import {tau,up,type Pin,type Place,type V,type World} from '../world'

const milk=0xfff1db,blue=0x467cc1,sky=0x8ec7ee,silk=0x1f436f,iron=0x24314b,brass=0xb6794f,gold=0xffc05f,blossom=0xffd5da
const dreaming=(w:World)=>w.cue(75.91,79.39)*(1-w.cue(125.73,145.41))+w.cue(167.73,171.33)
const light=(w:World)=>.39+.813*dreaming(w)+.191*w.strength
const mouth=11.731

function shirt(w:World,pins:Pin[]){
  w.piece('Washing line',pins,(b,l)=>{
    for(const s of [-1,1]){
      const x=s*13.771
      b.cyl(.23,.617,24.37,iron,[x,11.817,-.731],undefined,9)
      b.cyl(.931,.931,.391,brass,[x,22.93,-.731],undefined,9)
      b.cyl(.119,.839,1.13,iron,[x,24.86,-.731],undefined,9)
      l.cyl(.643,.78,1.17,gold,[x,23.69,-.731],undefined,9)
      rod(b,[x,18.317,-.731],[0,18.317,0],.061,iron)
      rod(b,[0,19.991,0],[s*7.23,16.47,0],.211,brass)
    }
    wire(b,[-13.77,23.611,-.731],[13.77,23.611,-.731],.103,iron,1.91)
    rod(b,[0,19.39,0],[0,21.391,-.17],.173,brass)
    hoop(b,brass,.91,21.371,-.317,.917,.917,.163,-.31,3.731)
  },{far:217,emission:w.lens(light)})
  w.piece('Blue shirt and breast pocket',pins,(b,l)=>{
    loft(b,blue,[[1.83,6.817,1.079],[3.319,6.431,1.13],[8.73,5.919,1.173],[12.71,6.137,1.379],
      [15.613,6.731,1.671],[16.597,6.791,1.519],[18.39,2.47,1.531],[18.71,2.339,1.431]],31)
    for(const s of [-1,1]){
      const sleeve=(u:number,t:number):V=>{
        const a=u*tau,d=1.97-.93*t+.139*Math.sin(19*t)
        return [s*(6.419+3.53*t+d*Math.sin(a)),15.371-11.471*t,.371*t+d*.791*Math.cos(a)]
      }
      surface(b,blue,19,17,sleeve)
      stem(b,sky,t=>sleeve(.11,t),.043,19,4)
      b.cyl(1.39,1.171,1.73,silk,[s*9.93,4.111,.419],[0,0,s*.091],13)
      b.cyl(.197,.197,.139,milk,[s*9.93,4.191,1.739],up,11)
      triangle(b,sky,[0,15.831,1.61],[s*2.11,18.731,1.391],[s*4.79,16.537,1.719])
      triangle(b,sky,[0,15.831,1.61],[s*4.79,16.537,1.719],[s*2.31,14.713,1.861])
      stem(b,milk,t=>[s*(.241+4.19*t),15.831+.593*t,1.79],.067,9,5)
      stem(b,sky,t=>[s*(4.91+.19*Math.sin(t*4.91)),2.17+11.31*t,.839+.17*Math.cos(t*4)],.071,17)
    }
    b.box(.813,13.69,.431,silk,[0,8.837,1.417])
    for(let i=0;i<8;i++){
      const y=2.971+i*1.677
      b.cyl(.231,.231,.137,milk,[0,y,1.691],up,13)
      for(const s of [-1,1])b.ball(.057,iron,[.087*s,y,1.771],1,5)
    }
    b.cyl(2.57,2.731,.691,silk,[0,18.477,0],undefined,19)
    const pocket=(u:number,v:number):V=>[.739+4.91*u,mouth-3.79*v-.97*(1-Math.abs(2*u-1))*v,
      1.611+.913*Math.sin(u*Math.PI)*(.37+.63*(1-v))]
    surface(b,silk,16,6,pocket)
    const seams=new Strokes()
    for(let j=0;j<23;j++){
      const u=j/23
      for(const v of [.047,.933])seams.line(pocket(u,v),pocket(u+.027,v),.071)
    }
    for(const u of [.03,.97])for(let j=0;j<17;j++)seams.line(pocket(u,j/17),pocket(u,j/17+.033),.051)
    seams.merge(l,sky,.731)
    b.cyl(.391,.391,.231,milk,[3.19,10.37,2.339],up,13)
    b.box(.931,.191,.211,milk,[3.19,10.279,2.33])
  },{far:183,pigment:pigment(w,'cloth'),emission:w.lens(light)})
}

function pocketCity(w:World,pins:Pin[]){
  const origin=w.offset(pins,3.17,mouth-.531,2.039)
  w.piece('The city in her pocket',origin,(b,l)=>{
    const trellis=new Strokes()
    for(const s of [-1,1]){
      const base=s*1.91
      const p=(t:number):V=>[base*(1-.901*Math.sqrt(t)),7.17*t,.093]
      stem(b,brass,p,t=>.231-.139*t,21,5)
      for(let j=1;j<14;j++){
        const u=j/14
        const [x,y,z]=p(u),[a,h]=p(u+.071)
        trellis.line([x,y,z],[-a,h,z],.067)
      }
      l.ball(.119,gold,[base,0,.231],1,7)
      for(let j=0;j<4;j++){
        b.box(.51,1.173,.37,silk,[s*(1.467+.479*j),.37,.271])
        l.box(.219,.377,.451,gold,[s*(1.467+.479*j),.571,.331])
      }
    }
    trellis.merge(b,brass)
    for(const [length,y] of [[2.59,1.917],[1.793,3.311],[1.073,6.419]]){
      b.box(length,.231,.431,iron,[0,y,.017])
      l.box(length*.917,.083,.473,gold,[0,y+.139,.023],undefined,1.719)
    }
    twig(b,brass,[0,6.431,.01],[0,8.171,.01],.211,.071,7)
    l.ball(.231,gold,[0,8.131,0],1,8,2.31)
    hoop(b,gold,0,.27,.31,1.471,1.471,.113,0,Math.PI)
  },{far:161,emission:w.lens(light),motion:(w,o)=>{o.scale.y=dreaming(w)}})
  halos(w,w.offset(origin,0,7.99,.311),gold,5.39,5.39,.437,dreaming)
  w.glow(w.offset(origin,.17,4.719,2.971),gold,8.137,w=>2.17*dreaming(w))
  const touches=[75.91,89.63,167.93,181.69]
  w.piece('Four cherry petals',origin.flatMap(p=>touches.map(()=>p)),(b,l)=>{
    const shape=(u:number,v:number):V=>{
      const x=2*u-1,notch=.317*Math.cos(2*x*Math.PI)
      return [x*1.29*Math.sin(v*Math.PI)**.417,3.171*v-.37+notch*v*v,.331*x*x+.319*Math.sin(v*Math.PI)]
    }
    surface(b,milk,13,11,shape,2.43)
    for(const u of [.21,.497,.83])stem(l,blossom,t=>shape(u,t),.059,11,4)
  },{far:161,margin:17,pigment:pigment(w,'cloth'),emission:w.lens(light),motion:(w,o,f,i)=>{
    const j=i%4,t=(w.seconds-touches[j]+5.91)/6.491
    if(t<0||t>1){o.scale.setScalar(0);return}
    const s=j%2?1:-1,u=1-t,a=13.71*t+f
    o.position.set(s*(1.17+9.11*u+3.31*u*Math.sin(a)),15.31*u-1.39,1.73*u)
    o.rotation.set(.47*Math.sin(a),1.11*u*Math.cos(a),.31+u*1.19*Math.sin(a))
    o.scale.setScalar(Math.min(1,t*9,u*5))
  }})
}

export const blueLinen:Place={
  number:66,id:'blizhe',name:'Pocket Paris',accent:'#ffc7d3',duration:204.637,
  description:'Four cherry petals drift into a blue shirt pocket, where a tiny Paris rises above the hem.',
  setting:{
    light:[[0x25334f,0xdd8193,0x916c85,0xffd2c5,.641,.193],[0x152353,0x636eae,0x625d91,0xafc6fb,.849,.331],
      [0x374173,0xf99598,0xad7789,0xffdbb7,.511,.173]],ground:['garden',0x334347,0x627557],horizon:['city',0x323351,0x655276],
    sky:'moon',air:'petals',lamps:'gas',haze:3.57,wet:.491,overcast:.23,bearing:.841,changes:[.197,.357,.731,.873],
  },
  *build(w){
    const pins=w.row(p=>p.feature()&&p.at(29.13,p.sign*13.573,1,-.217,p.outer?.217:-.217))
    shirt(w,pins)
    pocketCity(w,pins)
    w.glow(w.offset(pins,-4.13,11.137,6.147),sky,24.31,w=>.897+.63*dreaming(w))
    yield
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(29.33,p.sign*4.731,r.range(.691,1.193),-.171)),
      {wall:0xd6c5b8,band:silk,pane:gold,trim:brass,floors:4,bays:5,balconies:true})
    orchard(w,belt(w,3,41.37,5.79,1.13,2.171),0x493145,[blossom,milk,0xf6a5ad],milk)
    clusters(w,banks(w,3),[blossom,milk,0xd77598])
    w.play(w=>{w.brush.sparks.value=.29+1.37*dreaming(w)})
  },
}
