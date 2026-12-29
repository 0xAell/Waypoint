import {Rng} from '../../core/math'
import type {Builder} from '../../core/builder'
import {halos} from './air'
import {bars,rod,Strokes,surface,triangle,wire,type Color} from './forms'
import {vapour} from './mist'
import {tau,tilt,type Pin,type V,type World} from './world'
import {pigment} from './pigment'
import {roomGlass} from './room-glass'
import {neighbourhood,shops} from './shopfronts'

const iron=0x292f3d,oak=0x663b27,cream=0xf0deb9,brass=0xc38946,snow=0xe3f7ff

export function pane(b:Builder,l:Builder,x:number,y:number,z:number,width:number,h:number,
  trim:Color,inside:Color,lit=true,brightness=1){
  b.box(width+.24,h+.23,.113,trim,[x,y,z])
  if(lit)l.box(width,h,.064,inside,[x,y,z+.081],undefined,brightness)
  else b.box(width,h,.064,inside,[x,y,z+.081])
  b.box(.062,h,.066,trim,[x,y,z+.121])
  b.box(width,.063,.069,trim,[x,y+h*.163,z+.121])
  b.box(width+.34,.119,.238,trim,[x,y-h*.5-.096,z+.074])
}

interface Cottage {
  face:number
  roof:number
  trim?:number
  light?:number
  snow?:boolean
  smoke?:boolean
  power?:(w:World)=>number
  loft?:boolean
  shutters?:boolean
}

/** A pair of steep gables. Each window stands ahead of its warm inner
 * pane. Snow, rain barrels and a curl of smoke belong to the same plot. */
export function cottages(w:World,pins:Pin[],o:Cottage){
  const white=o.trim??cream
  const heat=o.light??0xffba57
  const eave=o.loft?5.83:3.71,peak=eave+2.97
  const emission=o.power?w.lens(o.power):undefined
  w.piece('Eaves and shutters',pins,(b,l)=>{
    b.box(8.03,1.11,6.83,0x5c5451,[0,-.119,0])
    b.box(7.93,eave-.26,6.76,o.face,[0,(eave+.27)*.5,0])
    for(const side of [-1,1]){
      const z=3.38*side
      triangle(b,o.face,[-3.96,eave,z],[3.96,eave,z],[0,peak,z])
      for(const x of [-3.89,3.89])b.box(.23,eave,.26,white,[x,eave*.5,z])
      b.box(8.17,.16,.16,white,[0,eave,z])
      const angle=Math.atan2(peak-eave,3.96)
      const rot=tilt(-angle*side)
      b.box(5.831,.24,7.67,o.roof,[2.23*side,peak-1.689,0],rot)
      if(o.snow)b.box(5.934,.19,7.761,snow,[2.26*side,peak-1.47,0],rot)
      b.box(5.81,.214,.16,white,[2.23*side,peak-1.689,3.84],rot)
      for(let i=0;i<5;i++)b.box(.11,.14,7.61,o.roof,[(.27+i*.95)*side,peak-.154-i*.721,0],rot)
      const x=side*2.44
      pane(b,l,x,2.06,3.424,1.34,1.48,white,heat,true,1.27)
      if(o.loft)pane(b,l,x,4.51,3.424,1.19,1.41,white,heat,side===1,1.06)
      for(const j of [-1,1]){
        if(o.shutters!==false)b.box(.331,1.66,.114,o.roof,[x+j*.97,2.06,3.474],[0,-j*.19,0])
        b.box(.062,1.315,.051,iron,[x+j*.548,2.113,3.561])
      }
      for(const k of [-1,1]){
        const z=k*1.79
        b.box(.16,1.51,1.48,white,[side*3.96,2.04,z])
        l.box(.144,1.32,1.27,heat,[side*4.03,2.04,z],undefined,1.23)
        b.box(.14,1.34,.067,white,[side*4.076,2.04,z])
      }
      if(o.snow)for(let j=0;j<17;j++){
        const t=j/16
        const h=.08+.29*(.5+.5*Math.sin(j*1.31+side))
        b.cone(.049+.013*Math.sin(j),h,0xb4d0dd,[side*(.07+t*4.46),peak-.17-3.37*t-h*.5,3.84],[Math.PI,0,0],5)
      }
    }
    b.box(1.59,2.59,.168,white,[0,1.69,3.42])
    b.box(1.36,2.43,.098,o.roof,[0,1.66,3.531])
    pane(b,l,0,2.13,3.59,.73,.78,white,heat,true,1.37)
    b.ball(.066,brass,[.49,1.43,3.662],1,7)
    for(let i=0;i<3;i++)b.box(2.219-i*.12,.173,1.2-i*.31,oak,[0,.062+i*.164,3.943-i*.119])
    pane(b,l,0,eave+.93,3.41,.91,1.06,white,heat,true,1.16)
    b.box(.76,2.54,.91,0x863f32,[-2.14,peak-1.036,-1.461])
    b.box(.94,.183,1.091,iron,[-2.14,peak+.264,-1.461])
    if(o.snow)b.box(1.03,.14,1.147,snow,[-2.14,peak+.397,-1.461])
    b.cyl(.421,.341,.94,oak,[3.649,.417,3.927])
    for(const y of [.17,.78])b.cyl(.421,.418,.079,iron,[3.649,y,3.927])
    if(o.snow)b.ball(.456,snow,[3.649,.89,3.927],[1,.216,1],7)
    else b.cyl(.39,.391,.053,0x45697d,[3.649,.876,3.927])
  },{far:243,pigment:pigment(w,'wood'),emission})
  if(o.smoke)vapour(w,'Smoke from the cookstove',w.offset(pins,-2.14,peak+.42,-1.46),0xe0d6c9,3.12,7.13,.343)
  halos(w,w.offset(pins,0,eave+.93,3.624),heat,3.68,3.16,.21,o.power)
}

interface Facade {
  wall:number
  band:number
  pane?:number
  trim?:number
  floors?:number
  bays?:number
  balconies?:boolean
  snow?:boolean
  fireEscape?:boolean
  bright?:number
  power?:(w:World)=>number
  seed?:number
}

/** A full street front, two return walls, occupied windows, balconies,
 * water pipes, roof equipment and a recessed shop at grade. */
export function apartments(w:World,pins:Pin[],o:Facade){
  const rng=new Rng(o.seed??82534)
  const floors=o.floors??5,bays=o.bays??6
  const slab=bays*3.04+1.21
  const height=3.76+floors*2.94
  const trim=o.trim??0x9e9285,source=o.pane??0xffd38d
  const lighting=roomGlass(w,bays,o.bright??.47,o.power)
  const kind=neighbourhood(w.place.number)
  const wall=pigment(w,'stone')
  const moon=w.place.number===91?.087:.041
  w.play(w=>wall.emissive.copy(w.brush.skyline.value).multiplyScalar(.009+moon*w.site.light.dark))
  w.piece('Lived-in terraces',pins,(b,l)=>{
    b.box(slab,height-3.52,12,o.wall,[0,(height+3.52)*.5,0])
    b.box(slab+.41,.52,12.62,o.band,[0,height-.14,0])
    b.box(slab+.54,.26,12.83,o.snow?snow:trim,[0,height+.13,0])
    shops(b,l,w.place.number,{...o,trim,source,bays})
    for(let i=0;i<3;i++)b.box(3.31+i*.61,rng.range(.83,1.94),2.91,o.band,[slab*(i-1)*.3,height+.68,rng.range(-3.9,3.9)])
    const mast=slab*.33
    b.cyl(.044,.097,4.39,iron,[mast,height+2.15,1.76],undefined,6)
    for(let j=0;j<3;j++)b.box(1.734-j*.28,.044,.044,iron,[mast,height+3.57+j*.29,1.76])
    // Piers continue up the residential blocks. Freight halls and
    // stations carry the slabs on horizontal steel courses instead.
    const upright=kind==='court'||kind==='cafe'
    if(upright)for(let i=1;i<bays;i+=2){
      b.box(.41,height-3.96,.211,o.band,[(i-bays*.5)*3.04,(height+3.58)*.5,6.03])
    }
    if(!upright||o.snow)for(let j=1;j<floors;j+=o.snow?2:1){
      b.box(slab+.193,.17,12.237,o.snow?snow:o.band,[0,3.731+j*2.94,0],undefined,o.snow?1.57:1)
    }
    const rails=new Strokes(),sash=new Strokes()
    for(let i=0;i<bays;i++){
      const x=(i-.5*(bays-1))*3.04
      for(let j=0;j<floors;j++){
        const y=5.01+j*2.94
        surface(l,source,1,1,(u,v)=>[x+1.52*(.5-u),y+1.64*(v-.5),-6.107],.71)
        b.box(1.863,.122,.201,o.snow?snow:trim,[x,y-.909,-6.082])
        sash.band([x,y-.83,-6.149],[x,y+.83,-6.149],[.037,0,0])
        surface(b,trim,1,1,(u,v)=>[x+1.943*(u-.5),y+2.03*(v-.5),6.071])
        surface(l,source,1,1,(u,v)=>[x+1.72*(u-.5),y+1.79*(v-.5),6.143])
        const centre=x+(upright?0:.219)
        b.box(.081,1.81,.137,trim,[centre,y,6.127])
        b.box(2.036,.136,.356,o.snow?snow:trim,[x,y-.96,6.116])
        if(kind!=='station')sash.band([x-.871,y+.413,6.178],[x+.871,y+.413,6.178],[0,.037,0])
        if(o.balconies&&i%3===1){
          b.box(2.67,.16,1.33,trim,[x,y-1.21,6.54])
          b.box(2.63,.227,.158,o.band,[x,y-1.024,7.118])
          b.box(2.74,.072,.117,o.snow?snow:iron,[x,y-.251,7.118])
          for(let k=-4;k<=4;k++)rails.band([x+.307*k,y-1.031,7.118],[x+.307*k,y-.26,7.118],[.039,0,0])
          for(const side of [-1,1]){
            const at=x+side*1.23
            rails.line([at,y-.251,6.009],[at,y-.251,7.118],.041)
            rails.band([at,y-1.171,6.63],[at,y-.251,6.63],[0,0,.047])
          }
        }
      }
    }
    for(const side of [-1,1]){
      const x=side*slab*.5
      b.cyl(.117,.117,height,iron,[x-side*.27,height*.5,6.174],undefined,6)
      for(let i=0;i<3;i++)for(let j=0;j<floors;j++){
        const z=(i-1)*3.27,y=5.01+j*2.94
        surface(l,source,1,1,(u,v)=>[x+side*.071,y+1.68*(v-.5),z+side*1.67*(.5-u)],.69)
        b.box(.18,.134,1.94,o.snow?snow:trim,[x,y-.91,z])
        sash.band([x+side*.117,y-.851,z],[x+side*.117,y+.851,z],[0,0,.04])
      }
    }
    rails.merge(b,iron)
    sash.merge(b,trim)
    if(o.fireEscape)for(let j=0;j<floors;j++){
      const y=3.879+j*2.94
      const x=-slab*.27
      b.box(4.61,.093,1.12,iron,[x,y,6.63])
      b.box(4.59,.071,.071,iron,[x,y+.97,7.17])
      for(let i=-7;i<=7;i++)b.box(.051,.89,.051,iron,[x+i*.32,y+.52,7.17])
      if(j>0)for(const z of [6.43,7.001])bars(b,iron,[x-1.74,y-2.94,z],[x+1.43,y,z],.116)
    }
  },{far:346,pigment:wall,emission:lighting})
}

export function fence(w:World,pins:Pin[],paint:number,snowy=false,length=9.71){
  w.piece('Rail by the footpath',pins,b=>{
    for(const y of [.39,.839]){
      b.box(length,.113,.119,paint,[0,y,0])
      if(snowy)b.box(length,.068,.181,snow,[0,y+.081,0])
    }
    for(let i=0;i<5;i++){
      const x=length*(i/4-.5)
      b.box(.163,1.41,.169,paint,[x,.449,0])
      if(snowy)b.ball(.16,snow,[x,1.187,0],[1,.51,1],6)
      else b.cone(.146,.177,paint,[x,1.22,0],undefined,4)
    }
  },{far:121,reflect:false})
}

export function washingLine(b:Builder,a:V,c:V,num:number,tones:readonly number[]){
  wire(b,a,c,.027,0x332e33,.41,12)
  for(let j=0;j<num;j++){
    const u=(j+.67)/(num+.26)
    const x=a[0]+u*(c[0]-a[0]),y=a[1]+u*(c[1]-a[1])-1.64*u*(1-u),z=a[2]+u*(c[2]-a[2])
    b.box(.48,.634,.042,tones[j%tones.length],[x,y-.316,z],[.061,.12*Math.sin(j),.079*Math.cos(tau*u)])
    rod(b,[x-.142,y+.061,z],[x-.142,y-.067,z],.019,0xd8a16d,5)
  }
}
