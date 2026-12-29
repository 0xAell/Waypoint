import {halos} from '../air'
import {banks,belt,forestEdge,orchard} from '../flora'
import {boulder,rod,stem,surface,triangle,twig} from '../forms'
import {grain} from '../grain'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Motion,type Pin,type Place,type V,type World} from '../world'

const black=0x1a1126,blue=0x2e2645,white=0xfff0d5,ash=0x483440,steel=0xc4c6da,red=0xdb232c,gold=0xffc764,grainTone=0xc28039
const rift=(w:World)=>w.cue(245.23,249.11)
const approach=(w:World)=>w.cue(155.47,162.31)*(1-w.cue(247.31,251.49))
const harvest=(w:World)=>w.cue(29.91,33.31)*(1-w.cue(43.71,53.31))+w.cue(118.19,124.79)*(1-w.cue(132.59,141.91))+
  w.cue(194.89,201.79)*(1-w.cue(222.63,231.71))
const rush=(w:World)=>w.cue(230.91,238.11)
const light=(w:World)=>.371+.537*harvest(w)+.391*approach(w)+.339*w.strength

function fault(w:World,pins:Pin[]){
  const cut=(t:number)=>.691*Math.sin(t*11.931)+.371*Math.sin(t*47.71)
  for(const s of [-1,1])w.piece('Cleft half '+s,pins,(b,l)=>{
    const rim=(t:number,v:number):V=>[cut(t)+s*v*13.431,3.11,16.11*t-8.039]
    surface(b,0x735046,57,1,rim)
    surface(b,ash,57,1,(u,v)=>[cut(u),3.11-5.79*v,16.11*u-8.039])
    stem(l,red,t=>rim(t,.01),.083,51,5,2.13)
    for(let j=0;j<13;j++){
      const x=s*(.819+j*1.03)
      boulder(b,j%2?ash:blue,[x,.931,7.31],[1.73,2.071,1.47],711+j,7)
      if(j%2)boulder(b,black,[s*12.63,.71,j*1.23-7.31],[1.93,2.19,2.19],917+j,7)
    }
  },{far:173,pigment:pigment(w,'stone'),emission:w.lens(w=>.031+1.891*rift(w)),motion:(w,o)=>{
    o.position.x=2.79*s*rift(w)
    o.rotation.z=-s*.093*rift(w)
  }})
  w.glow(w.offset(pins,0,4.71,5.71),red,21.137,w=>4.73*rift(w))
}

function blade(w:World,pins:Pin[]){
  const base=w.offset(pins,-8.39,2.79,-1.331)
  w.piece('The harvest braid',base,(b,l)=>{
    twig(b,ash,[0,-.731,0],[2.39,18.31,0],.513,.291,9)
    for(const k of [3.671,8.919,13.391]){
      twig(b,ash,[.131*k,k,0],[2.371+.131*k,k+1.193,0],.273,.239,7)
      b.ball(.39,gold,[2.371+.131*k,k+1.193,0],1,8)
    }
    const edge=(t:number,v:number):V=>{
      const x=2.11+t*(17.93-1.39*v)
      return [x,17.417+2.79*Math.sin(t*Math.PI)-8.331*t*t+(1-v)*3.13*(1-t),-.711*t]
    }
    surface(b,steel,31,7,edge,1.37)
    stem(l,white,t=>edge(t,.971),.093,31,5,1.43)
    stem(b,black,t=>edge(t,.073),t=>.31-.261*t,31,6)
    b.cyl(.71,.837,3.91,black,[2.31,18.431,0],undefined,9)
    for(let j=0;j<3;j++){
      const path=(t:number):V=>{
        const a=28.273*t+tau*j/3
        return [1.79-.93*t+2.17*Math.sin(5.17*t)+.53*Math.sin(a),
          18.31-15.913*t,1.517+.57*Math.cos(2*a)]
      }
      stem(b,j===1?blue:black,path,t=>.71-.377*t,71,9)
      stem(l,j===1?gold:red,t=>{
        const [x,y,z]=path(t)
        return [x,y,z+.691-.377*t]
      },.037,71,4,.63)
    }
    const x=.86+2.17*Math.sin(5.17)
    b.cyl(.73,.79,.517,gold,[x,2.371,1.519],undefined,9)
    for(let j=0;j<7;j++)twig(b,black,[x,2.371,1.519],[x+(j-3)*.29,.47,1.331],.173,.079,7)
    l.ball(.317,red,[x,2.371,2.19],1,8,2.139)
  },{far:181,margin:17,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>{
    o.rotation.z=.191-.311*harvest(w)-.173*rush(w)+.057*Math.cos(.317*w.t)
    o.position.set(-2.79*rift(w),-.39*rift(w),0)
  }})
}

function paperSwan(w:World,pins:Pin[]){
  const pose:Motion=(w,o)=>{
    const k=approach(w)
    o.position.set(10.71-3.11*k-6.139*rush(w),5.13+.47*Math.sin(.79*w.t)-4.91*rift(w),2.671)
    o.rotation.set(-.13+.111*Math.cos(.93*w.t),.19*Math.sin(.47*w.t),.067*Math.sin(.317*w.t))
    o.scale.setScalar(k)
  }
  w.piece('Folded swan',pins,(b,l)=>{
    for(const s of [-1,1]){
      triangle(l,white,[-3.417,.97,0],[1.171,-.73,1.117*s],[4.317,1.13,0])
      triangle(l,white,[-3.417,.97,0],[1.171,-.73,1.117*s],[-1.417,-.873,0])
      triangle(l,white,[-3.417,.97,0],[-1.417,-.873,0],[-3.417,4.919,.43*s])
      triangle(l,white,[-2.197,3.739,.39*s],[-3.417,4.919,.43*s],[-4.39,4.071,0])
      triangle(b,red,[-4.39,4.071,0],[-3.51,4.79,s*.331],[-5.91,3.39,0])
      b.ball(.153,black,[-3.39,4.311,s*.413],1,6)
      rod(l,[-3.41,.931,0],[1.17,-.71,1.11*s],.059,gold)
    }
  },{far:163,margin:16,emission:w.lens(w=>.53+.419*light(w)),motion:pose})
  for(const s of [-1,1])w.piece('Folded wing '+s,pins,(b,l)=>{
    for(let j=0;j<6;j++){
      const a:V=[-.971+j*.431,.137,.671*s]
      const tip:V=[1.174+.391*j,4.791-.39*j,3.39*s]
      triangle(l,j%2?white:0xe1d7d1,a,tip,[tip[0]+1.331,tip[1]-.61,tip[2]])
      rod(b,a,tip,.049,gold)
    }
  },{far:163,margin:16,emission:w.lens(w=>.47+.391*light(w)),motion:(w,o,f,i,p)=>{
    pose(w,o,f,i,p)
    o.rotateX(s*(.391*Math.sin(w.t*2.13)-.39*rush(w)))
  }})
  halos(w,w.offset(pins,3.313,6.319,2.73),gold,15.391,11.731,.397,approach)
}
export const blackBraid:Place={
  number:71,id:'ya-tebya-naydu-acoustic',name:'Black Braid',accent:'#ffbd66',duration:266.89,
  description:'A paper swan crosses the wheat toward a braided scythe just before the ground breaks open.',
  setting:{
    light:[[0x353471,0xda915f,0x8c7173,0xffbe69,.593,.217],[0x211933,0x803643,0x5c3751,0xf86e41,.841,.117],
      [0x180d29,0xd51f38,0x71323b,0xff5c43,.917,.117]],ground:['sod',0x614931,0xa57139],horizon:['forest',0x211f36,0x643849],
    sky:'crescent',air:'ash',lamps:'copper',haze:3.57,wet:.37,bearing:1.337,changes:[.291,.483,.873,.927],
  },
  *build(w){
    const pins=w.row(p=>p.feature()&&p.at(34.39,p.sign*9.71,1,-.217,p.outer?.117:-.117))
    w.assembly(pins,173)
    fault(w,pins)
    blade(w,pins)
    paperSwan(w,pins)
    yield
    grain(w,banks(w,3,1.717,1.71),grainTone,gold,w=>.47+.791*harvest(w),light)
    grain(w,banks(w,3,2.31,11.731),0x925732,grainTone,light,undefined,43)
    orchard(w,belt(w,1,48.31,5.91,1.37,2.719),ash,[ash,black,blue],red,true)
    forestEdge(w,[black,0x402830,0x361d3a],19.71)
    mist(w,0xa76553,.231,w=>.217+.91*rift(w))
  },
}
