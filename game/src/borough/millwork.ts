import {Builder} from '../core/builder'
import {PlaneGeometry,type BufferAttribute,type BufferGeometry} from 'three'
import {Rng} from '../core/math'
import type {Entry} from './addresses'
import {finishes,pictures,signboard,type Finishes} from './finishes'
import {PI,bark,brass,cream,gold,honey,ink,iron,linen,paper,sides,signs,steel,trim,walnut,wood} from './joinery'
import {ceiling} from './ceiling'
import {bouquet,plant} from './botanical'

function panel(e:Entry,b:Builder,w:number,style:Finishes){
  const h=e.height,modern=e.kind==='gallery'||e.kind==='workshop'
  const height=modern?.231:e.kind==='tailor'?1.174:.959
  b.box(w,h,.101,style.wall,[0,h*.5,.051])
  b.box(w,height,.13,style.dado,[0,height*.5,.065])
  b.box(w,.106,.169,style.trim,[0,.053,.085])
  b.box(w,.035,.166,style.trim,[0,height,.084])
  if(!modern){
    const count=Math.max(2,Math.round(w/.926)),step=w/count
    const formal=e.kind==='hotel'||e.kind==='apartment'||e.kind==='books'
    for(let i=0;i<count;i++){
      const x=step*(i-(count-1)*.5)
      if(formal){
        trim(b,step-.071,height-.223,x,.534*height,.143,style.trim,.032)
        trim(b,step-.128,height-.28,x,.534*height,.151,brass,.009)
      }else b.box(.053,height-.117,.044,style.dado,[x+step*.5-.026,height*.5+.047,.127])
    }
    b.box(w,.012,.176,formal?gold:linen,[0,height+.029,.088])
  }
  for(const [y,size,depth] of [[.121,.067,.152],[.076,.061,.192],[.033,.049,.213]]){
    b.box(w,size,depth,modern?style.trim:style.ceiling,[0,h-y,depth*.5])
  }
}

function furnace(b:Builder,g:Builder,x:number,w:number){
  const z=.237
  b.box(w,1.82,.179,iron,[x,1.11,z])
  for(let j=0;j<3;j++){
    const y=.573+j*.468
    b.box(w-.061,.412,.05,steel,[x,y,z+.111])
    b.box(w-.187,.284,.042,ink,[x,y-.011,z+.136])
    g.box(w-.243,.196,.037,'#af5931',[x,y-.06,z+.146],undefined,.61)
    b.box(w-.172,.026,.049,iron,[x,y+.073,z+.155])
    b.box(w-.216,.022,.062,steel,[x,y+.081,z+.171])
    for(let i=.27;i<w-.24;i+=.223)b.ball(.077,honey,[x-w*.5+i,y-.087,z+.148],[1,.48,.626],6)
  }
  b.box(w-.054,.216,.079,'#4b504d',[x,1.869,z+.091])
  for(let i=0;i<3;i++){
    const u=x+(i-1)*w*.23
    b.cyl(.051,.051,.027,steel,[u,1.869,z+.145],[PI*.5,0,0],12)
    b.box(.014,.036,.006,ink,[u+.01,1.882,z+.161],[0,0,-.486])
  }
  b.box(w+.034,.136,.29,steel,[x,2.012,z+.01])
}

function jars(b:Builder,rng:Rng,x:number,w:number,dark:boolean){
  b.box(w,1.891,.071,dark?'#3e372e':'#506758',[x,1.184,.187])
  for(let k=0;k<5;k++){
    const y=.302+.42*k
    b.box(w,.053,.263,walnut,[x,y,.247])
    const n=Math.max(2,Math.floor((w-.081)/.219))
    for(let j=0;j<n;j++){
      const u=x+(w-.09)*((j+.5)/n-.5),h=rng.range(.203,.297)
      const body=dark?rng.pick([cream,'#886049','#4e392f']):rng.pick(['#913e33','#709359',paper])
      b.cyl(.078,.078,h,body,[u,y+.027+h*.5,.266],undefined,8)
      b.cyl(.081,.081,.021,brass,[u,y+.036+h,.266],undefined,8)
      b.box(.077,.087,.007,j%2?paper:linen,[u,y+.025+h*.5,.345])
      b.box(.047,.011,.008,ink,[u,y+.041+h*.5,.349])
    }
  }
}

function fabric(b:Builder,rng:Rng,x:number,width:number){
  const n=Math.max(2,Math.floor(width/.216))
  for(let i=0;i<n;i++){
    const u=x+width*((i+.5)/n-.5)
    const color=rng.pick(signs),h=rng.range(1.41,1.79)
    b.cyl(.083,.083,h,color,[u,2.082-h*.5,.227],undefined,9)
    b.box(.119,h*.71,.009,color,[u,2.01-h*.49,.307],[0,.068,.018])
    b.box(.133,.081,.013,linen,[u,1.106,.314])
  }
  b.box(width,.068,.284,walnut,[x,2.148,.194])
  b.box(width,.082,.278,walnut,[x,.317,.198])
}

function filing(e:Entry,b:Builder,rng:Rng,x:number,w:number){
  const postal=e.kind==='post',keys=e.kind==='hotel'
  const n=Math.max(2,Math.floor(w/(keys?.236:.301))),step=(w-.099)/n
  const levels=keys?8:7
  const height=1.86/levels
  b.box(w,2.004,.19,walnut,[x,1.287,.164])
  for(let i=0;i<n;i++)for(let j=0;j<levels;j++){
    const u=x+step*(i-(n-1)*.5),y=.337+(j+.5)*height
    if(keys){
      b.box(step-.024,height-.023,.041,'#593924',[u,y,.266])
      b.cyl(.011,.011,.047,brass,[u,y+.041,.313],[PI*.5,0,0],7)
      if(rng.chance(.61)){
        b.torus(.021,.006,gold,[u,y+.03,.328])
        b.box(.014,.068,.011,gold,[u,y-.012,.328])
        b.box(.046,.071,.011,'#976343',[u+.017,y-.031,.341],[0,0,.264])
      }
    }else if(postal){
      b.box(step-.019,height-.028,.039,bark,[u,y,.254])
      const n=rng.int(0,3)
      for(let k=0;k<n;k++)b.box(step*.739,.024,.109,linen,[u,y-height*.387+k*.028,.312],[0,.167,0])
    }else{
      b.box(step-.014,height-.014,.049,rng.chance(.83)?'#ae8151':'#997046',[u,y,.259])
      b.box(step*.681,.017,.013,ink,[u,y+.051,.289])
      b.box(step*.493,.036,.014,paper,[u-.017,y-.044,.284])
      b.cyl(.019,.019,.032,brass,[u+step*.313,y-.041,.291],[PI*.5,0,0],8)
    }
  }
  b.box(w+.051,.077,.289,wood,[x,2.326,.202])
}

function collection(e:Entry,b:Builder,rng:Rng,x:number,w:number){
  const vinyl=e.kind==='music'
  b.box(w,2.36,.096,walnut,[x,1.416,.172])
  const rows=vinyl?4:6
  for(let j=0;j<rows;j++){
    const y=.247+j*2.32/rows
    b.box(w,.052,.252,wood,[x,y,.231])
    if(vinyl){
      const count=Math.max(1,Math.floor(w/.45)),step=w/count
      for(let i=0;i<count;i++){
        const u=x+step*(i-(count-1)*.5),radius=Math.min(step*.416,.19)
        b.box(radius*2.1,radius*2.1,.064,rng.pick(signs),[u,y+.246,.237])
        b.cyl(radius,radius,.028,ink,[u,y+.246,.282],[PI*.5,0,0],16)
        b.cyl(radius*.327,radius*.327,.031,rng.pick([cream,honey]),[u,y+.246,.287],[PI*.5,0,0],11)
      }
    }else for(let i=.079;i<w-.064;i+=.07){
      const u=x+i-w*.5,h=rng.range(.191,.323)
      b.box(.064,h,.121,rng.pick(signs),[u,y+.024+h*.5,.266])
      b.box(.059,.021,.012,gold,[u,y+h*.79,.331])
    }
  }
  b.box(w,.072,.229,wood,[x,2.612,.22])
}

const hands=[
  [43200,.507,.061,.042,.019,ink],
  [3600,.719,.093,.031,.013,ink],
  [60,.826,.221,.014,.009,'#ce402b'],
] as const

function clock(b:Builder,x:number,y:number,z:number,r:number){
  b.cyl(r*.504,r*.504,.145,iron,[x,y,z-.097],[PI*.5,0,0],16)
  b.cyl(r,r,.067,iron,[x,y,z],[PI*.5,0,0],40)
  b.cyl(r*.937,r*.937,.015,steel,[x,y,z+.032],[PI*.5,0,0],40)
  b.cyl(r*.897,r*.897,.017,paper,[x,y,z+.036],[PI*.5,0,0],40)
  for(let j=0;j<60;j++){
    const a=j*PI/30,quarter=j%15===0,hour=j%5===0
    const length=quarter?.209:hour?.149:.071,centre=(.857-length*.5)*r
    b.box(r*(quarter?.066:hour?.044:.012),r*length,.006,ink,
      [x+centre*Math.sin(a),y+centre*Math.cos(a),z+.047],[0,0,-a])
  }
  b.cyl(r*.062,r*.062,.031,ink,[x,y,z+.06],[PI*.5,0,0],16)
  b.cyl(r*.036,r*.036,.007,brass,[x,y,z+.076],[PI*.5,0,0],12)
  const start=b.vertexCount
  for(const hand of hands)b.add(new PlaneGeometry(.01,.01),hand[5],[x,y,z+.055])
  // Keep the three pointers within the room batch. A concealed shop
  // might go many seconds without a draw, so replace its pending range.
  let last=-1
  return (g:BufferGeometry,seconds:number)=>{
    const tick=Math.floor(seconds)||0
    if(tick===last)return
    last=tick
    const p=g.attributes.position as BufferAttribute
    for(let i=0;i<hands.length;i++){
      const [period,tip,tail,wide,narrow]=hands[i]
      const a=tick*PI*2/period,u=r*Math.sin(a),v=r*Math.cos(a),depth=z+.055+i*.006
      const k=start+i*4
      p.setXYZ(k,x+u*tip-v*narrow,y+v*tip+u*narrow,depth)
      p.setXYZ(k+1,x+u*tip+v*narrow,y+v*tip-u*narrow,depth)
      p.setXYZ(k+2,x-u*tail-v*wide,y-v*tail+u*wide,depth)
      p.setXYZ(k+3,x-u*tail+v*wide,y-v*tail-u*wide,depth)
    }
    p.clearUpdateRanges()
    p.addUpdateRange(start*3,36)
    p.needsUpdate=true
  }
}

function rear(e:Entry,b:Builder,lit:Builder,style:Finishes){
  const w=e.width,h=e.height
  const sign=signboard(e)
  const backing=e.kind==='hotel'||e.kind==='music'||e.kind==='books'
  if(backing){
    b.box(sign.w+.212,h-.14,.081,style.dado,[0,h*.5,.157])
    for(let dx=.054;dx<sign.w+.18;dx+=.103)
      b.box(.024,h-.216,.044,style.trim,[dx-sign.w*.5-.107,h*.5,.211])
  }
  b.box(sign.w+.083,sign.h+.079,.112,style.trim,[0,sign.y,.206])
  trim(b,sign.w+.071,sign.h+.064,0,sign.y,.257,brass,.022)
  const width=Math.min(1.91,(w-sign.w)*.5-.51)
  if(width<(e.kind==='workshop'?.351:.541)||h<2.71||e.depth<4.13||e.landmark&&e.kind==='gallery')return
  const rng=new Rng(e.id*811+451)
  for(const side of sides){
    const x=side*(sign.w*.5+.217+.5*width)
    switch(e.kind){
      case 'bakery':
        if(side===1)furnace(b,lit,x,width)
        else jars(b,rng,x,width,true)
        break
      case 'market':
      case 'cafe':
        jars(b,rng,x,width,e.kind==='cafe')
        break
      case 'florist':
        for(let j=0;j<3;j++){
          const y=.348+j*.622
          b.box(width,.044,.273,style.trim,[x,y,.213])
          const n=Math.max(1,Math.floor(width/.383))
          for(let k=0;k<n;k++){
            const u=x+width*((k+.5)/n-.5)
            if(j===1)bouquet(b,rng,u,y+.021,.234,.079,7,(k+3)%7)
            else plant(b,rng,u,y+.021,.234,.086,8)
          }
        }
        break
      case 'books':
      case 'music':
        collection(e,b,rng,x,width)
        break
      case 'apartment':
      case 'post':
      case 'hotel':
        filing(e,b,rng,x,width)
        break
      case 'workshop':
        if(side===1)return {x,r:Math.min(.347,(width+.111)*.443)}
        for(let k=0;k<2;k++){
          const r=Math.min(width*.387,.317),y=1.21+k*.831,h=y+r-.067
          b.box(.089,.18,.023,iron,[x,h-.039,.113])
          for(const side of sides)b.cyl(.009,.009,.009,steel,[x,h-.039+side*.067,.128],[PI*.5,0,0],6)
          b.cyl(.017,.017,.173,steel,[x,h,.208],[PI*.5,0,0],9)
          b.cyl(.018,.018,.078,'#c56139',[x,h+.024,.291],undefined,9)
          b.torus(r,.041,ink,[x,y,.207])
          b.torus(r-.04,.012,steel,[x,y,.207])
          b.torus(r-.009,.003,k?steel:honey,[x,y,.246])
        }
        break
      case 'tailor':
        fabric(b,rng,x,width)
        break
      case 'gallery':
        b.box(.086,h-.192,.076,style.trim,[x,h*.5,.154])
        break
    }
  }
}

function wallFrames(e:Entry,b:Builder,style:Finishes){
  const plain=e.kind==='gallery'||e.kind==='workshop'
  for(const {w,h,side,z,y} of pictures(e)){
    const x=side*e.width*.5
    b.box(.062,h+.097,w+.096,plain?iron:walnut,[x-side*.136,y,z])
    b.box(.048,h+.071,w+.071,plain?linen:style.trim,[x-side*.149,y,z])
    b.box(.029,h+.042,w+.041,cream,[x-side*.163,y,z])
    if(!plain){
      for(const s of sides)b.box(.019,.012,w+.042,gold,[x-side*.171,y+s*(h+.023)*.5,z])
    }
  }
}

export function finishRoom(e:Entry,b:Builder,lit:Builder){
  const style=finishes(e),w=e.width,d=e.depth,r=w*.5
  b.box(w,.09,d,style.base,[0,-.045,-d*.5])
  const end=new Builder('indexed'),lights=new Builder('indexed')
  panel(e,end,w,style)
  const dial=rear(e,end,lights,style)
  b.merge(end,[0,0,-d])
  if(!lights.empty)lit.merge(lights,[0,0,-d])
  const side=new Builder('indexed')
  panel(e,side,d,style)
  for(const s of sides)b.merge(side,[s*r,0,-d*.5],-s*PI*.5)
  wallFrames(e,b,style)
  ceiling(e,b,lit,style)
  if(dial)return clock(b,dial.x,1.855,.257-d,dial.r)
}
