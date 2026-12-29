import {Vector3} from 'three'
import {banks,belt,conifers,fir,forestEdge} from '../flora'
import {hoop,leaf,loft,ring,stem,surface,triangle,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {thread} from '../thread'
import {tau,type Pin,type Place,type V,type World} from '../world'

const bark=0x382939,wood=0x653426,cedar=0x87412b,copper=0xad7341,sage=0x356051,red=0xff2f49,cream=0xffd894
const trees=[0x17272c,0x1e3639,0x385146]
const way=(w:World)=>.091+.187*w.cue(11.93,30.71)+.213*w.cue(34.39,43.31)+
  .217*w.cue(61.71,88.97)+.11*w.cue(95.47,109.39)+.182*w.cue(141.71,156.13)
const storm=(w:World)=>w.cue(60.31,76.67)*(1-w.cue(116.39,128.13))+w.cue(141.63,153.17)
const power=(w:World)=>1.137+.731*storm(w)+.31*w.strength

/** Raising each contour above the page lets the needle come through
 * the surface twice per stitch, even in a raking view from the road. */
function height(x:number,y:number){
  const g=(x:number,y:number,d:number)=>Math.exp(-(x*x+y*y)*d)
  const rise=g(x-4.71,y-5.19,.081)+g(x+6.13,y-11.79,.13)+.73*g(x-9.117,y-14.311,.119)
  return 1.31+3.31*rise+.31*Math.sin(y*1.317+x*.69)+.19*Math.sin(x*1.917-y*.431)
}
const u=(t:number)=>-10.97+21.94*t
const v=(t:number)=>5.713+4.871*Math.sin(3.11*t)+2.31*Math.sin(11.37*t+.4)+.291*Math.cos(25*t)

function route(t:number,p:Vector3){
  const x=u(t),y=v(t)
  p.set(x,y,height(x,y)+.31+.539*Math.sin(t*tau*14))
}

function contours(w:World){
  const mat=pigment(w,'cloth')
  const compile=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'album-trail-map'
  mat.onBeforeCompile=(s,r)=>{
    compile.call(mat,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      float level=swatch.z*3.137;
      float aa=fwidth(level);
      float detail=1.-smoothstep(.39,1.13,aa);
      float line=(1.-smoothstep(.031,.071+.47*aa,abs(fract(level)-.5)))*detail;
      vec2 tile=abs(fract(swatch.xy*.217)-.5);
      float grid=1.-smoothstep(.003,.017,min(tile.x,tile.y));
      float snow=smoothstep(3.11,4.23,swatch.z+.317*rock.g);
      vec3 ground=mix(vec3(.03,.091,.079),vec3(.217,.17,.119),smoothstep(1.39,3.47,swatch.z));
      vec3 maps=mix(ground,vec3(.391,.41,.31),snow);
      outgoingLight=outgoingLight*(.31+.69*snow)+maps*(.31+grainFine.b*.17);
      outgoingLight+=vec3(.237,.173,.071)*line+vec3(.131,.171,.119)*grid;
      #include <opaque_fragment>
    `)
  }
  return mat
}

function map(w:World,base:Pin[]){
  w.piece('Relief map',base,b=>{
    surface(b,sage,81,55,(s,t)=>{
      const x=25.17*(s-.5),y=2.19+15.71*t
      return [x,y,height(x,y)]
    })
  },{far:191,pigment:contours(w)})
  w.piece('A fork in the trail',base,(b,l)=>{
    b.box(25.73,16.31,1.131,cedar,[0,10.173,-.091])
    for(const s of [-1,1]){
      twig(b,bark,[s*12.917,-1.31,-.731],[s*12.917,19.917,-.731],.917,.619,9)
      b.box(.739,16.193,1.931,cedar,[s*12.913,10.117,.917])
      b.box(26.139,.619,1.719,copper,[0,9.971+s*8.079,.817])
      l.box(.093,16.391,.173,cream,[s*12.93,10.113,1.839])
      for(const y of [2.13,17.91])b.ball(.283,cream,[s*12.931,y,1.739],1,7)
    }
    for(let j=0;j<23;j++){
      const t=j/22,x=u(.413)*(1-t)+4.17*t,y=v(.413)*(1-t)+5.137*t+.537*Math.sin(3*Math.PI*t)
      l.ball(.119,cream,[x,y,height(x,y)+.089],1,6)
    }
    // A pair of ears and a long angular snout mark the old dead end.
    for(const s of [-1,1]){
      triangle(b,bark,[4.17,5.73,5.19],[4.17+1.471*s,6.939,5.219],[4.17+1.091*s,4.57,5.271])
      triangle(b,cedar,[4.17,5.73,5.19],[4.17+1.091*s,4.57,5.271],[4.17,3.617,5.739])
      l.ball(.13,red,[4.17+.537*s,5.17,5.391],[1.61,.671,.931],7)
    }
    b.ball(.21,bark,[4.17,3.61,5.73],1,7)
    for(let j=0;j<15;j++){
      const x=-10.79+j*1.537,y=15.137+.71*Math.cos(j),z=height(x,y)+.097
      for(let k=0;k<3;k++)triangle(b,trees[k],[x-.631+.113*k,y+.539*k,z],
        [x+.631-.113*k,y+.539*k,z],[x,y+1.219+.519*k,z+.51])
    }
  },{far:191,pigment:pigment(w,'wood')})
  thread(w,'Fourteen embroidered stitches',base,(w,t,p)=>route(Math.min(t,way(w)),p),red,.177,power,117,163)
  const tip=new Vector3()
  w.piece('Wayfinding needle',base,(b,l)=>{
    hoop(b,cream,0,0,0,.427,.769,.143)
    hoop(l,red,0,0,.121,.371,.671,.051)
    twig(b,0xf5eada,[0,.617,0],[0,6.113,0],.237,.013,7,2.31)
    twig(l,cream,[0,.717,.193],[0,6.073,0],.051,.013,5)
  },{far:163,margin:31,pigment:pigment(w,'foil'),emission:w.lens(power),motion:(w,o)=>{
    route(way(w),tip)
    o.position.copy(tip)
    o.rotation.set(1.117+.131*Math.sin(.933*w.t),.113,-.637+1.273*way(w))
  }})
  w.glow(w.offset(base,0,11.137,9.173),cream,21.731,w=>.73+.391*storm(w))
}

function basket(w:World,pins:Pin[]){
  w.piece('Pastries in a willow basket',pins,(b,l)=>{
    loft(b,cedar,[[-.391,2.379],[.31,2.431],[3.17,3.171],[3.17,2.913],[1.31,2.31]])
    for(let j=0;j<13;j++){
      const y=.119+j*.261,r=2.391+y*.239
      stem(b,j%3?copper:0x8f5429,t=>{
        const a=t*tau,d=r+.071*Math.cos(13*a+j*Math.PI)
        return [d*Math.sin(a),y,d*Math.cos(a)]
      },.131,77,5)
    }
    for(let j=0;j<26;j++){
      const a=j*tau/26
      twig(b,wood,[2.47*Math.sin(a),.137,2.47*Math.cos(a)],[3.239*Math.sin(a),3.37,3.239*Math.cos(a)],.087,.087,5)
    }
    ring(b,copper,0,3.31,0,3.217,3.217,.173)
    hoop(b,copper,0,3.173,0,3.139,3.917,.173,0,Math.PI)
    for(let j=0;j<7;j++){
      const x=j?1.937*Math.cos(j*tau/6):0,z=j?1.937*Math.sin(j*tau/6):0,y=j?3.237:4.113
      b.ball(1.13,0xdc8135,[x,y,z],[1,.73,.913],11)
      for(const s of [-1,0,1])stem(l,cream,t=>[x+s*.319,y+.719+.079*Math.sin(t*Math.PI),z+t-.391],.039,7,5)
    }
  },{far:137,pigment:pigment(w,'wood'),motion:(w,o)=>{
    o.scale.setScalar(w.cue(19.73,22.87))
    o.rotation.y=.171*w.cue(61,77)
  }})
}

export const stitchedTrail:Place={
  number:81,id:'ne-skhodi-s-dorozhki',name:'The Stitched Trail',accent:'#ff5b6a',duration:190.102,
  description:'A silver needle takes fourteen scarlet stitches across a relief map, skipping the marked trail.',
  setting:{
    light:[[0x162138,0xd67344,0x5b4b49,0xff9c55,.693,.237],[0x140d23,0x741d35,0x422133,0xe03243,.919,.113],
      [0x362036,0xb64439,0x68313d,0xf16943,.817,.217]],ground:['sod',0x19252c,0x452e31],horizon:['forest',0x162333,0x673943],
    sky:'crescent',air:'leaves',lamps:'bough',wet:.639,haze:3.739,overcast:.461,bearing:1.19,changes:[.217,.39,.71,.821],
  },
  *build(w){
    const base=w.row(p=>p.feature()&&p.at(33.919,p.sign*11.713,1,-.13,p.outer?.113:-.113))
    w.assembly(base,173)
    map(w,base)
    yield
    basket(w,w.offset(base,-8.731,0,10.317))
    forestEdge(w,trees,31.39)
    conifers(w,belt(w,5,49.13,4.13),trees,undefined,21.917)
    w.piece('Unmarked trail',w.row((p,r)=>!p.feature()&&p.at(27.37,p.sign*11.13,r.range(.81,1.37),-.31)),(b,l)=>{
      fir(b,7389,17.391,3.71,bark,trees)
      for(const s of [-1,1]){
        twig(b,cedar,[s*4.31,-.47,4.13],[s*4.31,5.317,4.13],.319,.231,7)
        b.box(3.391,.973,.23,copper,[s*4.31,4.531,4.391])
        triangle(l,cream,[s*5.91,4.97,4.51],[s*6.739,4.53,4.51],[s*5.91,4.13,4.51])
      }
    },{far:172})
    w.piece('Berry brambles',banks(w,3),(b,l)=>{
      for(let j=0;j<9;j++){
        const c:V=[1.39*Math.cos(j),.91+.37*Math.sin(j),1.13*Math.sin(j)]
        leaf(b,sage,[0,-.113,0],c,.31,.37)
        l.ball(.137,j%2?red:cream,c,1,7)
      }
    },{far:79})
    mist(w,0x933348,.37,w=>.191+.731*storm(w))
  },
}
