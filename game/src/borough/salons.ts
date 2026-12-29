import * as T from 'three'
import {Builder} from '../core/builder'
import type {Entry} from './addresses'
import {pictures} from './finishes'
import {PI,bark,brass,chestnut,cream,gold,honey,linen,paper,rod,sides,trim,walnut,wood} from './joinery'
import {arch,roundel} from './moulding'

const gilt='#d0a359',edge='#f3d9a5',shadow='#764a28',dark='#382721'
const pine='#345347',light='#f9eac6',glass='#96aa99'

export function panelPair(e:Entry,wall:Builder,target:Builder){
  for(const s of sides)target.merge(wall,[s*e.width*.5,0,-e.depth*.5],-s*PI*.5)
}

function rim(b:Builder,x:number,y:number,z:number,w:number,d:number,section:number,h:number,color:string){
  for(const s of sides){
    b.box(w,h,section,color,[x,y,z+s*(d-section)*.5])
    b.box(section,h,d-2*section,color,[x+s*(w-section)*.5,y,z])
  }
}

function dado(b:Builder,d:number,h:number,base:string,trimColor:string,width:number){
  const count=Math.round((d-.17)/width),pitch=(d-.17)/count
  b.box(d-.11,h,.051,base,[0,h*.5,.143])
  for(let j=0;j<count;j++){
    const x=(j-(count-1)*.5)*pitch
    trim(b,pitch-.123,h-.217,x,h*.5,.181,trimColor,.016)
    trim(b,pitch-.189,h-.281,x,h*.5,.184,trimColor,.009)
  }
  b.box(d-.11,.083,.089,base,[0,h,.161])
  b.box(d-.11,.019,.06,trimColor,[0,h+.045,.194])
  b.box(d-.11,.094,.061,trimColor,[0,.054,.171])
}

function piers(b:Builder,d:number,h:number,ornate:boolean){
  const shank=ornate?dark:walnut,band=ornate?gilt:chestnut
  const end=d*.5-.303
  for(let j=-2;j<=2;j++){
    const x=j*end*.5
    b.box(.227,h,.061,shank,[x,h*.5,.179])
    for(const s of sides){
      b.box(.033,h-.332,.029,band,[x+s*.106,h*.5,.212])
      b.box(.016,h-.347,.022,ornate?edge:honey,[x+s*.064,h*.5,.214])
    }
    for(const y of [.104,h-.11]){
      b.box(.316,.181,.107,shank,[x,y,.173])
      b.box(.336,.061,.103,band,[x,y,.208])
    }
    if(ornate){
      for(const y of [1.172,h-.442])roundel(b,x,y,.211,.082,shadow,gilt)
    }else{
      for(const y of [1.226,h-.389])b.box(.096,.096,.029,brass,[x,y,.213],[0,0,PI*.25])
    }
  }
}

/** An oak beam grid with nested casing, brass pins and painted infill. */
function coffered(e:Entry,b:Builder){
  const {width:w,depth:d,height:h}=e
  const across=(w-.343)/4,along=(d-.474)/6
  for(let i=0;i<4;i++)for(let j=0;j<6;j++){
    const x=(i-1.5)*across,z=(j+.5)*-along-.237
    b.box(across-.072,.109,along-.072,walnut,[x,h-.056,z])
    b.box(across-.346,.037,along-.346,(i+j)%2?chestnut:'#794d30',[x,h-.124,z])
    rim(b,x,h-.178,z,across-.151,along-.151,.098,.121,dark)
    rim(b,x,h-.15,z,across-.343,along-.343,.046,.073,wood)
    rim(b,x,h-.15,z,across-.527,along-.527,.016,.037,gold)
    for(const u of sides)for(const a of sides)
      b.box(.111,.028,.111,brass,[x+u*(across-.725)*.5,h-.15,z+a*(along-.725)*.5],[0,PI*.25,0])
  }
  for(let j=0;j<=6;j++){
    const z=-.237-j*along
    b.box(w-.201,.381,.188,bark,[0,h-.191,z])
    b.box(w-.198,.061,.222,chestnut,[0,h-.371,z])
    b.box(w-.201,.018,.081,brass,[0,h-.401,z])
  }
  for(let i=0;i<=4;i++){
    const x=(i-2)*across
    b.box(.172,.329,d-.163,bark,[x,h-.169,-.5*d])
    b.box(.183,.087,d-.148,chestnut,[x,h-.287,-.5*d])
    b.box(.048,.013,d-.168,gold,[x,h-.339,-.5*d])
  }
}

function leaded(b:Builder,g:Builder,x:number,y:number,z:number,w:number,h:number){
  const count=6,pitch=h/count
  b.box(w+.096,h+.141,.094,dark,[x,y,z])
  g.box(w,h,.027,glass,[x,y,z+.066],undefined,.919)
  trim(b,w+.073,h+.061,x,y,z+.109,walnut,.061)
  trim(b,w-.022,h-.024,x,y,z+.093,brass,.019)
  for(const side of sides)b.box(.021,h,.026,pine,[x+w*.387*side,y,z+.107])
  for(let i=0;i<count;i++){
    const v=y-h*.5+pitch*(i+.5),k=.5*pitch
    for(const side of sides){
      const u=x+w*.39*side
      rod(b,[x,v-k,z+.103],[u,v,z+.103],.012,pine,true)
      rod(b,[u,v,z+.103],[x,v+k,z+.103],.012,pine,true)
    }
    b.box(.136,.136,.023,i%2?gold:pine,[x,v,z+.096],[0,0,PI*.25])
  }
}

export function carnegie(e:Entry,b:Builder,g:Builder){
  const {width:w,depth:d,height:h}=e
  const panel=new Builder('indexed')
  dado(panel,d,.964,bark,chestnut,.826)
  piers(panel,d,4.281,false)
  panel.box(d-.09,.417,.122,walnut,[0,4.439,.168])
  for(let j=0;j<14;j++){
    const x=(j-6.5)*(d-.43)/14
    trim(panel,.718,.291,x,4.443,.244,wood,.036)
    panel.box(.153,.153,.024,honey,[x,4.439,.247],[0,0,PI*.25])
  }
  for(const y of [4.226,4.671]){
    panel.box(d-.078,.107,.238,bark,[0,y,.178])
    panel.box(d-.085,.031,.061,brass,[0,y,.291])
  }
  panelPair(e,panel,b)
  coffered(e,b)
  for(const s of sides){
    const u=s*2.784
    b.box(1.947,h-.26,.064,bark,[u,h*.5,.157-d])
    for(const k of sides)leaded(b,g,u+k*.437,2.49,.182-d,.69,3.357)
    b.box(2.042,.216,.143,walnut,[u,4.391,.217-d])
    b.box(2.122,.062,.114,chestnut,[u,4.226,.252-d])
  }
  b.box(w-.321,.194,.217,walnut,[0,h-.546,.261-d])
  b.box(w-.511,.087,.263,chestnut,[0,h-.713,.238-d])
}

function pictureGilt(e:Entry,b:Builder){
  for(const {w,h,side,z,y} of pictures(e)){
    const q=new Builder('indexed')
    trim(q,w+.168,h+.168,0,y,.192,shadow,.081)
    trim(q,w+.166,h+.166,0,y,.228,gilt,.046)
    trim(q,w+.078,h+.078,0,y,.234,brass,.023)
    trim(q,w+.037,h+.037,0,y,.241,edge,.017)
    for(const a of sides)for(const k of sides){
      const x=a*(w+.104)*.5,v=y+k*(h+.104)*.5
      q.box(.087,.087,.038,gold,[x,v,.249],[0,0,PI*.25])
      q.cyl(.029,.039,.031,edge,[x,v,.268],[PI*.5,0,0],7)
    }
    for(const s of sides){
      const v=y+s*(h+.137)*.5
      for(let a=-.5*w+.061;a<w*.5-.059;a+=.089)q.box(.033,.033,.014,edge,[a,v,.253],[0,0,PI*.25])
    }
    b.merge(q,[side*e.width*.5,0,z],-side*PI*.5)
  }
}

function rosette(b:Builder,x:number,y:number,z:number){
  b.cyl(.746,.784,.088,linen,[x,y-.079,z],undefined,36)
  b.cyl(.637,.678,.089,cream,[x,y-.112,z],undefined,32)
  for(const [r,c] of [[.782,brass],[.706,paper],[.598,gilt],[.257,brass]] as const)
    b.torus(r,.016,c,[x,y-.159,z],[PI*.5,0,0])
  for(let i=0;i<16;i++){
    const a=i*PI/8
    b.box(.078,.039,.256,i%2?gold:honey,[x+.412*Math.sin(a),y-.164,z+.412*Math.cos(a)],[0,a,0])
  }
  b.cyl(.228,.121,.149,brass,[x,y-.186,z],undefined,14)
}

function flourish(b:Builder){
  for(let j=0;j<7;j++){
    const a=(j-3)*PI/10
    const x=.228*Math.sin(a),y=.144*Math.cos(a)
    b.ball(.029,gilt,[x,y,.027],[1,2.843,1],5)
    rod(b,[0,-.072,0],[x,y,.017],.012,gold,true)
  }
  b.box(.113,.119,.043,edge,[0,.026,.046],[0,0,PI*.25])
}

export function frick(e:Entry,b:Builder,g:Builder,lights:T.Vector3[]){
  const {width:w,depth:d,height:h}=e
  const panel=new Builder('indexed')
  dado(panel,d,.833,dark,brass,.939)
  piers(panel,d,4.021,true)
  const leaf=new Builder('indexed')
  flourish(leaf)
  for(let j=-1.5;j<2;j+=1){
    const x=(d-.62)*j*.25
    trim(panel,2.441,.626,x,3.537,.126,gilt,.026)
    trim(panel,2.372,.553,x,3.537,.134,brass,.013)
    panel.merge(leaf,[x,3.457,.142])
    for(const s of sides)roundel(panel,x+s*.981,3.537,.171,.094,shadow,gilt)
  }
  panel.box(d-.021,.482,.118,dark,[0,4.221,.148])
  for(const y of [3.992,4.409,4.491]){
    panel.box(d-.024,.082,.147,shadow,[0,y,.171])
    panel.box(d-.041,.043,.081,gilt,[0,y,.224])
  }
  for(let i=0;i<44;i++)panel.box(.095,.255,.04,walnut,[(i-21.5)*(d-.263)/44,4.2,.224],[0,0,.274])
  panelPair(e,panel,b)
  pictureGilt(e,b)
  const z=.172-d
  for(const side of sides){
    const x=2.816*side
    b.box(1.487,3.812,.131,dark,[x,2.002,z])
    b.box(1.161,2.902,.066,walnut,[x,1.751,z+.071])
    trim(b,1.109,2.793,x,1.75,z+.11,gilt,.026)
    trim(b,.967,2.657,x,1.75,z+.116,brass,.016)
    roundel(b,x,2.44,z+.137,.242,shadow,gilt)
    b.merge(leaf,[x,3.456,z+.142])
    b.box(1.619,.164,.142,shadow,[x,3.939,z+.056])
    b.box(1.722,.041,.111,gold,[x,3.981,z+.104])
  }
  arch(b,0,3.639,z+.051,.636,.038,.062,gilt)
  roundel(b,0,3.908,z+.126,.244,shadow,gold)
  for(let j=0;j<4;j++){
    const k=j*.143
    rim(b,0,h-.098-.083*j,-d*.5,w-.211-2*k,d-.231-2*k,.068,.134,j%2?gold:cream)
  }
  for(const p of lights){
    rosette(b,p.x,h,p.z)
    rim(b,p.x,h-.038,p.z,2.723,2.758,.034,.061,brass)
    rim(b,p.x,h-.029,p.z,2.581,2.616,.024,.049,gold)
  }
  for(const s of sides){
    const x=s*(w*.5-.223)
    b.box(.126,.136,d-.31,walnut,[x,4.699,-d*.5])
    g.box(.053,.074,d-.431,light,[x-s*.068,4.728,-d*.5],undefined,1.148)
  }
}

/** A lower timber vault, divided into three bays. The wall paintings,
 * the counter and the case all stay below the spring line. */
export function warburg(e:Entry,b:Builder,g:Builder){
  const {width:w,depth:d,height:h}=e
  const panel=new Builder('indexed')
  dado(panel,d,.779,walnut,honey,.713)
  panel.box(d-.18,.238,.119,bark,[0,2.947,.151])
  for(let i=0;i<43;i++){
    const x=(i-21)*.221
    panel.box(.094,.094,.06,i%2?gold:chestnut,[x,2.957,.216],[0,0,PI*.25])
    panel.box(.039,.039,.073,i%2?bark:honey,[x,2.957,.246],[0,0,PI*.25])
  }
  panelPair(e,panel,b)
  const center=1.59,radius=1.703,angle=.641
  for(const sign of sides){
    const x=sign*(w*.5-.254)
    b.box(.198,.209,d-.172,walnut,[x,2.767,-d*.5])
    for(const y of [2.719,2.836])b.box(.217,.022,d-.182,brass,[x,y,-d*.5])
  }
  for(let j=0;j<4;j++){
    const z=-.442-j*3.04
    arch(b,0,center,z-.091,radius,.127,.182,bark,angle,PI-angle)
    arch(b,0,center,z-.113,radius-.047,.069,.226,wood,angle,PI-angle)
    arch(b,0,center,z-.012,radius-.067,.026,.024,gold,angle,PI-angle)
    for(const sign of sides){
      const x=sign*(w*.5-.185)
      b.box(.112,2.749,.157,walnut,[x,1.401,z])
      b.box(.032,2.752,.081,brass,[x-.067*sign,1.408,z])
      b.box(.201,.104,.286,chestnut,[x-.038*sign,2.563,z])
      b.box(.364,.062,.339,brass,[x-.111*sign,2.637,z])
      rod(b,[x,2.428,z],[x-.333*sign,2.83,z],.079,walnut,true)
    }
    if(j<3){
      const middle=z-1.52
      rim(b,0,h-.068,middle,1.434,2.598,.076,.128,chestnut)
      rim(b,0,h-.047,middle,1.237,2.397,.024,.081,brass)
      for(let i=-3;i<=3;i++)for(const sign of sides){
        const x=.731*sign
        b.box(.068,.057,.668,walnut,[x,h-.031,middle+i*.387],[0,sign*.593,0])
      }
      for(const sign of sides)for(let k=0;k<3;k++){
        const x=sign*.567
        g.box(.054,.029,.416,k%2?'#d39c56':'#ffe0a3',[x,h-.083,middle+(k-1)*.635],undefined,.837)
      }
    }
  }
  for(const sign of sides){
    const x=sign*1.213
    b.box(.204,2.533,.221,bark,[x,1.284,.116-d])
    b.box(.077,2.422,.072,gold,[x,1.282,.255-d])
  }
  b.box(2.593,.117,.274,walnut,[0,2.263,.141-d])
  b.box(2.66,.029,.207,honey,[0,2.296,.196-d])
}

function highWindow(b:Builder,g:Builder,x:number,y:number,z:number,scale:number){
  const panel=(builder:Builder,depth:number,color:string,shrink:number)=>{
    const shape=new T.Shape()
    const q=scale*shrink
    shape.moveTo(-q,-.331*shrink)
    shape.lineTo(.831*q,-.331*shrink)
    shape.lineTo(q,.259*shrink)
    shape.lineTo(q*.117,.422*shrink)
    shape.lineTo(-q,.301*shrink)
    shape.closePath()
    builder.extrude(shape,depth,color,[x,y,z])
  }
  panel(b,.231,'#303235',1)
  panel(g,.253,'#c3d6d6',.853)
  b.box(scale*1.976,.058,.306,'#383e42',[x-.062,y-.356,z+.126])
  for(const s of sides)b.box(.041,.589,.051,'#54524e',[x+s*scale*.316,y-.019,z+.272])
}

/** A deeply recessed two-way slab and asymmetric projecting lights. */
export function breuer(e:Entry,b:Builder,g:Builder){
  const {width:w,depth:d,height:h}=e
  const pitchX=(w-.262)/4,pitchZ=(d-.246)/11
  const slab='#76746f',steel='#343739',concrete='#9e9a8d'
  for(let i=0;i<4;i++)for(let j=0;j<11;j++){
    const x=(i-1.5)*pitchX,z=-.123-(j+.5)*pitchZ
    b.box(pitchX-.151,.039,pitchZ-.161,slab,[x,h-.024,z])
    rim(b,x,h-.099,z,pitchX-.14,pitchZ-.141,.073,.119,slab)
    for(const s of sides)b.cyl(.039,.041,.016,steel,[x+s*.239,h-.052,z],undefined,7)
  }
  for(let j=0;j<=11;j++){
    const z=-.123-j*pitchZ
    b.box(w-.097,.283,.164,concrete,[0,h-.143,z])
    b.box(w-.104,.052,.108,slab,[0,h-.251,z])
  }
  for(let j=0;j<=4;j++)b.box(.148,.281,d-.22,concrete,[(j-2)*pitchX,h-.142,-d*.5])
  const wall=new Builder('indexed'),light=new Builder('indexed')
  for(let j=0;j<3;j++){
    highWindow(wall,light,(j-1)*3.537,3.189,.11,1.178)
  }
  panelPair(e,wall,b)
  panelPair(e,light,g)
  for(const s of sides){
    const x=s*(w*.5-.179)
    b.box(.044,.129,d-.151,steel,[x,.076,-d*.5])
    b.box(.051,.218,d-.209,slab,[x,.234,-d*.5])
    b.box(.12,.053,d-.174,steel,[x,.352,-d*.5])
    b.box(.054,.054,d-.17,steel,[x,2.799,-d*.5])
  }
  for(let j=0;j<16;j++){
    const x=(j-7.5)*.237
    b.box(.149,.449,.168,j%2?steel:slab,[x,.546,-d+.186],[0,j%2?.217:-.298,0])
    b.box(.139,.887,.147,j%3?steel:concrete,[x,1.759,-d+.169],[0,j%2?-.217:.297,0])
  }
}
