import * as T from 'three'
import {Builder} from '../core/builder'
import {PI,brass,cherry,chestnut,consoleCase,cream,gold,honey,ink,iron,linen,paper,rod,sides,signs,steel,tag,till,walnut,wood,workTop,type Kit,type V3} from './joinery'

function wheel(b:Builder,x:number,y:number,z:number,r=.314){
  b.torus(r,.029,'#202124',[x,y,z])
  b.torus(r-.028,.014,steel,[x,y,z])
  b.cyl(.036,.036,.097,steel,[x,y,z],[PI*.5,0,0],12)
  for(let i=0;i<18;i++){
    const a=i*PI/9
    rod(b,[x,y,z+(i%2-.5)*.081],[x+(r-.032)*Math.cos(a),y+(r-.032)*Math.sin(a),z],.0037,steel,true)
  }
  b.box(.067,.026,.02,'#f7ad39',[x+r*.753,y,z])
}

export function bicycle(b:Builder,x:number,y:number,z:number,coat:string){
  const part=(u:number,v:number,t=0):V3=>[x+u,y+v,z+t]
  for(const s of sides)wheel(b,x+s*.526,y+.332,z)
  const rear=part(-.526,.332),pedal=part(-.046,.278),seat=part(-.181,.812)
  const stem=part(.342,.779),fork=part(.385,.637)
  for(const s of sides){
    const hub=part(-.526,.332,s*.044)
    rod(b,hub,seat,.016,coat)
    rod(b,hub,pedal,.016,coat)
    rod(b,part(.526,.332,s*.041),fork,.017,steel)
  }
  rod(b,seat,stem,.022,coat)
  rod(b,stem,fork,.032,steel)
  rod(b,seat,pedal,.023,coat)
  rod(b,pedal,fork,.027,coat)
  rod(b,seat,part(-.216,.96),.012,steel)
  b.ball(1,chestnut,part(-.2,.969),[.116,.032,.063],10)
  rod(b,stem,part(.291,1.004),.017,steel)
  rod(b,part(.291,1.004),part(.414,1.027),.014,steel)
  rod(b,part(.414,1.027,-.126),part(.414,1.027,.126),.016,ink)
  for(const s of sides){
    rod(b,part(.414,1.027,.126*s),part(.354,.989,.163*s),.018,chestnut)
    rod(b,part(-.046,.278,.043*s),part(-.046,.278+.144*s,.043*s),.011,steel)
    b.box(.092,.022,.079,ink,part(-.046,.278+.144*s,.078*s))
  }
  b.torus(.093,.011,steel,part(-.046,.278,.067))
  rod(b,part(-.046,.371,.067),part(-.526,.367,.067),.007,iron,true)
  rod(b,part(-.046,.185,.067),part(-.526,.297,.067),.007,iron,true)
  b.cyl(.069,.059,.083,iron,part(.443,.744),[0,0,-PI*.5],10)
  b.cyl(.052,.052,.023,cream,part(.485,.744),[0,0,-PI*.5],10)
  b.box(.063,.036,.041,'#ae3728',part(-.601,.723))
  rod(b,part(-.611,.696),part(-.279,.696),.011,steel)
  rod(b,part(-.591,.696),rear,.009,steel)
}

function spanners(k:Kit,x:number,y:number,z:number,count:number,step=.071){
  const {b}=k
  for(let i=0;i<count;i++){
    const length=.238-i*.016,u=x+i*step
    b.box(.021,length,.014,steel,[u,y-length*.5,z])
    b.torus(.021,.007,steel,[u,y,z])
    b.torus(.024,.008,steel,[u,y-length,z],[0,0,-.64],PI*1.42)
    b.cyl(.011,.011,.079,ink,[u,y,z-.017],[PI*.5,0,0],7)
  }
}

function vice(b:Builder,x:number,y:number,z:number){
  b.cyl(.095,.095,.047,iron,[x,y+.024,z],undefined,12)
  b.box(.154,.137,.068,cherry,[x,y+.094,z-.037])
  b.box(.157,.039,.046,steel,[x,y+.167,z-.024])
  b.box(.071,.051,.215,ink,[x,y+.087,z+.054])
  b.box(.149,.085,.079,cherry,[x,y+.124,z+.111])
  b.box(.151,.026,.051,steel,[x,y+.164,z+.102])
  b.cyl(.022,.022,.061,steel,[x,y+.114,z+.162],[PI*.5,0,0],9)
  rod(b,[x-.088,y+.048,z+.191],[x+.091,y+.186,z+.191],.009,steel)
}

function toolbox(b:Builder,x:number,y:number,z:number){
  b.box(.35,.169,.174,'#83312b',[x,y+.086,z])
  b.box(.352,.042,.186,'#ad4737',[x,y+.142,z])
  for(const s of sides){
    b.box(.019,.057,.012,brass,[x+s*.089,y+.122,z+.094])
    b.box(.013,.06,.023,ink,[x+s*.081,y+.185,z])
  }
  b.box(.181,.027,.031,ink,[x,y+.216,z])
}

export function workshopWall(k:Kit){
  const {b,w,d,h,tint}=k,z=-d*.5+.057
  b.box(w,.229,d,iron,[0,.116,0])
  b.box(w,h-.204,.061,tint,[0,(h+.204)*.5,z])
  for(let i=0;i<w-.09;i+=.174)b.box(.029,h-.239,.031,steel,[i-w*.5+.071,(h+.19)*.5,z+.034])
  for(let j=.368;j<h;j+=.342)b.box(w-.05,.029,.032,iron,[0,j,z+.047])
  for(const s of sides)b.box(.045,h,d,iron,[s*(w-.046)*.5,h*.5,0])
  if(w>1.98)bicycle(b,-w*.5+1.053,.519,.059,'#bd4a2c')
  else wheel(b,0,.829,.042,Math.min(.316,w*.326))
  if(w>=3.19){
    wheel(b,w*.5-.532,1.207,.036)
    wheel(b,w*.5-.932,1.27,.084,.299)
    spanners(k,.156,1.445,z+.121,6)
  }
  b.box(w,.047,d,iron,[0,h,0])
  b.box(w,.051,d,wood,[0,.289,0])
  toolbox(b,-w*.241,.316,.023)
  if(w>2.4)toolbox(b,w*.227,.316,0)
}

export function workshopDesk(k:Kit){
  const {w,b,h,e}=k
  consoleCase(k,iron,wood)
  till(b,-w*.271,h,.024,e.id)
  vice(b,w*.271,h,-.02)
  if(w>1.86)toolbox(b,0,h,.057)
}

export function workBench(k:Kit){
  const {w,b,h,d,tint}=k
  workTop(k,wood,iron)
  const z=-d*.5+.026
  b.box(w,.669,.053,tint,[0,h+.31,z])
  b.box(w,.057,.086,iron,[0,h+.661,z])
  spanners(k,-w*.416,h+.532,z+.08,Math.min(8,Math.floor(w*4.26)))
  const offset=w*.261
  for(let i=0;i<3;i++){
    const x=offset+.071*(i-1)
    b.cyl(.017,.017,.179,steel,[x,h+.441,z+.079],undefined,8)
    b.cyl(.024,.024,.107,i===0?cherry:honey,[x,h+.306,z+.079],undefined,8)
  }
  toolbox(b,-offset,h,.042)
  vice(b,offset,h,.032)
}

export function tyreStand(k:Kit){
  const {w,b,h,e}=k
  workTop(k,iron,iron)
  for(let i=0;i<3;i++){
    const x=w*(i-1)*.172
    wheel(b,0,h+.314,x,.294)
  }
  b.box(.681,.147,.051,'#794432',[0,h+.072,w*.341])
  tag(b,0,h+.095,w*.371,.261)
  if(e.id%2)b.box(.224,.042,.187,wood,[0,h+.014,-.324])
}

function jacket(b:Builder,x:number,y:number,z:number,color:string,length:number){
  const shape=new T.Shape()
  shape.moveTo(-.094,0)
  shape.lineTo(-.223,-.054);shape.lineTo(-.154,-.266);shape.lineTo(-.183,-length)
  shape.lineTo(.184,-length);shape.lineTo(.159,-.266);shape.lineTo(.219,-.054)
  shape.lineTo(.097,0);shape.lineTo(.048,-.049);shape.lineTo(-.047,-.049)
  shape.closePath()
  b.extrude(shape,.056,color,[x,y,z-.029])
  for(const s of sides){
    rod(b,[x+s*.188,y-.077,z],[x+s*.221,y-length*.844,z+.022],.044,color,true)
    rod(b,[x+s*.097,y-.033,z+.042],[x+s*.011,y-.214,z+.042],.028,linen,true)
    b.box(.107,.021,.012,brass,[x+s*.094,y-length*.738,z+.036])
    rod(b,[x+s*.181,y-.037,z-.022],[x,y+.072,z-.022],.008,chestnut)
  }
  b.torus(.027,.007,brass,[x,y+.093,z-.022],[0,0,-.277],PI*1.35)
  for(let i=0;i<3;i++)b.cyl(.008,.008,.01,gold,[x,y-.278-i*.057,z+.037],[PI*.5,0,0],7)
}

export function rail(k:Kit){
  const {b,w,d,h,rng}=k
  b.box(w,.113,d,walnut,[0,.057,0])
  const count=Math.max(1,Math.floor((w-.091)/.606))
  for(const s of sides)b.cyl(.023,.027,h,brass,[s*(w-.079)*.5,h*.5,0],undefined,8)
  b.cyl(.022,.022,w-.051,gold,[0,h-.051,0],[0,0,PI*.5],10)
  for(let i=0;i<count;i++){
    const x=(w-.094)*((i+.5)/count-.5)
    jacket(b,x,h-.168,.021,rng.pick(signs),rng.range(.58,.827))
    if(count>1){
      for(let j=0;j<3;j++)b.box(.351,.062,.261,rng.pick(signs),[x,.148+j*.062,0],[0,rng.range(-.041,.061),0])
    }
  }
}

export function sewing(k:Kit,x:number,y:number,z:number){
  const {b,tint}=k
  b.box(.373,.046,.199,walnut,[x,y+.024,z])
  b.box(.365,.014,.188,steel,[x,y+.052,z])
  b.box(.098,.199,.088,tint,[x+.117,y+.156,z])
  b.box(.292,.077,.091,tint,[x,y+.247,z])
  b.box(.063,.105,.071,tint,[x-.119,y+.208,z])
  b.cyl(.004,.004,.098,steel,[x-.116,y+.105,z],undefined,7)
  b.box(.032,.008,.027,ink,[x-.112,y+.068,z])
  b.cyl(.074,.074,.023,brass,[x+.174,y+.217,z],[0,0,PI*.5],14)
  b.cyl(.019,.019,.047,'#8b3033',[x+.083,y+.313,z],undefined,9)
  b.box(.143,.014,.007,gold,[x+.022,y+.242,z+.046])
}

export function tailorDesk(k:Kit){
  const {w,b,h,e,rng}=k
  consoleCase(k,walnut,chestnut)
  till(b,-w*.284,h,0,e.id)
  sewing(k,w*.231,h,.017)
  if(w>1.76)for(let j=0;j<4;j++)b.box(.277,.038,.184,rng.pick(signs),[-.057,h+.021+j*.037,.126],[0,j*.089,0])
}

export function swatches(k:Kit){
  const {b,w,d,h,rng}=k
  workTop(k,wood,walnut)
  sewing(k,-w*.226,h,.032)
  for(let i=0;i<8;i++){
    const x=w*.199+(i%4-1.5)*.091,z=d*(i>3?-.147:.162)
    const color=i===2?'#b9723b':rng.pick(signs)
    b.cyl(.036,.036,.11,color,[x,h+.062,z],undefined,9)
    for(const s of sides)b.cyl(.039,.039,.01,paper,[x,h+.062+s*.056,z],undefined,9)
  }
}

export function fabrics(k:Kit){
  const {b,w,h,d,rng,tint}=k
  b.box(w-.047,h,d-.043,tint,[0,h*.5,0])
  for(const s of sides)b.box(w,.054,d,walnut,[0,h*.5+s*(h-.054)*.5,0])
  for(let i=0;i<5;i++){
    const x=w*((i+.5)/5-.5),color=rng.pick(signs)
    b.cyl(.074,.074,d*.794,color,[x,h+.078,0],[PI*.5,0,0],12)
    b.cyl(.023,.023,d*.808,cream,[x,h+.078,0],[PI*.5,0,0],9)
    b.box(.146,.511,.009,color,[x,h-.223,d*.41],[0,.031,.04])
  }
}
