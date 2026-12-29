import * as T from 'three'
import { type Builder } from '../core/builder'
import { Paint, beam,curve,type XYZ } from '../inside/art'
import { felt,tailor } from '../inside/tailoring'
import { smooth } from '../core/math'

// Evelyn Price, assigned M-13. Volumes are in metres relative to the
// driver pivot. Her eyes follow the paying rider and return to traffic.
const mid='#ae6750', skin='#d18c68', light='#e2a07b', hair='#291f24', braid='#453238'
const navy='#1e354b', denim='#224562', stripe='#b7985e',shirt='#8bacb8', ink='#141b26',glove='#66413a',palm='#4f3533',stitch='#b68966'

export class Operator {
 readonly root=new T.Group()
 private eyes=new T.Group()
 private pupils=new T.Group()
 private brows:T.Group
 constructor(){
    this.root.name='Evelyn Price'
    const portrait=new Paint(),b=portrait.b
    tailor(b,[
      [-.15,.012,.019,-.061],[-.146,.037,.047,-.05],[-.121,.062,.071,-.035],
      [-.094,.078,.09,-.019],[-.066,.088,.098,-.01],[-.035,.092,.104,-.004],
      [-.017,.093,.104],[-.003,.09,.103],[.021,.096,.105],[.064,.093,.107],
      [.107,.076,.091],[.13,.035,.055],[.14,.001,.001]
    ],skin)
    b.ball(.104,hair,[0,.041,.033],[1.042,1.128,1.127],22)
    b.ball(.059,hair,[0,-.028,.099],[1.25,1.16,1.23],19)
    b.ball(.047,braid,[0,-.063,.134],[1.23,1.06,1.11],15)
    for(let i=0;i<11;i++){
      const a=i*.572
      b.ball(.024,i%2?hair:braid,[.043*Math.cos(a),-.059+.036*Math.sin(a),.143],[.73,1,1.31],9)
    }
    tailor(b,[[-.066,.009,.009,-.113],[-.055,.018,.019,-.113],[-.041,.012,.011,-.116],[-.01,.009,.007,-.104],[.027,.012,.012,-.093]],skin,undefined,undefined,14)
    b.ball(.009,light,[0,-.05,-.127],[1.31,.93,.86],11)
    const eyes=new Paint(),pupils=new Paint(),brows=new Paint()
    for(const d of [-1,1]){
       b.ball(.017,mid,[.091*d,-.027,.008],[.64,1.8,1.29])
       b.ball(.014,skin,[.094*d,-.026,.004],[.65,1.6,1.13])
       b.ball(.005,'#ffd589',[.099*d,-.046,.003])
       b.ball(.008,mid,[.011*d,-.058,-.117],[1,.62,1.2])
       b.ball(.005,'#6f382b',[.009*d,-.061,-.123],[.84,.46,1.2])
       for(let i=0;i<5;i++){
         curve(b,[[d*(.03+i*.011),.09,-.082],[d*(.078+i*.003),.048,-.072+i*.011],[d*(.087+i*.003),.012,-.048+i*.011],[d*(.074+i*.003),-.024,.051]],.011,i%2?hair:braid,8)
       }
       b.ball(.014,'#c8785c',[.053*d,-.046,-.085],[1.28,.72,.34])
       const rim=(w:number,h:number,r:number):XYZ=>[w*d,h,r]
       curve(brows.b,[rim(.014,.017,-.105),rim(.034,.025,-.102),rim(.051,.027,-.093),rim(.062,.023,-.083)],.0048,braid,9)
       eyes.b.ball(.013,'#f7e0c9',rim(.036,0,-.0965),[1.46,.74,.78],15)
       curve(eyes.b,[rim(.018,-.001,-.104),rim(.034,.008,-.104),rim(.048,.007,-.098),rim(.057,.004,-.091)],.0025,hair,8)
       pupils.b.ball(.008,'#674430',rim(.036,0,-.105),[.91,1,.63],14)
       pupils.b.ball(.006,hair,rim(.036,0,-.108),[.92,1,.54],14)
       pupils.b.ball(.00188,'#fff8de',[.036*d-.003,.003,-.111],1,8)
       curve(b,[rim(0,-.087,-.113),rim(.008,-.086,-.113),rim(.025,-.087,-.106)],.0047,'#943c38')
       curve(b,[rim(0,-.092,-.114),rim(.012,-.092,-.112),rim(.025,-.087,-.105)],.0038,'#bd5852')
       curve(b,[rim(0,-.089,-.118),rim(.012,-.089,-.116),rim(.026,-.086,-.107)],.0017,'#6e362f')
    }
    this.eyes.position.y=-.011
    this.pupils.add(felt(pupils))
    this.eyes.add(felt(eyes),this.pupils)
    this.brows=felt(brows)
    // A stiff peak, two-piece brass insignia and narrow woven piping.
    tailor(b,[[.045,.104,.117],[.058,.112,.126],[.083,.113,.129],[.095,.12,.136],[.128,.132,.153,-.008],[.144,.106,.126,-.012],[.15,.002,.002]],navy)
    b.ball(.108,ink,[0,.052,-.101],[1.02,.055,.83],24)
    b.ball(.105,'#25384d',[0,.056,-.099],[1.013,.05,.82],22)
    b.cyl(.115,.114,.006,stripe,[0,.078,0],undefined,42)
    curve(b,[[-.098,.07,-.065],[-.061,.071,-.112],[0,.067,-.132],[.061,.071,-.112],[.098,.07,-.065]],.0038,stripe)
    b.ball(.022,stripe,[0,.102,-.145],[.95,1,.23],16)
    b.ball(.016,navy,[0,.103,-.149],[.95,1,.19],14)
    b.box(.023,.004,.003,'#e6cd8b',[0,.102,-.153])
    this.root.add(felt(portrait),this.brows,this.eyes)
 }
 update(t:number,_dt:number,glance:number,tilt:number,nod:number,reduced:boolean){
    const blink=reduced?0:smooth(.985,1,Math.cos(t*1.567+.63*Math.sin(t*.783)))
    this.eyes.scale.y=1-.97*blink
    this.brows.position.y=.004*nod
    this.pupils.position.set(.007*glance,.005*tilt,0)
 }
}

export function uniform(){
 const p=new Paint(),b=p.b
 tailor(b,[[.094,.175,.085],[.136,.213,.142],[.267,.177,.125],[.348,.16,.107],[.458,.169,.124,-.007],[.554,.201,.157,-.027],[.623,.227,.142,-.024],[.664,.192,.12,-.019],[.706,.072,.08],[.715,.004,.01]],navy)
 tailor(b,[[.702,.084,.074,-.012],[.766,.063,.061,-.009],[.811,.06,.061,-.002],[.879,.062,.054,-.01],[.907,.047,.042,-.01]],skin)
 b.cyl(.078,.099,.064,shirt,[0,.702,-.012],undefined,24)
 b.ball(.082,denim,[0,.617,-.124],[.97,1.04,.51])
 for(const d of [-1,1]){
   beam(b,[d*.034,.487,-.178],[d*.121,.666,-.117],.026,'#1e405a')
   beam(b,[d*.004,.58,-.174],[d*.081,.689,-.081],.025,shirt)
   b.box(.097,.061,.014,denim,[d*.107,.471,-.137],[.04,-d*.31,0])
   b.box(.113,.026,.009,navy,[d*.105,.498,-.147],[.04,-d*.31,0])
   b.box(.089,.019,.044,ink,[d*.164,.656,-.053])
   b.ball(.008,stripe,[d*.107,.494,-.155])
 }
 for(let i=0;i<4;i++)b.ball(.0083,stripe,[0,.516-i*.075,-[.18,.148,.116,.118][i]])
 b.box(.09,.021,.008,stripe,[.102,.544,-.174],[0,-.275,0])
 b.box(.068,.005,.009,navy,[.102,.544,-.178],[0,-.275,0])
 const tailored=felt(p)
 tailored.scale.y=1.081
 return tailored
}
export function sleeves(b:Builder,d:number){
 tailor(b,[[0,.051,.053],[.039,.058,.056],[.098,.056,.056],[.132,.052,.053],[.159,.046,.047],[.188,.057,.056],[.202,.044,.044],[.218,.041,.041],[.239,.039,.039]],navy)
 b.cyl(.049,.051,.041,denim,[0,.191,0],undefined,18)
 for(const y of [.178,.184])b.cyl(.052,.052,.0027,stripe,[0,y,0],undefined,24)
 b.cyl(.043,.045,.033,palm,[0,.226,0],undefined,18)
 if(d<0){
    b.cyl(.047,.046,.026,ink,[0,.211,0],undefined,20)
    const centre:XYZ=[-.009,.211,.045]
    b.cyl(.025,.025,.009,'#c7bb9c',centre,[Math.PI/2,0,0],26)
    b.cyl(.0213,.0213,.01,ink,[-.009,.211,.046],[Math.PI/2,0,0],24)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      b.ball(i%3?.00073:.00129,'#ddc6a3',[-.009+.018*Math.cos(a),.211+.018*Math.sin(a),.0514],1,6)
    }
 }
}
export function drivingGlove(b:Builder,d:number){
 // Each finger follows the grip's curvature, with the seam on the back
 // of the knuckle and a separately opposed thumb on the spoke side.
 b.ball(.045,glove,[d*.048,-.007,.038],[.985,1.1,.76],18)
 b.ball(.04,palm,[d*.071,-.018,.055],[.98,1.14,.83],18)
 for(let i=0;i<4;i++){
   const y=.035-i*.023,extra=(i===1||i===2)?.006:0
   const a:XYZ=[.043*d,y-.006,.047]
   const t:XYZ=[.015*d,y,.041+extra]
   const u:XYZ=[-.013*d,y,.033]
   const v:XYZ=[-.029*d,y-.003,.011]
   const w:XYZ=[-.026*d,y-.005,-.011]
   curve(b,[a,t,u,v,w],.01184,i%2?glove:'#774c41',12)
   b.ball(.012,glove,w)
   curve(b,[[d*.063,y-.007,.066],[d*.04,y-.004,.063],[d*.012,y,.053+extra],[-d*.01,y,.046]],.00113,stitch,11)
   b.ball(.009,'#382c2c',[d*.047,y-.004,.069],[.48,.48,.21],9)
 }
 curve(b,[[d*.072,.005,.041],[d*.054,.029,.017],[d*.022,.047,-.011],[d*.004,.042,-.023]],.016,palm)
 b.ball(.016,glove,[d*.004,.042,-.023])
}
