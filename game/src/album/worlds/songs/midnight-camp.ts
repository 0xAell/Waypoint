import {halos} from '../air'
import {chair,firepit,grassShoulder} from '../camp'
import {banks,belt,conifers,forestEdge} from '../flora'
import {hoop,rod,stem,Strokes} from '../forms'
import {cup} from '../hearth'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,tilt,type Pin,type Place,type World} from '../world'

const gold=0xffab49,silver=0xa9defe,iron=0x322231
const firs=[0x132440,0x1d344b,0x20334a]
const call=(w:World)=>w.arc(.17,.221,.339,.416)+w.arc(.421,.471,.576,.647)+w.arc(.741,.807,.87,.959)
const last=(w:World)=>w.cue(140.61,154.7)
const fire=(w:World)=>.516+.93*call(w)-.201*last(w)+.179*w.strength

function hands(w:World,clocks:Pin[]){
  w.piece('Midnight suspended over the field',clocks,(b,l)=>{
    for(const side of [-1,1]){
      const paint=side>0?gold:silver
      hoop(b,iron,0,0,0,8.39,8.39,.144,side>0?Math.PI*.5:-Math.PI*.5,Math.PI,1,51)
      hoop(l,paint,0,0,.16,8.39,8.39,.069,side>0?Math.PI*.5:-Math.PI*.5,Math.PI,1.43,51)
      hoop(l,paint,0,0,-.11,7.21,7.21,.033,side>0?Math.PI*.5:-Math.PI*.5,Math.PI,.831,51)
      const stars=new Strokes()
      for(let i=0;i<30;i++){
        const a=i*tau/60
        const x=Math.sin(a)*side,y=Math.cos(a)
        const radius=i%5===0?.31:.121
        stars.line([7.51*x,7.51*y,.26],[8.09*x,8.09*y,.26],radius*.539,.63)
        if(i%5===0){
          const cx=x*8.97,cy=y*8.97
          stars.face([cx-radius,cy,.16],[cx,cy+radius*1.67,.16],[cx+radius,cy,.16])
          stars.face([cx-radius,cy,.16],[cx,cy-radius*1.67,.16],[cx+radius,cy,.16])
          l.ball(.117,paint,[cx,cy,.19],1,6,2.391)
        }
      }
      stars.merge(l,paint,2.17)
    }
    b.ball(.491,iron,[0,0,0],[1,1,.437],10)
    l.ball(.237,gold,[0,0,.363],1,10,2.11)
    for(const x of [-6.037,6.037])rod(b,[x,-5.671,0],[x,-12.96,0],.189,iron)
  },{far:146,emission:w.lens(w=>.771+.493*call(w))})
  for(const side of [-1,1]){
    const r=side>0?5.16:6.79,paint=side>0?silver:gold
    w.piece(side>0?'Silver hour':'Golden minute',clocks,(b,l)=>{
      b.box(.274,r+1.23,.161,iron,[0,r*.5-.615,.11*side])
      l.box(.117,r+.71,.081,paint,[0,r*.5-.349,.11*side+.114],undefined,1.731)
      l.box(.369,.369,.181,paint,[0,r,.11*side],tilt(Math.PI*.25),2.16)
      hoop(l,paint,0,-1.38,.11*side,.437,.437,.089)
    },{far:146,motion:(w,o)=>{
      const d=call(w)
      o.rotation.z=(1-d)*(side>0?1.04-.0131*w.t:4.61-.158*w.t)+side*(.037+last(w)*.381)
      o.position.z=.063
    }})
  }
  halos(w,w.offset(clocks,0,.71,.59),0xff9e49,16.46,16.41,.211,call)
}

export const midnightCamp:Place={
  number:5,id:'midnight-love',name:'Midnight Camp',accent:'#f7b565',duration:193.853,
  description:'Silver and gold clock hands nearly meet above the fire, where one folding chair turns away.',
  setting:{
    light:[[0x061832,0x265f8f,0x21446c,0xffbe72,.929,.143],[0x020921,0x17375b,0x162c4d,0x7fcdff,.997,.243],
      [0x050e26,0x67345b,0x372747,0xf28b61,.929,.081]],
    sky:'nebula',air:'embers',ground:['moor',0x0b202a,0x243647],horizon:['ridge',0x162238,0x354566],
    lamps:'lantern',wet:.346,haze:3.59,overcast:.127,bearing:-.73,scale:.87,
  },
  *build(w){
    const camps=w.row(p=>p.feature()&&p.at(17.61,p.sign*15.11,1,-.071,p.outer?.27:-.27))
    w.assembly(camps,149)
    hands(w,w.offset(camps,0,11.13,-12.41))
    yield
    const firelight=w.offset(camps,0,0,.47,1.61)
    firepit(w,firelight,fire)
    for(const s of [-1,1]){
      const seats=w.offset(camps,4.63*s,0,.33,1.61)
      w.piece('Two empty chairs',seats,b=>chair(b,s>0?0x385484:0xc34131,0xb98055),{
        pigment:pigment(w,'cloth'),far:147,motion:(w,o)=>{o.rotation.y=-s*.86+(s>0?1.031*last(w):0)},
      })
    }
    w.piece('Cold tea',w.offset(camps,-3.51,0,2.37),b=>{
      b.cyl(.71,.67,.991,0x57302c,[0,.31,0],undefined,9)
      cup(b,0,.83,0,.77)
      stem(b,0xd36846,t=>[.51,.741-.791*t,.24*Math.sin(t*4.71)],.071)
    },{far:91})
    yield
    forestEdge(w,firs,18)
    conifers(w,belt(w,2,38.71,5.86,1.07,1.77),firs,undefined,14.81,3.41)
    grassShoulder(w,banks(w,4),[0x273739,0x435943,0x85633b],.91)
    mist(w,0x5a8adb,.31,w=>.71+.41*last(w),4.916)
    w.play(w=>{w.brush.sparks.value=.41+.71*fire(w)})
  },
}
