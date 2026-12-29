import {halos} from '../air'
import {apartments} from '../buildings'
import {orchard} from '../flora'
import {bars,rod,wire} from '../forms'
import {bench} from '../keepsakes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {envelope,lines,pillarBoxes} from '../post'
import {bogies} from '../rail'
import {up,type Pin,type Place,type World} from '../world'

const navy=0x183450,red=0xb22d21,cream=0xf5d9a2,trim=0xc18b53,ink=0x192132,amber=0xffc369
const wait=(w:World)=>w.arc(.193,.241,.693,.74)
const arrival=(w:World)=>-11.36+18.91*w.rise(.011,.192)-17.31*w.rise(.769,.987)
const lights=(w:World)=>.51+.661*wait(w)+.353*w.strength

function siding(w:World,rails:Pin[]){
  w.piece('Tram siding',rails,b=>{
    b.box(44.17,.671,5.36,0x584c4a,[0,-.23,0])
    b.box(23.17,.871,4.61,0x67666b,[1.991,-.06,4.761])
    b.box(23.11,.156,.271,cream,[1.941,.41,2.47])
    for(let i=0;i<37;i++)b.box(.241,.169,2.79,0x664535,[-21.06+i*1.17,.121,0])
    for(const z of [-.817,.817])b.box(44.13,.177,.161,0x8b8c99,[0,.28,z])
    b.box(44.91,.059,.059,ink,[0,4.871,0])
    for(const s of [-1,1]){
      b.box(.171,6.83,.233,navy,[s*16.961,2.431,-2.91])
      rod(b,[s*16.96,5.27,-2.91],[s*16.96,5.27,.661],.059,ink)
      rod(b,[s*16.96,4.03,-2.91],[s*16.96,5.27,-.11],.053,ink)
      b.cyl(.133,.134,.371,cream,[s*16.96,5.03,0],undefined,7)
      b.box(.339,.271,2.481,red,[s*21.11,1.37,0])
      bars(b,navy,[s*20.13,.281,.71],[s*21.11,1.31,.71],.17)
      bars(b,navy,[s*20.13,.281,-.71],[s*21.11,1.31,-.71],.17)
    }
    wire(b,[-16.96,5.79,-2.91],[16.96,5.79,-2.91],.043,ink,.581)
    bench(b,-5.73,.417,4.63,4.19,0x95593b,ink)
  },{far:181})
}

function streetcar(w:World,rails:Pin[]){
  w.piece('Round-window night tram',rails,(b,l)=>{
    bogies(b,4.57)
    b.box(13.86,.57,2.871,navy,[0,1.01,0])
    b.box(13.93,.61,2.861,red,[0,1.56,0])
    b.box(13.79,.179,2.924,cream,[0,1.82,0])
    b.box(13.77,.33,2.839,red,[0,3.163,0])
    b.box(13.91,.147,2.91,cream,[0,3.361,0])
    b.box(13.21,.19,2.51,navy,[0,3.527,0])
    b.box(7.69,.271,1.69,ink,[-1.47,3.743,0])
    b.box(12.61,1.56,2.379,ink,[0,2.411,0])
    for(let i=0;i<9;i++){
      const x=(i-4)*1.386
      b.box(.96,1.01,2.671,cream,[x,2.428,0])
      l.box(.811,.91,2.731,amber,[x,2.428,0],undefined,i%3?.97:1.46)
      b.box(.837,.044,2.811,navy,[x,2.64,0])
      b.box(.133,1.437,2.81,cream,[x-.657,2.371,0])
    }
    for(const d of [-1,1]){
      b.box(.67,1.37,2.81,red,[d*6.381,2.29,0])
      b.box(.931,1.14,2.691,0x315763,[d*6.411,2.46,0])
      b.box(.17,.341,2.91,ink,[d*6.931,.841,0])
      b.box(.123,1.61,.131,cream,[d*6.86,2.164,0])
      b.box(.14,.451,1.783,navy,[d*6.843,3.11,0])
      l.box(.139,.241,1.33,amber,[d*6.917,3.11,0])
      l.ball(.194,cream,[d*6.961,1.461,0],1,9,2.391)
      for(let i=0;i<2;i++){
        const z=d*.573
        rod(b,[2.531+i*.61,3.63,z],[3.39+i*.61,4.13,z],.044,ink)
        rod(b,[3.39+i*.61,4.13,z],[2.169+i*.61,4.48,z],.041,ink)
      }
      for(const s of [-1,1])b.cyl(.211,.211,.081,trim,[5.41*d,1.371,s*1.436],up,9)
    }
    b.box(.939,.081,1.71,ink,[2.44,4.46,0])
    b.box(1.99,1.73,.134,0x583a27,[4.01,1.941,1.391])
    l.box(1.797,1.73,.171,amber,[4.01,1.944,1.399],undefined,.981)
    for(let k=0;k<3;k++){
      b.box(1.86,.126,.16,ink,[4.01,1.119+k*.171,1.542])
      b.box(1.76,.063,.169,trim,[4.01,1.181+k*.171,1.542])
      b.torus(.113,.023,ink,[3.44+.571*k,2.613,1.501])
    }
    for(const q of [-1,1])rod(b,[4.01+q*.671,1.511,1.571],[4.01+q*.671,2.851,1.571],.041,navy,5)
    b.box(2.241,.143,.487,navy,[4.01,.817,1.447])
  },{far:221,margin:12,emission:w.lens(lights),pigment:pigment(w,'foil'),
    motion:(w,o)=>o.position.set(arrival(w),.369,0)})
  for(const s of [-1,1]){
    w.piece('Streetcar doors',rails,b=>{
      b.box(.957,2.213,.114,red,[0,1.951,1.626])
      b.box(.743,1.151,.137,0x223f54,[0,2.36,1.626])
      b.box(.076,1.431,.071,cream,[-.378*s,1.74,1.763])
    },{far:179,margin:14,motion:(w,o)=>o.position.set(arrival(w)+4.01+s*(.481+.861*wait(w)),.369,0)})
  }
  w.glow(w.offset(rails,11.41,2.29,2.47),amber,6.71,w=>1.97*wait(w))
}

export const returnPost:Place={
  number:8,id:'prosti-za-lyubov',name:'Return Post',accent:'#f59d7c',duration:211.534,
  description:'An unsent letter turns slowly under the wire as a red night tram opens its doors.',
  setting:{
    light:[[0x0b1329,0xa44647,0x53334d,0xf2aa77,.876,.11],[0x071a32,0x325680,0x20385a,0xb1d6ff,.97,.223],
      [0x170f2c,0x9d3a46,0x6e344b,0xff924e,.83,.13]],
    sky:'moon',air:'rain',ground:['yard',0x242231,0x42303b],horizon:['city',0x181830,0x414a64],
    lamps:'gas',wet:.89,overcast:.51,bearing:.39,haze:3.61,
  },
  *build(w){
    const rails=w.grade(w.row(p=>p.feature(2)&&p.at(19.31,0,1.27,-.117,p.outer?.081:-.081)))
    w.assembly(rails,187)
    siding(w,rails)
    streetcar(w,rails)
    yield
    const post=w.row(p=>p.at(6.81,p.sign*17.41,1.437,-.131,p.outer?.16:-.16))
    w.assembly(post,107)
    pillarBoxes(w,post,navy)
    halos(w,w.offset(post,0,2.791,0),amber,5.71,5.13,.281,lights)
    w.piece('A single sealed envelope',post,(_,l)=>envelope(l),{far:119,emission:w.lens(w=>.43+.59*wait(w)),motion:(w,o,f)=>{
      const at=w.rise(.217,.719)
      o.position.set(-4.31*(1-at),2.17+2.17*Math.sin(at*Math.PI)+.141*Math.sin(f+w.t),-.61+.91*at)
      o.rotation.set(-.23,.23+.13*Math.cos(.716*w.t+f),.241*Math.cos(.73*w.t))
    }})
    lines(w,w.row(p=>p.at(27.311,0)),51.31,8.713)
    orchard(w,w.row((p,r)=>p.at(r.range(9,13),-p.sign*16.33,r.range(.91,1.631),-.173)),0x473831,[0x5d3633,0x9f5337],undefined,true)
    yield
    apartments(w,w.row((p,r)=>p.at(p.outer?54.3:47.3,0,[1.74,r.range(.61,1.19),1.27],-.19)),{
      wall:0x775447,band:0x593339,pane:amber,trim:0x4d3843,bays:9,floors:5,bright:.617,
      fireEscape:true,power:w=>.43+.73*wait(w),
    })
    mist(w,0x607b9c,.28,w=>.43+.79*w.rise(.681,.91),4.17)
  },
}
