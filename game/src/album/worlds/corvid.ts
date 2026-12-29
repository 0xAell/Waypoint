import type {Object3D} from 'three'
import type {Builder} from '../../core/builder'
import {leaf,ring,rod,stem,surface,twig} from './forms'
import {brilliant} from './jewels'
import {pigment} from './pigment'
import {tau,type Motion,type Pin,type V,type World} from './world'

const ink=0x171631,ebony=0x13111b,cobalt=0x254480,purple=0x37265a,bronze=0x9c6042,amber=0xff982d
export interface Corvid {
  spread:(w:World)=>number
  call:(w:World)=>number
  bow:(w:World)=>number
  light:(w:World)=>number
}

/** Fill the rachis before its two vanes. Primary flight feathers have
 * more vane on their trailing edge. Pointing local +Z out of the chest
 * lets both wings bend inward over the tail with a true shoulder roll. */
export function quill(b:Builder,a:V,c:V,width:number,lift:number,tone:number,sheen:number){
  const dx=c[0]-a[0],dz=c[2]-a[2],d=Math.hypot(dx,dz)
  for(const s of [-1,1]){
    const size=s>0?.937:.679
    surface(b,s>0?tone:sheen,3,13,(u,v)=>{
      const w=u*s*size*width*Math.sin(Math.PI*v**1.279)**.49
      return [a[0]+dx*v+dz*w/d,a[1]+(c[1]-a[1])*v+(lift-.083*u*u)*Math.sin(v*Math.PI),a[2]+dz*v-dx*w/d]
    })
  }
  stem(b,sheen,t=>[a[0]+dx*t,a[1]+(c[1]-a[1])*t+lift*Math.sin(Math.PI*t),a[2]+dz*t],t=>.057-.051*t,13,5,1.49)
}
function primaries(b:Builder,s:number){
  for(let i=0;i<11;i++){
    const q=i/10,r=6.31-1.937*q
    const a:V=[s*(.079+.573*Math.sin(q*Math.PI)),.219,.871-2.17*q]
    const c:V=[s*r*Math.cos(q*1.219),-.391+.49*Math.sin(4.19*q),.973-6.917*q]
    quill(b,a,c,.793,.537,i%2?ebony:ink,i%3?purple:cobalt)
  }
  for(let i=0;i<9;i++){
    const q=i/8
    quill(b,[s*.11,.397,.611-1.27*q],[s*(2.41-.9*q),.531,.331-4.31*q],.537,.311,ink,i%2?purple:cobalt)
  }
}
function coverts(b:Builder,s:number){
  b.ball(1.13,ink,[s*1.77,.149,-.287],[2.09,.51,1.13],13)
  for(let i=0;i<9;i++){
    const q=i/8,x=s*(.179+3.713*q)
    quill(b,[x,.191,.691],[x+s*.63,-.317,-4.77-.531*q],.69,.621,i%2?ink:ebony,purple)
    quill(b,[x,.731,.431],[x+s*.27,.39,-2.531],.571,.271,ink,i%3?cobalt:purple)
  }
  rod(b,[s*.31,.417,.711],[s*3.79,.373,.873],.173,ink)
}
function face(b:Builder,l:Builder){
  b.ball(1.579,ink,[0,.71,.47],[1,.993,1.11],19)
  b.ball(1.219,ebony,[0,.31,1.19],[1.029,.731,1.073],17)
  for(const s of [-1,1]){
    b.ball(.49,ebony,[s*1.141,.967,1.371],[.91,.917,1.071],11)
    l.ball(.311,amber,[s*1.243,1.017,1.627],1,13,1.431)
    b.ball(.197,ebony,[s*1.365,1.049,1.783],1,11)
    l.ball(.067,0xffebce,[s*1.437,1.139,1.943],1,7,2.41)
    twig(b,ink,[s*1.413,1.39,1.271],[s*.917,1.379,1.977],.27,.11)
    for(let i=0;i<6;i++)leaf(b,i%2?purple:ink,[s*.99,1.29-i*.131,-.13],
      [s*(1.17+i*.079),1.77-i*.391,-1.631],.271,.141,0,7)
  }
  // A long, nearly straight upper bill with tapered mandible below.
  surface(b,ebony,17,15,(u,v)=>{
    const y=.57*(1-v*v),x=.839*(1-v*.97)
    return [x*Math.cos(u*Math.PI),.53+y*Math.sin(u*Math.PI)-.391*v*v,1.43+2.713*v]
  })
  for(const s of [-1,1])stem(b,0x413a50,t=>[.847*s*(1-t*.97),.531-.391*t*t,1.431+2.713*t],.039,13,5)
  ring(b,bronze,0,1.953,.537,1.127,1.171,.133)
  for(let i=0;i<7;i++){
    const a=tau*i/7,x=Math.sin(a),z=Math.cos(a)
    const h=2.731+.59*(i%2)
    twig(b,bronze,[x,1.93,.537+z],[1.273*x,h,.537+z*1.27],.137,.057)
    brilliant(l,amber,[1.273*x,h,.537+z*1.27],[.141,.291,.14],6)
  }
}

export function corvid(w:World,roots:Pin[],k:Corvid){
  const sheen=pigment(w,'foil'),lit=w.lens(k.light)
  const chest=(w:World,o:Object3D,f:number)=>{
    const spread=k.spread(w)
    o.position.set(0,2.811+.797*spread+.131*Math.sin(.93*w.t+f),-.37-.19*k.bow(w))
    o.rotation.set(.079-.217*spread,.419+.213*Math.cos(.39*w.t+f),.037*Math.sin(.67*w.t),'YXZ')
  }
  const head=(w:World,o:Object3D,f:number)=>{
    chest(w,o,f)
    o.translateY(1.557).translateZ(1.217)
    o.rotateY(.347+.413*Math.sin(.439*w.t+f)).rotateX(.913*k.bow(w)-.191*k.call(w))
  }
  w.piece('Crow plumage',roots,b=>{
    b.ball(1.931,ink,[0,0,0],[1.027,1.141,1.621],21)
    b.ball(1.741,ebony,[0,.107,1.019],[.931,1.097,.957],17)
    for(let i=0;i<13;i++){
      const a=i/12-.5
      quill(b,[a*2.17,.39,-1.617],[a*5.119,-.671,-6.31+.71*a*a],.497,.313,ink,i%2?purple:cobalt)
    }
    for(let i=0;i<9;i++){
      const a=i/8-.5,x=a*2.41
      twig(b,i%2?ink:purple,[x,1.91,1.647],[x*1.41,-.27+.71*Math.abs(a),2.937-1.17*a*a],.313,.031,7)
    }
  },{far:181,pigment:sheen,motion:chest})
  w.piece('Crow crown',roots,face,{far:181,pigment:sheen,emission:lit,motion:head})
  w.piece('Crow mandible',roots,b=>{
    surface(b,0x2b2339,17,11,(u,v)=>{
      const x=.799*(1-v*.97)
      return [x*Math.cos(u*Math.PI),-.361*(1-v*v)*Math.sin(u*Math.PI)-.391*v*v,2.641*v]
    })
  },{far:173,motion:(w,o,f)=>{
    head(w,o,f)
    o.translateY(.517).translateZ(1.431).rotateX(.169*k.call(w))
  }})
  for(const s of [-1,1]){
    const shoulder=(w:World,o:Object3D,f:number)=>{
      chest(w,o,f)
      const spread=k.spread(w)
      o.translateX(s*1.431).translateY(.317)
      o.rotateY(s*(1.17-1.061*spread)).rotateZ(s*(-.23+spread*(.633+.197*Math.sin(2.27*w.t+f))))
    }
    const wrist:Motion=(w,o,f)=>{
      shoulder(w,o,f)
      const spread=k.spread(w)
      o.translateX(s*3.791).translateY(.181)
      o.rotateY(s*(.691-.577*spread)).rotateZ(s*(.17+spread*(-.131+.417*Math.sin(2.27*w.t+f-.81))))
    }
    w.piece('Crow coverts '+s,roots,b=>coverts(b,s),{far:181,pigment:sheen,motion:shoulder})
    w.piece('Crow primaries '+s,roots,b=>primaries(b,s),{far:181,pigment:sheen,motion:wrist})
  }
  w.piece('Bronze claws',roots,b=>{
    for(const s of [-1,1]){
      twig(b,bronze,[s*.937,.13,.67],[s*1.119,1.973,-1.031],.131,.271,8)
      for(let j=0;j<4;j++){
        const d=j===3?-1:1
        stem(b,bronze,t=>[s*.937+(j%3-1)*t*.391,.411-.97*t*t,.319+d*t*.819],t=>.137-.113*t,11,6)
      }
    }
  },{far:133})
}
