import {hoop,rod,surface,triangle,twig} from './forms'
import {pigment} from './pigment'
import {type Motion,type Pin,type V,type World} from './world'

interface Bird {
  back:number
  breast:number
  claw:number
  eye:number
  power:(w:World)=>number
  travel:Motion
  wing:(w:World,f:number)=>number
}

/** Bronze hunting bird. Keep the carpal joint inside the shoulder and
 * articulate the outer feathers separately from the arm. */
export function falcon(w:World,perches:Pin[],o:Bird){
  const {back,breast,claw,eye}=o
  const ormolu=pigment(w,'foil')
  const lamps=w.lens(o.power)
  w.piece('Bronze carrier',perches,(b,l)=>{
    b.ball(.719,back,[0,.069,-.17],[.89,1.051,1.73],12)
    b.ball(.639,breast,[0,-.191,.269],[.841,.91,1.31],10)
    b.ball(.619,back,[0,.611,.613],[.871,.939,1.141],11)
    for(const s of [-1,1]){
      const x=s*.372
      b.ball(.174,claw,[x,.763,1.013],[.93,1,.79],9)
      l.ball(.103,eye,[x*1.07,.747,1.094],1,9,2.413)
      twig(b,back,[x*.19,.79,1.201],[s*.633,1.017,.869],.129,.063,6)
      b.ball(.239,back,[x,-.419,-.041],[1,1.34,1.79],8)
      rod(b,[x,-.417,.071],[x,-.893,.171],.084,claw,5)
      for(const d of [-1,0,1])twig(b,claw,[x,-.867,.191],[x+.117*d,-.981,.461],.049,.011,4)
      hoop(b,claw,x,-.611,.139,.11,.117,.031,0,Math.PI*2,1,9)
      for(let i=0;i<4;i++){
        const u=x*.53*i
        triangle(b,i%2?breast:back,[0,0,-.74],[u-.217,-.447,-2.31+i*.121],[u+.217,-.431,-2.19+i*.121])
      }
    }
    twig(b,claw,[0,.541,1.019],[0,.437,1.743],.233,.089,6)
    twig(b,claw,[0,.441,1.713],[0,.176,1.531],.096,.011,6)
    for(let i=0;i<4;i++){
      const y=.171-i*.193,z=1.094-.057*i
      triangle(b,back,[-.217,y,z],[.217,y,z],[0,y-.157,z+.027])
    }
  },{far:173,margin:41,pigment:ormolu,emission:lamps,motion:o.travel})
  for(const s of [-1,1])w.piece('Carrier wing '+s,perches,(b,l)=>{
    const path=(u:number,v:number):V=>[s*(.397+3.221*u),.167+.437*Math.sin(4.117*u)+.094*Math.sin(v*Math.PI),
      .391-.317*u*u+Math.sin(Math.PI*u)*.27-v*(1.23-.861*u*u)]
    surface(b,back,17,4,path)
    for(let i=0;i<13;i++){
      const a=i/13
      const root=path(a,.547)
      const x=root[0]+s*(.061+1.031*a*a),y=root[1]-.19*(1-a),z=root[2]-1.317-.34*a
      const p:V=[x,y,z]
      triangle(b,i%3?breast:back,root,path(a+.141,.541),p)
      triangle(b,i%3?breast:back,path(a+.141,.541),[x+s*.193,y-.017,z+.271],p)
      rod(b,root,[x,y+.017,z+.137],.024,back,4)
    }
    const points=[path(0,.37),path(.34,.091),path(.61,.11),path(.843,.127),path(1,.241)]
    for(let i=0;i<points.length-1;i++)rod(b,points[i],points[i+1],.073,claw)
    for(const q of points)l.ball(.107,eye,q,1,7,1.249)
  },{far:173,margin:41,pigment:ormolu,emission:lamps,motion:(w,pose,f,i,p)=>{
    o.travel(w,pose,f,i,p)
    pose.rotation.z+=s*o.wing(w,f)
  }})
}
