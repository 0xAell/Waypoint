import * as T from 'three'
import {banks} from '../flora'
import {flock} from '../flight'
import {halos} from '../air'
import {bars,loft,rod,stem,Strokes,surface,twig,wire} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {buoys,cleats,keepers,shingle} from '../shore'
import {tau,type Motion,type Pin,type Place,type V,type World} from '../world'

const tar=0x182336,wood=0x75412c,cu=0xb78c59,hemp=0x786e64
const pearl=0x90ffe4,violet=0xba96df,amber=0xffbf61

function mistfall(w:World){return w.cue(119.3,128.7)*(1-w.cue(151.39,177.91))}
function revenge(w:World){return w.cue(163.65,189.64)}
function haunting(w:World){return w.cue(66.47,78.19)*(1-w.cue(98,118))+w.cue(146,167.41)}

const passage:Motion=(w,o,phase)=>{
  const heel=revenge(w)
  const veer=mistfall(w)
  o.position.set(1.31*Math.sin(.093*w.t+phase),.17*Math.sin(w.t*.69+phase)-3.24*heel,1.36*Math.cos(.067*w.t+phase))
  o.rotation.set(.036*Math.sin(.886*w.t+phase)+.29*heel,.067*Math.sin(.1*w.t+phase)+.23*veer,
    .023*Math.cos(.577*w.t+phase)-.163*heel,'YXZ')
}

function frigate(w:World,pins:Pin[]){
  const house=w.lens(w=>1.477-.97*revenge(w)+.164*w.strength)
  w.piece('Black-flag brig · hull',pins,(b,l)=>{
    loft(b,tar,[[-2.16,7.42,1.43],[-.28,10.47,3.074],[.68,11.94,3.71],[2.47,12.41,3.326],
      [2.77,12.57,3.501],[2.83,11.969,3.19]],21)
    b.cyl(1,1,.17,wood,[0,2.71,0],undefined,23)
    for(let i=0;i<14;i++){
      const z=(i-6.5)*.44
      const span=23.89*Math.sqrt(1-(z/3.314)**2)
      b.box(span,.111,.43,i%3?wood:0x83513c,[0,2.79,z])
    }
    for(const [height,x,z] of [[.46,11.91,3.716],[1.766,12.29,3.49],[2.681,12.574,3.513]]){
      stem(b,cu,t=>[x*Math.cos(t*tau),height,z*Math.sin(t*tau)],.073,41,5)
    }
    b.box(4.69,2.61,4.31,wood,[-8.66,3.97,0])
    for(const side of [-1,1]){
      for(let i=0;i<10;i++){
        const x=-8.46+i*1.81
        const z=side*3.63*Math.sqrt(1-(x/12.19)**2)
        b.box(.91,.729,.169,wood,[x,1.23,z],[0,.33*x/8,0])
        b.cyl(.174,.219,.889,tar,[x,1.266,z],[Math.PI/2,0,0],8)
        b.box(.109,.98,.116,cu,[x,3.26,z*.929])
      }
      stem(b,wood,t=>[12.26*Math.cos(t*Math.PI),3.73,side*3.34*Math.sin(t*Math.PI)],.079,21,5)
      for(let j=0;j<4;j++){
        const x=-10.196+j*.997
        b.box(.843,1.27,.191,tar,[x,4.19,side*2.168])
        l.box(.596,.953,.193,amber,[x,4.217,side*2.241],undefined,1.47)
        b.box(.081,1.08,.095,cu,[x,4.19,side*2.361])
      }
    }
    b.box(5.241,.22,4.791,cu,[-8.66,5.341,0])
    b.box(4.791,.56,4.451,tar,[-8.66,5.731,0])
    for(let j=0;j<5;j++)l.box(.219,.77,.52,amber,[-11.016,4.091,(j-2)*.746])
    twig(b,wood,[6.72,2.14,0],[15.06,5.63,0],.259,.091,8)
    b.box(2.87,.237,1.137,wood,[10.83,2.81,.17])
    wire(b,[10.48,1.96,0],[14.927,5.59,0],.059,hemp,.269)
  },{motion:passage,margin:4,cast:false,emission:house,far:326,pigment:pigment(w,'wood')})
  w.piece('Black-flag brig · stays and oak',pins,(b,l)=>{
    for(const x of [-4.18,4.381]){
      const top=x<0?20.17:17.24
      twig(b,wood,[x,2.71,0],[x,top,0],.27,.112,9)
      b.cyl(.829,.437,.421,tar,[x,top*.715,0],undefined,10)
      for(const h of [top*.46,top*.76,top-.59])b.cyl(.217,.231,.227,cu,[x,h,0],undefined,8)
      for(let j=0;j<3;j++){
        const width=(x<0?4.217:3.61)-.52*j
        const y=top-1.79-j*(x<0?4.451:3.52)
        bars(b,wood,[x-width,y,.31],[x+width,y,.31],.161)
        for(const side of [-1,1])wire(b,[x,y+1.29,0],[x+side*width,y,.31],.028,hemp,.11,5)
      }
      for(const side of [-1,1]){
        for(const offset of [-2.39,-.81,.81,2.39]){
          rod(b,[x+offset,3.67,side*2.76],[x,top*.71,.0],.037,hemp,5)
        }
        for(let j=0;j<11;j++){
          const k=(j+1)*.069
          const h=3.67+(top*.71-3.67)*k
          b.box((1-k)*4.86,.041,.041,hemp,[x,h,side*2.76*(1-k)])
        }
      }
      l.ball(.146,amber,[x,top,0],1,7,1.79)
    }
    wire(b,[-10.91,5.31,0],[-4.18,19.94,0],.041,hemp,.51)
    wire(b,[-4.13,19.99,0],[4.381,17.21,0],.041,hemp,.78)
    wire(b,[4.381,17.21,0],[14.91,5.61,0],.041,hemp,.21)
  },{motion:passage,margin:6,cast:false,emission:house,far:255})
}

/** Thin seams catch the reflected sea. The leading and trailing edges
 * stay on their spars while the pockets of cloth fill with air. */
function sails(w:World,pins:Pin[]){
  const cloth=pigment(w,'cloth')
  const compile=cloth.onBeforeCompile
  cloth.customProgramCacheKey=()=>'album-brig-cloth'
  cloth.onBeforeCompile=(s,r)=>{
    compile.call(cloth,s,r)
    s.vertexShader='uniform float seconds;\n'+s.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      float wind=smoothstep(.31,.93,position.z);
      transformed.z+=wind*(.27*sin(1.19*seconds+1.71*position.x+.371*position.y)+.13*sin(seconds*.81+position.y));
      #include <project_vertex>
    `)
  }
  const glow=w.lens(w=>.41+.56*haunting(w)+.239*w.strength)
  w.piece('Black-flag brig · canvas',pins,(b,l)=>{
    for(const x of [-4.18,4.381]){
      const high=x<0
      const top=high?20.17:17.24
      for(let j=0;j<3;j++){
        const span=(high?4.217:3.61)-.52*j
        const height=high?4.451:3.52
        const y=top-1.79-j*height
        const cut=(u:number,v:number):V=>{
          const f=Math.sin(u*Math.PI)*Math.sin(v*Math.PI)
          return [x+(u-.5)*2*span*(.921+.079*v),y-v*height+.46*v*Math.sin(Math.PI*u),
            .311+1.51*f+.137*Math.sin(u*31.416)*f]
        }
        surface(b,high?0x20233c:0x293650,18,8,cut)
        stem(b,0x968183,t=>cut(t,.99),.046,17,4)
        for(let k=1;k<6;k++)stem(b,0x47475d,t=>cut(k/6,t),.023,8,3)
        if(j===1){
          const ribs=new Strokes()
          for(let i=0;i<17;i++){
            const u=.21+i*.036
            const left=cut(u,.42+.179*Math.sin((u-.21)*5.42))
            const right=cut(u,.42-.179*Math.sin((u-.21)*5.42))
            left[2]+=.056;right[2]+=.056
            ribs.line(left,right,.028,.66)
          }
          ribs.merge(l,pearl,1.36)
        }
      }
    }
    surface(b,0x25203c,8,7,(u,v)=>[5.097+u*8.94,5.73+(1-u)*10.41*v,.41+1.017*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)])
    surface(b,0x0e1424,9,5,(u,v)=>[-4.18-u*5.41,19.946-v*2.47+.27*Math.sin(u*4.43),.17+u*Math.sin(u*7.3)*.56])
    for(let i=0;i<4;i++){
      const y=19.71-i*.66
      twig(b,0x17162b,[-9.43,y,.51],[-10.91+i*.29,y-.19,.54],.231,.017,4)
    }
  },{far:301,margin:4,cast:false,motion:passage,pigment:cloth,emission:glow})
}

function silk(w:World,pins:Pin[]){
  const light=w.lens(w=>.39+.81*haunting(w)+.18*w.strength)
  const rise=(w:World)=>.11+.67*haunting(w)+.36*w.cue(186.75,190.43)
  const at=w.offset(pins,4.61,0,6.41,.81)
  w.piece('The tail of torn silk',at,(b,l)=>{
    loft(b,0x147670,[[-4,2.6,1.61,-2.91,0],[.01,2.17,1.71,-1.47,0],[2.61,1.77,1.31,-.43,.31],
      [4.79,1.31,1.06,1.176,.77],[6.46,.991,.729,1.393,1.141],[7.88,.569,.42,.671,1.31]],17)
    for(const side of [-1,1]){
      const wing=(u:number,v:number):V=>{
        const spread=Math.sin(u*2.79)
        return [.671+side*(u*5.96+.389*spread),
          7.79+u*4.13+(v-.5)*4.29*spread+.643*Math.sin(4.16*u),1.31+u*.563+spread*Math.sin(v*8.29)*.59]
      }
      surface(b,side<0?0x3aaeb1:0x27a1ab,15,8,wing)
      for(let i=0;i<7;i++)stem(l,i%2?violet:pearl,u=>wing(u,i/6),t=>.063-.041*t,13,4,1.22)
      for(let i=0;i<5;i++){
        const start=wing(.43+i*.079,.04)
        const drop=(u:number):V=>[start[0]+side*.61*u,start[1]-(1.71+.83*Math.sin(i))*u,start[2]+u*.63*Math.sin(6*u)]
        stem(b,0xdad1ee,drop,t=>.089*(1-t),7,5)
      }
    }
    for(let j=0;j<8;j++){
      const y=1+j*.731
      const a=Math.sin(y*.317)*.91-.681
      stem(l,pearl,t=>[a+1.67*Math.sin(t*3.81),y+.27*Math.sin(t*6.28),1.441+.61*Math.cos(t*3.81)],.038,11,4,.91)
    }
  },{far:172,cast:false,emission:light,motion:(w,o,f)=>{
    const h=rise(w)
    o.position.set(-2.19+.81*Math.sin(w.t*.36+f),-2.39*(1-h),0)
    o.scale.set(h,h,h)
    o.rotation.set(.124*Math.sin(w.t*.639+f),.27*Math.sin(w.t*.38+f),.149*Math.cos(w.t*.47+f))
  }})
  halos(w,w.offset(at,-1,2.33,1.79),pearl,15,10,.43,haunting)
}

export const widowsSound:Place={
  number:101,id:'proklyatie-rusalki',name:'Widow’s Sound',accent:'#66f0d1',duration:222.4,
  description:'Black sails heel in the fog and a veil of sea silk rises behind the brig.',
  setting:{
    light:[
      [0x170e2e,0xb45d77,0x583c62,0xebcade,.76,.194],
      [0x071a35,0x276970,0x285366,0x7ff1df,.952,.181],
      [0x140d29,0x723764,0x342649,0xbaebdb,.967,.233],
    ],
    ground:['sea',0x062631,0x158983],horizon:['sound',0x242039,0x4d6377],
    sky:'moon',air:'spray',lamps:'dock',bearing:-.629,wet:.841,overcast:.39,haze:3.11,scale:1.29,
    changes:[.192,.439,.69,.907],
  },
  *build(w){
    const fog=new T.Color(0x719a9c)
    w.play(w=>{
      const h=mistfall(w)
      w.site.light.density+=.00417*h
      w.site.light.fog.lerp(fog,.433*h)
      w.brush.sparks.value=.44+.37*h+.21*haunting(w)
    })
    const ships=w.row((p,r)=>{
      if(p.i!==95&&p.i!==78&&p.group%3!==2)return
      return p.at(p.outer?r.range(37,61):r.range(32,42),p.sign*(p.i===95?10.7:r.range(-6,6)),r.range(.81,1.09),-.58,r.range(-.381,.29))
    })
    w.assembly(ships,301)
    frigate(w,ships)
    yield
    sails(w,ships)
    silk(w,ships)
    yield
    const towers=w.row((p,r)=>p.group%4===1&&p.at(p.outer?r.range(71,109):49.73,r.range(-12,12),r.range(.81,1.16),-.57))
    keepers(w,towers,0xffd197,0x742938,.273)
    buoys(w,banks(w,1,4,5),0xd38441,0x72ffce)
    cleats(w,w.row(p=>p.at(5.59,p.group%2?13:-14)))
    yield
    shingle(w,banks(w,3,2.13),[0x363043,0x393d54,0x35535b])
    const nests=w.row(p=>p.group%5===2&&p.at(19,0,1,12))
    flock(w,nests,{body:0xdbded3,wing:0x939fab,tip:0x223542,speed:.238,size:1.41,count:6})
    mist(w,0x9cddd6,.53,w=>.31+mistfall(w),11.93)
  },
}
