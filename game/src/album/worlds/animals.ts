import {bezel} from '../../world/courierCase'
import {hoop,rod,stem,triangle,twig} from './forms'
import {tilt,up} from './world'
import {type Pin,type World} from './world'

export function cat(w:World,pins:Pin[],fur:number,bib:number,eye:number,attention:(w:World)=>number){
  w.assembly(pins,113)
  const pink=0xdf9083
  w.piece('A cat on the sill',pins,b=>{
    b.ball(.409,fur,[0,.474,-.129],[1.01,1.11,1.04],10)
    b.ball(.37,fur,[0,.837,.077],[.91,1.471,.96],10)
    b.ball(.241,bib,[0,.831,.281],[.83,1.41,.63],9)
    for(const s of [-1,1]){
      b.ball(.254,fur,[s*.267,.361,-.01],[.769,1.227,1.06],9)
      b.ball(.163,bib,[s*.294,.104,.169],[.913,.63,1.41],7)
      twig(b,fur,[s*.151,.79,.243],[s*.119,.126,.373],.114,.087,8)
      b.ball(.104,bib,[s*.121,.089,.409],[1,.773,1.441],8)
    }
  },{far:117})
  w.piece('Watching the street',w.offset(pins,0,1.292,.159),(b,l)=>{
    b.ball(.37,fur,[0,0,0],[1.154,.971,.921],12)
    for(const s of [-1,1]){
      const x=s*.259
      twig(b,fur,[x,.159,.031],[s*.356,.53,.037],.162,.011,6)
      triangle(b,pink,[x*.81,.234,.164],[x*1.37,.247,.14],[s*.337,.464,.093])
      b.ball(.099,bib,[x*.441,-.131,.277],[1.34,.94,.83],7)
      l.ball(.076,eye,[s*.173,.017,.296],[1.27,.841,.719],8,1.73)
      b.ball(.054,0x130f15,[s*.171,.017,.344],[.39,1,.31],6)
      for(let j=0;j<3;j++)rod(b,[x*.619,-.117,.347],[x*1.961,-.171+j*.079,.371],.009,bib,3)
    }
    b.ball(.047,pink,[0,-.073,.371],[1.29,.87,.71],6)
  },{far:87,motion:(w,o,f)=>{
    o.rotation.set(-.13*attention(w),.679*Math.sin(.29*w.t+f),.113*Math.cos(.53*w.t))
  }})
  w.piece('Tail flick',w.offset(pins,-.271,.119,-.19),b=>{
    stem(b,fur,t=>[-.81*t,.069+.239*t*t+.09*Math.sin(5.731*t),.49*Math.sin(t*3.41)],t=>.093-.041*t,14,6)
    b.ball(.079,bib,[-.799,.241,-.119],1,6)
  },{far:87,motion:(w,o,f)=>{
    o.rotation.y=.21+.31*Math.sin(.719*w.t+f)
    o.rotation.z=-.24*attention(w)
  }})
}

// The cedar watchman winds the tower. The face turns on a single
// spindle, so the two brass lamp housings stay true to their sockets.
export function guardian(w:World,pins:Pin[],bark:number,bronze:number,heart:number,lit:(w:World)=>number){
  w.assembly(pins,207)
  const gilt=0xe7b868,shadow=0x181723,cedar=0x8f4828,patina=0x24615a
  w.piece('Cedar guardian',pins,b=>{
    b.cyl(1.09,1.14,.16,bark,[0,-.036,0],undefined,12)
    b.cyl(1.11,1.11,.059,bronze,[0,.042,0],undefined,12)
    b.cyl(.76,.87,.37,cedar,[0,.25,0],undefined,12)
    b.cyl(.78,.79,.093,gilt,[0,.41,0],undefined,12)
    bezel(b,cedar,1.319,.924,.146,-.557,1.116,0,.877,.041)
    b.cyl(.421,.51,.51,bronze,[0,1.41,0],undefined,11)
    b.cyl(.473,.48,.059,gilt,[0,1.38,0],undefined,11)
    for(const s of [-1,1]){
      b.box(.149,.973,.199,bronze,[s*.539,.893,.537])
      b.box(.09,.817,.033,gilt,[s*.539,.907,.631])
      twig(b,shadow,[s*.783,.493,.031],[s*.783,1.263,.031],.094,.108,8)
      for(let i=0;i<4;i++)b.cyl(.139,.139,.068,gilt,[s*.783,.641+i*.148,.031],undefined,9)
      b.ball(.174,patina,[s*.766,1.221,.031],1,8)
    }
    b.cyl(.373,.373,.046,shadow,[0,.893,.609],up,15)
    hoop(b,bronze,0,.893,.659,.337,.337,.049)
    for(let j=0;j<6;j++)b.box(.49,.057,.053,gilt,[0,.893,.659],tilt(j*Math.PI/6))
    b.cyl(.129,.13,.08,bronze,[0,.893,.694],up,9)
    b.box(.162,.049,.018,shadow,[0,.893,.739],tilt(.51))
  },{far:201})
  w.piece('Carved eye sockets',w.offset(pins,0,2.013,.071),(b,l)=>{
    bezel(b,cedar,2.081,1.328,.279,-.667,1.134,0,0,.063)
    bezel(b,bronze,2.049,1.224,.248,.512,.117,0,0,.043)
    bezel(b,shadow,1.891,1.061,.217,.659,.045,0,0,.021)
    for(const s of [-1,1]){
      const x=s*.426
      b.cyl(.363,.348,.153,bronze,[x,.041,.749],up,15)
      b.cyl(.297,.305,.043,shadow,[x,.041,.829],up,15)
      l.ball(.217,heart,[x,.041,.867],[.717,1.179,.461],10,1.937)
      hoop(b,gilt,x,.041,.881,.29,.29,.023)
      for(const d of [-1,1])b.cyl(.049,.049,.07,gilt,[s*.837,d*.369,.721],up,7)
      b.box(.329,.081,.069,gilt,[s*.144,-.371,.721],tilt(s*.153))
    }
    b.box(2.299,.123,1.61,patina,[0,.677,0])
    b.box(2.37,.063,1.641,bronze,[0,.741,0])
    b.cyl(.239,1.11,.314,patina,[0,.89,0],undefined,8)
    b.cyl(.078,.153,.289,gilt,[0,1.107,0],undefined,8)
    l.ball(.129,heart,[0,1.281,0],1,8,2.19)
  },{far:213,emission:w.lens(lit),motion:(w,o,f)=>{
    o.rotation.y=.479*Math.sin(.287*w.t+f)
    o.rotation.x=.291-.117*lit(w)+.081*Math.cos(.731*w.t+f)
    o.rotation.z=.067*Math.sin(f+.949*w.t)
  }})
}
