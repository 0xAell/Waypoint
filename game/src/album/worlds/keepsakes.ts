import type {Builder} from '../../core/builder'
import {hoop,rod,stem,surface} from './forms'
import {tau,tilt,up,type Pin,type World} from './world'

const iron=0x282835,leather=0x804732,oak=0x93603b,gilt=0xffc265

export function bench(b:Builder,x:number,y:number,z:number,width=3.89,wood=oak,metal=iron){
  for(let i=0;i<6;i++){
    const h=i<3?.491:.69+(i-3)*.171
    b.box(width,.076,.159,wood,[x,y+h,z+(i<3?i*.181-.12:-.257-.034*(i-3))],i<3?undefined:[1.37,0,0])
  }
  for(const s of [-1,1]){
    const a=x+s*(width*.5-.26)
    b.box(.112,.136,.719,metal,[a,y+.379,z+.04])
    for(const q of [-1,1])b.box(.133,.57,.116,metal,[a,y+.137,z+.27*q],[q*-.13,0,0])
    rod(b,[a,y+.16,z-.16],[a,y+1.14,z-.439],.063,metal,5)
    stem(b,metal,t=>[a,y+.78-.47*t*t*t,z-.33+.86*t],.041,7)
  }
}

/** Closed hard case with a narrow waist, lock plates, handle and a
 * luggage tag. The neck sits at the top of the silhouette. */
export function guitarCase(b:Builder,x:number,y:number,z:number,scale=1,colour=0x382d31,lean=.14){
  const curve=[.015,.171,.227,.216,.14,.171,.133,.067,.067,.073,.072,.019]
  const profile=[.01,.048,.185,.296,.392,.47,.571,.629,.947,1.112,1.293,1.317]
  const pos=(t:number,a:number,edge=1)=>{
    const width=curve[t]*edge
    return [x+scale*(width*Math.sin(a)+profile[t]*lean),y+scale*profile[t],z+.129*scale*edge*Math.cos(a)] as [number,number,number]
  }
  surface(b,colour,13,profile.length-1,(u,v)=>pos(Math.round(v*(profile.length-1)),tau*u))
  for(const s of [-1,1]){
    stem(b,leather,t=>pos(Math.round(t*(profile.length-1)),s*1.32,1.041),.013*scale,profile.length-1,5)
    for(const k of [2,5,8])b.box(.037*scale,.067*scale,.031*scale,gilt,pos(k,1.22*s,1.03))
  }
  stem(b,iron,t=>[x+(.15+.093*Math.sin(Math.PI*t)+.49*lean)*scale,y+(.431+.198*t)*scale,z],.021*scale,7,5)
  b.box(.103*scale,.162*scale,.016*scale,0xffda93,[x+1.1*lean*scale,y+scale*1.137,z+.124*scale],tilt(-.21))
}

export function pack(b:Builder,x:number,y:number,z:number,k=1,colour=0xcd4d32){
  b.ball(.27*k,colour,[x,y+.31*k,z],[1.071,1.364,.673],10)
  b.box(.46*k,.421*k,.329*k,colour,[x,y+.272*k,z])
  b.box(.41*k,.231*k,.106*k,leather,[x,y+.223*k,z+.18*k])
  b.box(.43*k,.073*k,.119*k,colour,[x,y+.338*k,z+.181*k])
  b.box(.067*k,.053*k,.034*k,gilt,[x,y+.291*k,z+.261*k])
  for(const s of [-1,1]){
    b.box(.063*k,.58*k,.397*k,leather,[x+s*.154*k,y+.318*k,z])
    b.box(.081*k,.04*k,.029*k,gilt,[x+s*.154*k,y+.511*k,z+.208*k])
    stem(b,leather,t=>[x+s*.147*k,y+k*(.59-.481*t),z-k*(.09+.224*Math.sin(t*3.14159))],.034*k,7,4)
  }
  hoop(b,iron,x,y+.629*k,z-.071*k,.084*k,.113*k,.016*k,0,Math.PI,1,9)
}

export function stationClock(w:World,pins:Pin[],dial:number,trim=0x3c6558,power?:(w:World)=>number){
  w.assembly(pins,167)
  w.piece('Station clocks',pins,(b,l)=>{
    b.cyl(1.09,1.09,.51,trim,[0,0,0],up,38)
    b.cyl(1.04,1.04,.11,gilt,[0,0,.241],up,38)
    l.cyl(.96,.96,.082,dial,[0,0,.299],up,44,1.41)
    for(let i=0;i<12;i++){
      const a=i*tau/12
      b.box(i%3?.034:.071,.179,.053,iron,[.796*Math.sin(a),.796*Math.cos(a),.373],tilt(-a))
    }
    b.cyl(.083,.083,.162,iron,[0,0,.443],up,13)
  },{far:177,emission:power?w.lens(power):undefined})
  for(const minute of [false,true]){
    const len=minute?.736:.521
    w.piece(minute?'Minute hands':'Hour hands',pins,b=>{
      b.box(minute?.054:.087,len+.179,.046,iron,[0,len*.5-.082,minute?.466:.411])
    },{far:137,cast:false,motion:(w,o)=>{o.rotation.z=minute?-.06171*w.t:1.713-.06171*w.t/12}})
  }
}
