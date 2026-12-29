import {halos} from '../air'
import {ringX,ringZ} from '../canter'
import {banks,belt,conifers,forestEdge} from '../flora'
import {boulder,ring,rod,stem,Strokes,surface,twig} from '../forms'
import {flame} from '../hearth'
import {mist,vapour} from '../mist'
import {pigment} from '../pigment'
import {riders} from '../riders'
import {tau,type Pin,type Place,type World} from '../world'

const rock=0x463744,shadow=0x221e32,slate=0x503044,wood=0x6d392d,red=0xea2c21,amber=0xff9547
const noon=(w:World)=>w.cue(23.71,30.91)*(1-w.cue(51.61,66.91))+
  w.cue(75.17,83.11)*(1-w.cue(98.81,114.91))+w.cue(119.71,128.91)*(1-w.cue(142.31,152.13))+
  w.cue(154.41,160.31)*(1-w.cue(181.91,191.79))
const flameHeight=(w:World)=>.39+.71*noon(w)+.157*w.strength
const level=(w:World)=>.731+.691*noon(w)+.191*w.strength
const top=6.471
const rx=ringX*1.157,rz=ringZ*1.157
function ridge(w:World,pins:Pin[]){
  w.piece('Palisade ridge',pins,(b,l)=>{
    // The outside of the crag is cleft by fire. Keep the running
    // surface continuous, with room for the outside hooves at a bend.
    function rim(a:number){
      return 1.043+.051*Math.sin(a*13)+.019*Math.sin(24*a)+.019*Math.sin(39*a)
    }
    surface(b,rock,121,6,(u,v)=>{
      const a=u*tau
      const r=rim(a)+.117*(1-v)+.037*Math.sin(v*7.31+9*a)*Math.sin(v*Math.PI)
      return [rx*r*Math.cos(a),v*(top+1.39)-1.39,rz*r*Math.sin(a)]
    })
    surface(b,0x744834,121,1,(u,v)=>{
      const a=u*tau
      return [v*rx*rim(a)*Math.cos(a),top,v*rz*rim(a)*Math.sin(a)]
    })
    for(let j=0;j<19;j++){
      const a=(j*2.391)%tau,x=Math.cos(a),z=Math.sin(a)
      const reach=2.13+.39*Math.sin(2.17*j)
      boulder(b,j%2?rock:shadow,[rx*rim(a)*x,3.19,rz*rim(a)*z],[2.93,3.069,2.71],5819+j,8)
      stem(l,red,t=>{
        const r=rim(a)+.131+t*.051+.013*Math.sin(t*7.91+j)
        return [rx*r*x+t*.39*z,5.31-reach*t,rz*r*z-.571*t*x]
      },t=>.049*(1-.71*t),13,4,.87)
    }
    for(let j=0;j<37;j++){
      const a=j*tau/37,x=Math.cos(a),z=Math.sin(a),h=3.311+1.439*Math.sin(j*3.731)
      boulder(b,j%2?slate:shadow,[x*rx,.371,z*rz],[2.27,h,2.571],5801+j,7)
      if(j%2){
        const u=x*(rx+1.19),v=z*(rz+1.19)
        twig(b,wood,[u,-.931,v],[u,4.971,v],.571,.311,7)
        twig(b,wood,[u,4.971,v],[u,5.87,v],.331,.021,7)
        l.box(.107,.647,.139,red,[u+.39*x,4.37,v+.37*z])
      }
    }
    for(let j=0;j<3;j++)ring(b,shadow,0,top+.013,0,ringX+.411*(j-1),ringZ+.411*(j-1),.031,1,57)
  },{far:201,pigment:pigment(w,'stone'),emission:w.lens(level)})
  const centre=w.offset(pins,0,top,0)
  riders(w,centre,level)
  // Leave the trodden ellipse open. Both the ashes and the tower stand
  // inside the horses’ paths, far enough back to read against the rider.
  w.piece('Pike brazier',centre,b=>{
    b.cyl(2.841,3.71,1.71,shadow,[0,.831,0],undefined,17)
    for(let i=0;i<11;i++){
      const a=i*tau/11,x=Math.cos(a),z=Math.sin(a)
      twig(b,wood,[x*2.731,.91,z*2.731],[x*1.317,3.71,z*1.317],.313,.207,7)
      rod(b,[x*2.731,.931,z*2.733],[x*3.17,4.717,z*3.17],.139,shadow)
    }
    ring(b,shadow,0,2.713,0,2.97,2.97,.169)
  },{far:181,pigment:pigment(w,'wood')})
  const pit=w.offset(centre,0,2.39,0,2.319)
  flame(w,pit,flameHeight)
  vapour(w,'Palisade smoke',pit,0x4e303f,4.73,8.319,.34,level)
  halos(w,w.offset(centre,0,4.619,0),red,21.79,17.319,.379,flameHeight)
  w.glow(w.offset(centre,0,5.131,0),amber,23.93,w=>2.71*level(w))
  w.glow(w.offset(centre,0,7.491,16.91),0xffbc87,23.731,w=>1.31*level(w))
}
function watch(w:World,sites:Pin[]){
  w.piece('Hunting watches',sites,(b,l)=>{
    const braces=new Strokes()
    for(const s of [-1,1])for(const d of [-1,1]){
      twig(b,wood,[s*2.931,-.719,d*2.931],[s*1.93,12.93,d*1.93],.27,.171,7)
      for(let j=0;j<3;j++){
        braces.line([s*2.39,j*2.81,d*2.31],[s*2.39,(j+1)*2.81,-d*2.31],.119)
        braces.line([s*2.39,j*2.81,d*2.31],[-s*2.39,(j+1)*2.81,d*2.31],.119)
      }
    }
    braces.merge(b,wood)
    b.box(6.793,.831,6.91,wood,[0,8.73,0])
    b.box(5.31,2.137,5.31,shadow,[0,10.171,0])
    b.cyl(.173,5.391,3.71,shadow,[0,14.61,0],[0,.791,0],4)
    l.box(4.13,1.231,4.13,amber,[0,11.91,0])
    b.box(6.93,.391,6.91,wood,[0,12.69,0])
    for(let i=0;i<15;i++){
      const x=(i-7)*1.117
      twig(b,wood,[x,-.31,4.731],[x,3.17+.191*(i%3),4.731],.479,.319,7)
      twig(b,0x97533c,[x,3.11+.191*(i%3),4.731],[x,4.017+.191*(i%3),4.731],.331,.011,7)
    }
  },{far:191,emission:w.lens(level)})
}
export const blackNoon:Place={
  number:58,id:'wild-hunt',name:'Black Noon',accent:'#ff7953',duration:192.203,
  description:'Three cloaked riders gallop above a burning palisade, quickening four times under an eclipse.',
  setting:{
    light:[[0x301c34,0xd85539,0x733c45,0xff9851,.721,.137],[0x160f22,0x922439,0x522638,0xf54238,.917,.231],
      [0x241323,0xde5934,0x8d3f35,0xff7541,.839,.147]],ground:['basalt',0x271d28,0x72433b],horizon:['ridge',0x262133,0x643043],
    sky:'eclipse',air:'embers',lamps:'copper',wet:.873,haze:3.51,bearing:1.271,changes:[.119,.179,.681,.831],
  },
  *build(w){
    const plots=w.row(p=>p.feature()&&p.at(34.171,p.sign*7.913,1,-.231,p.outer?.091:-.091))
    ridge(w,plots)
    yield
    watch(w,w.row((p,r)=>!p.feature()&&p.at(21.31,-p.sign*14.91,r.range(.831,1.263),-.31)))
    const trees=[0x1e1724,0x372438,0x563342]
    conifers(w,belt(w,2,51.37,6.73,.913,1.413),trees,undefined,17)
    forestEdge(w,trees,27.13)
    w.piece('Scorched stakes',banks(w,2),b=>{
      for(let j=0;j<7;j++)twig(b,j%2?shadow:wood,[j*.71,-.37,0],[j*.71+.317,1.39+.713*Math.sin(j),.19],.117,.017,7)
    },{far:89})
    mist(w,0xcc633e,.31,w=>.437+.419*noon(w))
    w.play(w=>{w.brush.sparks.value=level(w)})
  },
}
