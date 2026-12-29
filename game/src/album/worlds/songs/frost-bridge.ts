import {halos} from '../air'
import {banks,belt,conifers,forestEdge,scree} from '../flora'
import {boulder,hoop,rod,stem,surface,twig,wire} from '../forms'
import {flame} from '../hearth'
import {brilliant} from '../jewels'
import {mist,vapour} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const white=0xd0eff9,cyan=0x91dffb,iron=0x28283d,rose=0xbe334d,wood=0x794841,flint=0x605469
const burn=(w:World)=>w.cue(12.61,17.31)*(1-w.cue(24.93,31.47))
const loss=(w:World)=>w.cue(36.73,43.21)*(1-w.cue(58.71,67.37))+w.cue(112.79,122.13)*(1-w.cue(137.73,149.31))
const ash=(w:World)=>.071+1.31*burn(w)+.091*loss(w)
const ice=(w:World)=>.239+1.331*loss(w)+.191*w.strength
const blanket=(w:World)=>w.cue(61.37,78.37)*(1-w.cue(91.93,101.1))+w.cue(141.97,161.11)

function crossing(w:World,sites:Pin[]){
  w.piece('Black trestles',sites,(b,l)=>{
    for(const s of [-1,1]){
      for(const z of [-2.371,2.371]){
        for(const r of [11.71,15.881]){
          const x=r*s
          boulder(b,flint,[x,-.471,z],[2.77,2.83,3.319],Math.floor(41+x+z),7)
          b.box(.417,13.17,.471,iron,[x,5.391,z])
          b.cyl(.49,.541,.571,iron,[x,12.073,z],undefined,7)
          l.cyl(.353,.347,.49,rose,[x,12.61,z],undefined,7)
        }
        for(let i=0;i<2;i++)for(const d of [-1,1])
          rod(b,[s*(13.8+d*2.09),i*4.171,z],[s*(13.8-d*2.09),4.171*(i+1),z],.171,iron,7)
        b.box(9.41,.59,.49,iron,[s*14.261,8.417,z])
        wire(b,[s*11.71,11.91,z],[s*15.891,11.91,z],.069,wood,.69,9)
        wire(b,[s*11.71,11.91,z],[s*9.73,10.77,z],.071,wood,.29,7)
      }
      for(let i=0;i<11;i++){
        const x=s*(10.211+.839*i)
        b.box(.817,.319,5.67,i%2?wood:0x845449,[x,8.851,0])
        b.box(.791,.127,5.571,white,[x,9.071,0])
      }
    }
  },{far:197,pigment:pigment(w,'wood')})
  const n=23
  w.piece('Scorched bridge planks',sites.flatMap(p=>Array(n).fill(p)),(b,l)=>{
    b.box(.817,.317,5.67,wood,[0,0,0])
    for(const s of [-1,1]){
      b.box(.819,1.871,.111,iron,[0,.817,s*2.47])
      b.box(.811,.171,.159,wood,[0,1.793,s*2.47])
      l.box(.671,.163,.141,rose,[0,.931,s*2.47],undefined,1.59)
    }
    l.box(.693,.11,5.71,0xff992f,[0,.17,0],undefined,1.33)
  },{far:163,pigment:pigment(w,'wood'),emission:w.lens(ash),motion:(w,o,_f,i)=>{
    const j=i%n-11,start=18.311+Math.abs(j)*.847+.147*Math.sin(j*3.317)
    const t=Math.max(0,(w.seconds-start)/1.73)
    if(t>1){o.scale.setScalar(0);return}
    const fall=t*t
    o.position.set(.851*j+fall*.311*Math.sin(j),8.851-14.68*fall,1.413*t*Math.cos(7.91*j))
    o.rotation.set(t*3.67*Math.sin(1.71*j),t*.431,t*2.41*Math.cos(2.73*j))
  }})
  const pyre=sites.flatMap(p=>[-7.37,-3.79,0,3.79,7.37].flatMap(x=>w.offset([p],x,8.79,1.091,2.613)))
  flame(w,pyre,burn)
  vapour(w,'Snow and smoke',w.offset(sites,0,8.41,0),0x642e43,17.71,29,.59,burn)
  w.glow(w.offset(sites,0,7.33,0),0xff5233,16.917,w=>4.19*burn(w))
}

function flowers(w:World,sites:Pin[]){
  w.piece('Frost flowers',sites,(b,l)=>{
    for(let j=0;j<6;j++){
      const a=j*tau/6,x=Math.cos(a),y=Math.sin(a)
      const ray=(v:number,side=0):V=>[x*v+y*side,y*v-x*side,.231*v]
      twig(b,white,ray(.31),ray(6.171),.301,.073,7)
      for(const d of [-1,1]){
        for(let i=0;i<4;i++){
          const r=1.531+i*.891
          twig(l,cyan,ray(r),ray(r+.979,d*.773),.119,.041,6,.891)
        }
        surface(b,j%2?0x739cce:0x92b2d1,4,9,(u,v)=>ray(.49+3.459*v,d*u*Math.sin(v*Math.PI)**.917*1.139),1.47)
      }
      brilliant(l,cyan,ray(6.171),[.239,.241,.371],6)
    }
    brilliant(l,white,[0,0,.331],[.911,.881,.71],6)
    hoop(l,cyan,0,0,.57,1.113,1.113,.091)
  },{far:172,pigment:pigment(w,'snow'),emission:w.lens(ice),margin:11,motion:(w,o,f)=>{
    const open=loss(w)
    o.position.y=4.717+5.93*open
    o.scale.setScalar(.17+.89*open)
    o.rotation.set(-.517*(1-open),.291*Math.cos(.39*w.t+f),w.t*.161+f)
  }})
  w.piece('Blue thorn',sites,b=>{
    stem(b,iron,t=>[.693*Math.sin(t*6.28),11.17*t,0],t=>.193-.117*t,19)
    for(let i=1;i<=4;i++)twig(b,white,[.37,i*1.79,0],[2.31*(i%2?1:-1),i*1.79+1.893,.13],.17,.019,7)
  },{far:141,motion:(w,o)=>{o.scale.y=.431+.567*loss(w)}})
  halos(w,w.offset(sites,0,8.171,0),cyan,19.41,19.41,.439,ice)
}

export const frostBridge:Place={
  number:43,id:'umiray-na-moikh-rukakh',name:'Frost Bridge',accent:'#b3f0ff',duration:205.463,
  description:'A burning span drops plank by plank as two branching snow crystals flower through the wreckage.',
  setting:{
    light:[[0x36132d,0xc23847,0x723543,0xff7847,.79,.159],[0x172537,0x64778d,0x526175,0x94ccff,.931,.149],
      [0x27334a,0xc6d4de,0x9db3c9,0xcfe8ff,.613,.231]],
    sky:'storm',ground:['snow',0x465672,0xadb6cd],horizon:['forest',0x1c2939,0x29314a],
    air:'snow',lamps:'frost',wet:.71,bearing:1.281,haze:4.37,changes:[.091,.221,.577,.791],
  },
  *build(w){
    const sites=w.grade(w.row(p=>p.feature()&&p.at(27.19,p.sign*10.171,1,-.19,p.outer?.117:-.117)))
    w.assembly(sites,169)
    crossing(w,sites)
    flowers(w,w.offset(sites,-4.81,0,1.131).concat(w.offset(sites,5.17,0,-2.691,.79)))
    yield
    const tones=[0x203041,0x273a51,0x334864]
    conifers(w,belt(w,2,41.93,7.49,.771,1.63),tones,white)
    forestEdge(w,tones,21.17,white)
    scree(w,banks(w,2),[flint,iron,0x525f7e],true)
    mist(w,0xb8cbe7,.59,w=>.37+blanket(w),8.31)
    w.play(w=>{w.brush.sparks.value=.41+.87*blanket(w)})
  },
}
