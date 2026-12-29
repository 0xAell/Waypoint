import type {Builder} from '../../core/builder'
import {hoop,rod,stem,Strokes,surface,wire} from './forms'
import {tau,up,type Pin,type V,type World} from './world'

const iron=0x282332,steel=0xb5ae9b,gold=0xffc766,cream=0xf7e2b3

export function microphone(b:Builder,x:number,y:number,z:number,h:number,angle=.21){
  const at=(u:number):V=>[x+h*u*Math.sin(angle),y+h*u*Math.cos(angle),z]
  b.cyl(.26,.313,.097,iron,[x,y+.049,z],undefined,13)
  rod(b,[x,y,z],at(.71),.037,steel)
  rod(b,at(.61),at(1),.031,iron)
  rod(b,at(.93),at(1.14),.099,iron)
  const top=at(1.17)
  b.ball(.139,steel,top,[1,1.21,1],8)
  hoop(b,iron,top[0],top[1],top[2],.137,.139,.017)
  wire(b,[top[0],top[1]-.37,top[2]],[x,y+.161,z+.14],.016,iron,.41,11)
}

export function guitar(b:Builder,l:Builder,wood:number,edge:number,strap=false){
  const heights=[0,.077,.191,.29,.419,.541,.611,.71,.79,.84]
  const widths=[.011,.22,.291,.31,.251,.169,.201,.217,.174,.051]
  for(const s of [-1,1]){
    surface(b,wood,1,9,(u,v)=>{
      const i=Math.round(v*9)
      return [s*widths[i]*u,heights[i],.124]
    })
    surface(b,edge,1,9,(u,v)=>{
      const i=Math.round(v*9)
      return [s*widths[i],heights[i],.124-u*.248]
    })
    surface(b,wood,1,9,(u,v)=>{
      const i=Math.round(v*9)
      return [s*widths[i]*u,heights[i],-.124]
    })
    stem(b,cream,t=>[widths[Math.round(t*9)]*s,heights[Math.round(t*9)],.124],.011,9,4)
    for(let k=0;k<3;k++)rod(b,[0,1.436+k*.073,0],[s*.119,1.436+k*.073,0],.019,gold,5)
  }
  b.box(.104,.89,.096,edge,[0,1.061,.071])
  b.box(.137,.279,.089,wood,[0,1.49,.071])
  b.cyl(.084,.087,.043,iron,[0,.549,.137],up,15)
  hoop(b,cream,0,.549,.164,.091,.091,.007,0,tau,1,17)
  b.box(.231,.057,.067,edge,[0,.271,.139])
  const strings=new Strokes()
  for(let i=0;i<6;i++){
    const x=.016*(i-2.51)
    strings.line([x,.27,.179],[x,1.591,.139],.0027)
  }
  for(let k=0;k<13;k++){
    const y=.779+k*.047
    strings.line([-.051,y,.147],[.051,y,.147],.0039)
  }
  strings.merge(l,gold)
  if(strap)stem(b,edge,t=>[-.239-.231*Math.sin(t*Math.PI),.17+1.197*t,.071],.021,13,5)
}

export function festoon(w:World,pins:Pin[],span:number,h:number,bulbs:number[],level:(w:World)=>number){
  w.piece('Strings of coloured light',pins,(b,l)=>{
    for(const side of [-1,1])b.cyl(.087,.193,h+.63,iron,[side*span*.5,h*.5-.091,0],undefined,7)
    const arc=(u:number):V=>[(u-.5)*span,h-.219*span*u*(1-u),0]
    stem(b,iron,arc,.031,21,4)
    for(let k=0;k<21;k++){
      const [x,y,z]=arc((k+.5)/21)
      b.cyl(.063,.063,.19,iron,[x,y-.071,z],undefined,5)
      l.ball(.146,bulbs[k%bulbs.length],[x,y-.257,z],[.93,1.27,.93],6,1.87)
    }
  },{far:157,cast:false,emission:w.lens(level)})
}
