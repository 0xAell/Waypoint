import {Builder} from '../core/builder'
import {BufferGeometry,Float32BufferAttribute} from 'three'
import {Rng} from '../core/math'
import type {Entry} from './addresses'
import {layout} from './arrangement'
import {alongWall,type Fixture} from './rooms'
import {PI,bark,brass,chestnut,cream,gold,honey,ink,iron,linen,paper,rod,shade,sides,signs,steel,walnut,wood} from './joinery'

type Draw=(b:Builder,i:number)=>void
type Drop=(first:number,height:number,base:number)=>void
const berries=['#b83724','#ac372a','#8b2831','#99a63e','#cc753c','#e8982c']
const covers=['#763834','#a26a31','#305968','#313947','#36644c','#704331']

// A broken edge has a torn outline at the end of the grain. This is a
// short triangle strip with separate cap and edge normals.
function split(b:Builder,w:number,d:number,face:string,end:string,back:string){
  const steps=[.37,.42,.337,.51,.351,.39,.31],z=(j:number)=>d*(j/6-.5)
  const core:number[]=[],veneer:number[]=[],edge:number[]=[]
  function quad(dst:number[],...v:number[]){
    dst.push(...v.slice(0,9),...v.slice(6),...v.slice(0,3))
  }
  const a=-w*.5,y=.061
  for(let j=0;j<6;j++){
    const x=steps[j]*w,t=steps[j+1]*w,u=z(j),v=z(j+1)
    quad(veneer,a,y,u, a,y,v, t,y,v, x,y,u)
    quad(core,a,0,u, x,0,u, t,0,v, a,0,v)
    quad(edge,x,0,u, x,y,u, t,y,v, t,0,v)
  }
  const u=z(0),v=z(6),x=steps[0]*w,t=steps[6]*w
  quad(core,a,0,u, a,0,v, a,y,v, a,y,u)
  quad(core,a,0,u, a,y,u, x,y,u, x,0,u)
  quad(core,a,0,v, t,0,v, t,y,v, a,y,v)
  const add=(verts:number[],c:string)=>b.add(new BufferGeometry().setAttribute('position',new Float32BufferAttribute(verts,3)),c)
  add(veneer,face);add(edge,end);add(core,back)
}

/** Reuse the axes of the intact cabinet. Limit larger pieces to the space
 * it occupied. Lighter goods can roll a little way into the aisle. */
export function scatter(e:Entry,p:Fixture,all:Builder,drop:Drop){
  const r=new Rng(e.id*157+p.bit*31+117),side=alongWall(e,p)
  const w=side?p.l:p.w,d=side?p.w:p.l
  const angle=side?-Math.sign(p.u)*PI*.5:0
  const s=Math.sin(angle),c=Math.cos(angle),tint=shade(e)
  function put(x:number,z:number,h:number,base:number,yaw:number,draw:Draw,i=0){
    const b=new Builder('indexed'),first=all.vertexCount
    draw(b,i)
    all.merge(b,[p.u+c*x+s*z,0,-p.d-s*x+c*z],angle+yaw)
    drop(first,h,base)
  }
  function stock(n:number,draw:Draw,reach=.24,level=p.h){
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5)+r.range(-.123,.123)
      const z=d*.341+r.range(-.24,reach+.164)
      const h=p.part==='case'?level*r.range(.24,.953):level
      put(x,z,h,Math.abs(z)<d*.296?.098:.015,r.range(-1.86,1.86),draw,j)
    }
  }
  const count=Math.max(2,Math.ceil(w/.663))
  const fitting=(p.part==='planter'||p.part==='seat'||p.part==='desk'||p.part==='table')?p.part:layout[e.kind][p.part]
  const metal=['tool rack','workbench','wheel stand','baggage cart','espresso bar'].includes(fitting)
  const slatted=['produce rack','fruit crates','flower stand','bread cart','record bins','parcel table'].includes(fitting)
  const marble=['exhibit','pedestal','plinth'].includes(fitting)
  const service=['cake stand','pastry case','cup rack'].includes(fitting)
  const timber=metal?iron:walnut
  if(fitting!=='planter'){
    // Slabs keep the finish of the original fronts. Unpainted end grain
    // and a short length of edging mark the broken corners.
    const n=count+(r.chance(.38)?1:0),width=w/n
    for(let i=0;i<n;i++){
      put(width*(i-(n-1)*.5),r.range(-.21,.17)*d,r.range(.831,1)*p.h,.013,r.range(-.71,.69),b=>{
        const z=Math.min(.569,d*r.range(.29,.693)),a=width*r.range(.74,1.067)
        if(metal||service){
          const finish=metal?steel:gold,foot=metal?iron:chestnut
          for(const side of sides){
            b.box(a,.041,.037,finish,[0,.028,z*side*.451])
            b.box(.059,.036,z,foot,[a*side*.426,.021,0])
          }
          b.box(.058,.022,z*.971,finish,[-a*.13,.056,0],[0,-.196,0])
          if(!i)b.box(a*.842,.021,z*.792,metal?tint:cream,[0,.014,0])
        }else if(slatted){
          for(let j=0;j<3;j++)b.box(a,.024,z*.239,r.pick([wood,honey,chestnut]),[0,.048,(j-1)*z*.312])
          for(const side of sides)b.box(.037,.036,z,walnut,[a*.371*side,.012,0])
        }else{
          const top=marble?r.pick([cream,linen,steel]):fitting==='desk'?tint:r.pick([walnut,chestnut,wood])
          split(b,a,z,top,marble?linen:honey,marble?steel:timber)
          if(i%2===0)b.box(a*.697,.021,.027,brass,[-a*.127,.041,z*.5])
        }
      })
    }
    for(let j=0;j<n+1;j++){
      const x=w*r.range(-.36,.36),z=r.range(-.287,.42)*d
      put(x,z,p.h*r.range(.18,.82),j%2?.089:.021,r.range(-1.14,1.12),b=>{
        const len=r.range(.226,.471)
        b.box(len,.043,.064,marble?cream:timber,[0,.014,0],[0,0,r.range(-.117,.151)])
        b.box(.046,.038,.074,metal?steel:marble?linen:wood,[len*.41,.028,0])
      })
    }
  }
  function pages(b:Builder){
    b.box(.177,.008,.133,paper)
    b.box(.061,.002,.03,linen,[.034,.005,.031])
    b.box(.037,.002,.042,tint,[-.055,.005,-.029])
    for(let i=0;i<3;i++)b.box(.071,.002,.004,iron,[.032,.006,-.036+i*.013])
  }
  function volume(b:Builder){
    b.box(.177,.033,.241,r.pick(covers))
    b.box(.168,.023,.242,cream,[.006,0,.002])
    b.box(.117,.003,.035,gold,[0,.017,-.041])
  }
  function cup(b:Builder){
    b.cyl(.051,.037,.094,cream,[0,0,0],[0,0,PI*.5],10)
    b.cyl(.042,.042,.009,walnut,[-.047,0,0],[0,0,PI*.5],10)
    b.cyl(.039,.039,.013,linen,[.049,0,0],[0,0,PI*.5],10)
  }
  function bouquet(b:Builder){
    const color=r.pick(['#f7d18a','#d74b34','#ba3655','#e68c3e'])
    rod(b,[-.129,.008,-.037],[.103,.029,.01],.007,'#516633',true)
    b.ball(.045,'#3f6640',[-.02,0,.031],[1.35,.24,.54],6)
    b.ball(.047,color,[.121,.034,.01],[1.08,.84,.931],7)
    b.ball(.024,'#d19c47',[.139,.061,.01],1,6)
  }
  function wheel(b:Builder){
    b.torus(.242,.023,ink,[0,0,0],[PI*.5,0,0])
    b.torus(.216,.008,steel,[0,0,0],[PI*.5,0,0])
    for(let i=0;i<8;i++)b.box(.444,.006,.004,steel,[0,0,0],[0,PI*i/8,0])
    b.cyl(.023,.023,.098,iron,undefined,undefined,9)
  }
  function vinyl(b:Builder){
    b.cyl(.144,.144,.011,ink,undefined,undefined,19)
    b.cyl(.053,.053,.006,r.pick(signs),[0,.006,0],undefined,15)
    b.cyl(.005,.005,.009,cream,[0,.008,0],undefined,8)
  }
  function tools(b:Builder,i:number){
    if(i%2){
      b.box(.164,.022,.026,steel)
      for(const side of sides)b.box(.039,.026,.013,steel,[.092,.001,.021*side],[0,-side*.366,0])
    }else{
      b.box(.178,.012,.013,steel)
      b.box(.091,.04,.04,'#b73d27',[.08,0,0])
    }
  }
  function cloth(b:Builder){
    const c=r.pick(signs)
    b.box(.29,.049,.23,c)
    b.box(.277,.028,.114,c,[0,.024,.039],[0,-.086,.104])
    b.box(.152,.009,.02,linen,[.005,.045,.078],[0,-.086,.104])
  }
  switch(fitting){
    case 'desk':
      if(['gallery','apartment','hotel','books'].includes(e.kind)){
        stock(4,pages)
        stock(1,volume)
      }else{
        put(-w*.244,.142,p.h,.114,.263,b=>{
          b.box(.313,.097,.271,ink)
          b.box(.309,.078,.144,iron,[0,.073,-.049],[.418,0,0])
          b.box(.271,.018,.082,'#436261',[0,.126,-.029],[.418,0,0])
          for(let i=0;i<5;i++)b.box(.033,.018,.026,i===4?gold:linen,[.046*(i-2),.055,.081])
        })
        if(e.kind==='cafe'||e.kind==='bakery')stock(3,cup)
        if(e.kind==='florist')stock(4,bouquet)
        if(e.kind==='workshop')stock(4,tools)
        if(e.kind==='music')stock(2,vinyl)
        stock(3,pages)
      }
      break
    case 'planter':
      put(0,0,.253,.008,.183,b=>b.ball(.223,bark,[0,0,0],[1,.212,.781],9))
      stock(9,(b,i)=>{
        const c=r.pick(['#975438','#bd7958','#87452f'])
        b.cone(.087,.091,c,[0,.04,0],[.19,i,.384],4)
        b.ball(.069,'#40693c',[.087,.071,0],[1.172,.246,.517],6)
      },.172)
      break
    case 'table':
      put(.017,.05,p.h,.102,.123,b=>{
        b.cyl(.265,.271,.049,walnut,undefined,undefined,15)
        b.cyl(.27,.271,.014,gold,[0,.013,0],undefined,15)
      })
      if(e.kind==='hotel')stock(3,bouquet)
      else{stock(1,cup);stock(1,volume)}
      break
    case 'seat':case 'sofa':case 'bench':
      if(p.label==='stool'){
        put(.012,.079,p.h,.119,.04,b=>{
          b.cyl(.249,.247,.086,tint,undefined,undefined,16)
          b.torus(.205,.016,brass,[.119,.052,-.081],[1.61,0,.091])
        })
      }else{
        const pads=Math.max(1,Math.round(w/.719))
        for(let j=0;j<pads;j++){
          put((j-(pads-1)*.5)*(w-.136)/pads,.161,.469,.114,r.range(-.22,.24),b=>{
            const a=(w-.149)/pads-.013
            b.box(a,.122,.427,e.kind==='hotel'?'#7b392f':tint)
            b.box(a+.004,.012,.433,gold,[0,.016,0])
          })
        }
      }
      break
    case 'book table':case 'bookcase':case 'reading stand':
      stock(count+4,volume,.422)
      stock(3,pages)
      break
    case 'record rack':case 'record bins':case 'turntable':
      stock(fitting==='turntable'?1:count+1,vinyl,.366)
      stock(3,b=>{
        b.box(.282,.016,.286,r.pick(covers))
        b.box(.206,.006,.131,cream,[0,.011,-.021])
      })
      break
    case 'mail rack':
      stock(count+2,b=>{
        b.box(.24,.041,.162,brass)
        b.box(.182,.003,.013,ink,[0,.022,-.045])
        b.box(.136,.004,.046,paper,[-.022,.021,.02])
        b.cyl(.014,.014,.017,gold,[.078,.03,.021],undefined,6)
      })
      stock(count+4,pages,.413)
      break
    case 'sorting rack':case 'parcel table':
      stock(count+1,b=>{
        b.box(.235,.124,.171,honey)
        b.box(.029,.126,.173,paper,[-.046,0,0])
        b.box(.079,.005,.052,cream,[.036,.062,.018])
      })
      stock(count+2,pages)
      break
    case 'tool rack':case 'wheel stand':
      stock(fitting==='tool rack'?1:2,wheel,.167)
      stock(3,tools,.333)
      break
    case 'workbench':stock(7,tools,.434);break
    case 'luggage rack':case 'baggage cart':
      stock(Math.min(4,count),b=>{
        b.box(.391,.158,.277,r.pick(covers))
        for(const side of sides){
          b.box(.036,.167,.282,walnut,[.114*side,0,0])
          b.box(.038,.02,.046,brass,[.114*side,.081,.091])
        }
        b.box(.119,.021,.046,chestnut,[0,0,.147])
      })
      stock(3,pages)
      break
    case 'produce rack':case 'fruit crates':
      stock(count*2+7,(b,i)=>{
        b.ball(.064,r.pick(berries),[0,0,0],[1,.979,.954],7)
        if(i%2)b.box(.012,.036,.012,bark,[0,.073,0],[0,0,.302])
      },.528)
      break
    case 'cake stand':case 'pastry case':
      stock(6,b=>{
        b.ball(.077,honey,[0,0,0],[1.134,.65,.955],7)
        b.ball(.069,paper,[0,.026,0],[.81,.42,.76],7)
        b.ball(.023,'#a52421',[.014,.058,0],1,6)
      })
      stock(7,b=>b.cone(.104,.012,'#85a7af',[0,0,0],undefined,3),.338)
      break
    case 'bread cart':case 'bread rack':
      stock(count+5,b=>{
        b.ball(.069,r.pick([honey,'#b0632b','#a5522f']),[0,0,0],[2.39,.79,1],9)
        for(let j=0;j<3;j++)b.box(.017,.011,.071,cream,[(j-1)*.062,.048,0],[0,-.372,0])
      },.39)
      break
    case 'cup rack':case 'espresso bar':stock(count+4,cup,.377);break
    case 'flower rack':case 'flower shelf':case 'flower stand':
      stock(count+3,bouquet,.319)
      stock(3,b=>b.cyl(.111,.064,.207,chestnut,[0,0,0],[0,0,1.366],9))
      break
    case 'sewing table':case 'fabric stand':
      stock(6,b=>{
        b.cyl(.058,.058,.231,r.pick(signs),[0,0,0],[0,0,PI*.5],8)
        b.cyl(.021,.021,.243,cream,[0,0,0],[0,0,PI*.5],8)
      },.34)
      break
    case 'coat rack':stock(count+3,cloth,.327);break
    case 'lamp table':
      put(w*.212,.119,p.h+.433,.101,.411,b=>{
        b.cyl(.141,.086,.197,cream,[.159,0,0],[0,0,1.327],13)
        b.cyl(.019,.019,.297,brass,[-.064,0,0],[0,0,1.327],9)
        b.cyl(.107,.107,.032,walnut,[-.213,-.039,0],[0,0,1.327],12)
      })
      stock(5,pages,.297)
      break
    case 'plinth':case 'pedestal':case 'exhibit':
      stock(7,b=>{
        const stone=r.pick([linen,steel,cream,'#9e7643'])
        b.cone(.147,.137,stone,[0,0,0],[.411,.311,.42],5)
        b.box(.096,.036,.088,stone,[.112,.014,0],[.277,.581,.132])
      },.359)
      break
  }
}
