import type {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {PI,bark,brass,chestnut,cream,gold,honey,ink,iron,linen,paper,rod,shade,sides,signs,steel,tag,trim,walnut,wood,workTop,type Kit} from './joinery'
import {bouquet} from './botanical'
import {crate,cup} from './provisions'
import {bicycle,rail} from './workroom'
import type {Stall} from './sidewalk'

const blue='#254b67',green='#31594e',red='#b2402e',ochre='#d69039'

export function card(model:Stall['model']){
  if(model==='menu')return {w:.486,h:.726,y:.661,z:.143}
  if(model==='press')return {w:.44,h:.368,y:.782,z:.256}
}

function easel(b:Builder,p:Stall,detail:boolean){
  const c=shade(p.entry)
  b.box(.576,.817,.044,walnut,[0,.661,.114])
  b.box(.526,.758,.017,green,[0,.661,.127])
  for(const s of sides){
    const x=s*.284
    rod(b,[x,0,.218],[x,1.14,.09],.026,honey,true)
    rod(b,[x,0,-.221],[x,1.073,.083],.024,wood,true)
    if(detail){
      b.box(.016,.025,.329,brass,[x,.319,.017])
      b.cyl(.028,.028,.103,gold,[x,1.084,.117],[PI*.5,0,0],9)
    }
  }
  b.box(.643,.079,.068,c,[0,1.107,.102])
  if(detail){
    trim(b,.518,.764,0,.661,.14,brass,.011)
    b.box(.495,.026,.056,wood,[0,.286,.186])
    b.cyl(.009,.009,.113,cream,[-.117,.309,.176],[0,0,PI*.5],6)
  }else{
    for(let j=0;j<4;j++)b.box(.367-.046*j,.041,.007,cream,[0,.873-j*.112,.146])
  }
}

function postBox(b:Builder,p:Stall,detail:boolean){
  const letters=p.model==='post',h=letters?.823:.629,c=letters?blue:'#98602a'
  const y=letters?.623:.736
  for(const a of sides)for(const s of sides)b.box(.053,.443,.054,iron,[a*.21,.224,s*.173])
  b.box(.595,h,.446,c,[0,y,0])
  if(letters){
    b.cyl(.219,.219,.602,blue,[0,1.003,0],[0,0,PI*.5],16)
    b.box(.446,.108,.061,ink,[0,.917,.231])
    b.box(.49,.029,.079,steel,[0,.966,.253])
    b.box(.246,.139,.029,paper,[0,.631,.221])
    if(detail){
      trim(b,.527,.491,0,.492,.225,iron,.013)
      for(let j=0;j<4;j++)b.box(.181-j*.019,.009,.021,blue,[0,.682-.031*j,.236])
      b.box(.089,.056,.034,steel,[.176,.464,.227])
      b.cyl(.019,.019,.03,ink,[.176,.462,.239],[PI*.5,0,0],8)
      for(const s of sides)b.box(.053,.038,.492,steel,[s*.209,.022,0])
    }
  }else{
    b.box(.615,.059,.48,red,[0,1.064,0])
    b.box(.517,.443,.04,iron,[0,.772,.226])
    b.box(.474,.399,.024,paper,[0,.782,.241])
    b.box(.249,.026,.064,steel,[0,.513,.235])
    if(detail){
      trim(b,.47,.393,0,.781,.256,steel,.012)
      for(let j=0;j<8;j++)b.box(.228,.013,.272,j%2?cream:linen,[-.095,.361+j*.013,.087])
    }else for(let j=0;j<4;j++)b.box(.327,.021,.023,ink,[0,.884-.057*j,.248])
  }
}

function boxwood(b:Builder,rng:Rng,detail:boolean){
  b.cyl(.249,.181,.436,walnut,[0,.219,0],undefined,13)
  b.cyl(.268,.268,.056,brass,[0,.411,0],undefined,14)
  b.cyl(.234,.234,.036,bark,[0,.435,0],undefined,14)
  b.cyl(.041,.045,.536,bark,[0,.664,0],undefined,8)
  b.ball(.279,green,[0,.926,0],[1,1.064,1],10)
  if(detail){
    for(let j=0;j<68;j++){
      const t=rng.range(-1,1),a=2.39996*j
      const r=Math.sqrt(1-t*t)*.219
      const c=rng.pick(['#344d2c','#43572f','#557341','#334531','#698242'])
      b.ball(.088,c,[Math.cos(a)*r,.927+t*.241,Math.sin(a)*r],[1.11,1.09,.97],5)
    }
    for(let j=0;j<14;j++){
      const a=j*PI/7
      b.box(.037,.234,.013,wood,[.224*Math.sin(a),.248,.224*Math.cos(a)],[0,a,0])
    }
  }
}

function flowers(k:Kit,detail:boolean){
  const {b,w,d,rng}=k
  b.box(w,.443,d,green,[0,.224,0])
  b.box(w+.066,.059,d+.054,honey,[0,.462,0])
  if(detail){
    for(let j=0;j<7;j++)b.box(.137,.388,.029,j%2?green:'#375647',[(j-3)*.143,.232,d*.5])
    for(let k=0;k<3;k++)bouquet(b,rng,(k-1)*.328,.491,0,.127,11,k+1)
    tag(b,0,.258,d*.5+.022,.194)
  }else for(let i=0;i<3;i++){
    b.cyl(.123,.094,.241,brass,[(i-1)*.327,.613,0],undefined,7)
    b.ball(.163,[red,ochre,cream][i],[(i-1)*.327,.927,0],1,5)
  }
}

function coffee(b:Builder,detail:boolean){
  b.cyl(.087,.266,.094,ink,[0,.05,0],undefined,12)
  b.cyl(.056,.066,.636,iron,[0,.397,0],undefined,12)
  b.cyl(.221,.046,.051,brass,[0,.722,0],undefined,12)
  b.cyl(.313,.313,.048,walnut,[0,.756,0],undefined,22)
  b.cyl(.321,.321,.016,brass,[0,.766,0],undefined,22)
  if(detail){
    cup(b,-.126,.788,.015)
    b.cyl(.097,.079,.019,cream,[.122,.787,.087],undefined,13)
    b.ball(.056,honey,[.12,.831,.086],[1.292,.61,.813],8)
    b.cyl(.048,.062,.104,steel,[.061,.834,-.139],undefined,10)
    for(let j=0;j<6;j++){
      const a=j*2.4
      b.box(.067,.116,.007,j%2?paper:linen,[.066+.018*Math.cos(a),.908,-.132+.018*Math.sin(a)],[.077,a,.139])
    }
  }else b.cyl(.069,.051,.12,cream,[-.111,.831,.023],undefined,7)
}

function cases(k:Kit,detail:boolean,loaves:boolean){
  const {b,w,d,rng}=k
  const h=loaves?.674:.633
  workTop({...k,h},honey,wood)
  for(const s of sides){
    const x=w*.242*s
    if(!loaves&&detail){
      crate(b,rng,x,h,0,w*.476,d-.021,s<0?red:'#87a154')
      tag(b,x,h+.078,d*.5+.012,.183)
    }else{
      b.box(w*.467,.151,d-.029,wood,[x,h+.078,0])
      if(detail){
        for(let j=0;j<8;j++){
          const u=x+rng.range(-.141,.151),z=rng.range(-.138,.084)
          b.ball(.048,j%2?honey:'#bf6938',[u,h+rng.range(.211,.274),z],
            [1,rng.range(3.49,4.41),.927],7)
        }
        b.box(w*.453,.029,d,honey,[x,h+.138,0])
        tag(b,x,h+.089,d*.5,.173)
      }else if(loaves)b.box(w*.363,.261,d*.638,honey,[x,h+.253,0])
      else b.box(w*.361,.092,d*.769,s<0?red:'#87a154',[x,h+.172,0])
    }
  }
}

function reading(k:Kit,detail:boolean,records:boolean){
  const {b,w,d,tint,rng}=k
  for(const j of sides){
    b.box(.061,.891,d,walnut,[j*(w-.061)*.5,.61,0])
    for(const s of sides)b.cyl(.077,.077,.049,ink,[j*(w-.092)*.5,.079,s*.177],[0,0,PI*.5],9)
  }
  if(records){
    b.box(w,.228,d,tint,[0,.591,0])
    b.box(w,.091,d,walnut,[0,.181,0])
    if(detail){
      for(let j=-1;j<=1;j++){
        const x=j*.316
        for(let i=0;i<13;i++){
          const z=-.212+i*.031
          b.box(.303,.297,.022,rng.pick(signs),[x,.771,z],[-.103,0,0])
        }
        b.cyl(.126,.126,.011,ink,[x,.808,.182],[PI*.5,0,0],19)
        b.cyl(.041,.041,.014,rng.pick(signs),[x,.808,.191],[PI*.5,0,0],12)
        tag(b,x,.632,d*.5+.011,.221)
      }
    }else for(const s of [-1,0,1])b.box(.304,.252,.429,signs[s+2],[s*.316,.826,0])
  }else{
    for(let i=0;i<3;i++){
      const y=.162+i*.311
      b.box(w,.041,d,wood,[0,y,0])
      if(detail){
        let x=.073-w*.5
        while(x<w*.5-.134){
          const width=rng.range(.03,.072),h=rng.range(.19,.284)
          const c=rng.pick(signs)
          b.box(width,h,.29,c,[x+width*.5,y+.022+h*.5,.083])
          b.box(width*.697,.012,.015,cream,[x+width*.5,y+.831*h,.228])
          x+=width+.005
        }
        b.box(w,.039,.053,brass,[0,y+.074,d*.5-.013])
      }else for(let j=0;j<4;j++){
        b.box(.203,.222,.391,signs[i+j],[(j-1.5)*.218,y+.129,.022])
      }
    }
  }
}

function casesOnWheels(k:Kit,detail:boolean){
  const {b,w,d,rng}=k
  b.box(w,.063,d,brass,[0,.193,0])
  for(const s of sides){
    const x=s*(w*.5-.087)
    for(const t of sides)b.cyl(.086,.086,.062,ink,[x,.086,t*.19],[PI*.5,0,0],11)
    b.cyl(.028,.028,1.008,brass,[x,.712,-.126],undefined,9)
  }
  b.cyl(.029,.029,w-.118,brass,[0,1.214,-.126],[0,0,PI*.5],11)
  for(let j=0;j<3;j++){
    const x=(j-1)*.321,y=.236,h=rng.range(.472,.792)
    b.box(.301,h,.344,rng.pick(signs),[x,y+h*.5,.011])
    if(detail){
      for(const s of sides)b.box(.029,h,.367,chestnut,[x+.091*s,y+h*.5,.012])
      b.box(.143,.034,.047,brass,[x,y+h+.016,.017])
      trim(b,.303,h,x,y+h*.5,.186,brass,.012)
      tag(b,x,y+h*.612,.207,.133)
    }
  }
}

export function stand(b:Builder,p:Stall,detail:boolean){
  const e=p.entry,rng=new Rng(173*e.id+p.bit)
  const k:Kit={b,e,p,rng,w:p.w,d:p.l,h:p.h,tint:shade(e),lit:b,clear:b}
  switch(p.model){
    case 'menu':easel(b,p,detail);break
    case 'planter':boxwood(b,rng,detail);break
    case 'flowers':flowers(k,detail);break
    case 'post':case 'press':postBox(b,p,detail);break
    case 'coffee':coffee(b,detail);break
    case 'apple':case 'bread':cases(k,detail,p.model==='bread');break
    case 'books':reading(k,detail,false);break
    case 'vinyl':reading(k,detail,true);break
    case 'bags':casesOnWheels(k,detail);break
    case 'cycle':
      if(detail){
        bicycle(b,0,.014,0,k.tint)
        rod(b,[-.113,.328,0],[-.226,.007,.211],.011,steel,true)
      }else{
        for(const s of sides)b.torus(.306,.042,ink,[s*.515,.345,0])
        rod(b,[-.515,.345,0],[-.176,.861,0],.023,k.tint,true)
        rod(b,[.515,.345,0],[.391,1.041,0],.025,steel,true)
        b.box(.619,.051,.054,k.tint,[.114,.812,0])
      }
      break
    case 'coats':
      if(detail)rail(k)
      else{
        b.box(p.w,.081,p.l,walnut,[0,.041,0])
        for(const s of sides)b.box(.057,p.h,.057,brass,[s*.496,p.h*.5,0])
        b.box(p.w,.048,.048,gold,[0,p.h-.041,0])
        b.box(.446,.72,.116,k.tint,[0,1.036,0])
      }
      break
  }
}
