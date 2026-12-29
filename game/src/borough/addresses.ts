import {nameLots} from './names'
import {blocks,streets} from '../manhattan/survey.json'
import {FIFTH,MADISON,elevation} from '../manhattan/line'

export interface Point { x:number; z:number }
export type Kind='books'|'tailor'|'cafe'|'florist'|'music'|'market'|'bakery'|'workshop'|'apartment'|'hotel'|'gallery'|'post'
export interface Entry extends Point {
  id:number; edge:number; nx:number; nz:number; yaw:number; y:number
  width:number; depth:number; height:number
  name:string; kind:Kind; sign:number; street:number; landmark:boolean
}
export interface Lot extends Point {
  id:number; roof:number; year:number; outline:Point[]; entry:Entry
}

// A doorway is an orthonormal frame. +u goes right looking into the shop,
// +d goes inside. Use it for the survey cut, glass, walk and property damage.
export function at(e:Entry,u:number,d:number){
  return {x:e.x+u*e.nz-d*e.nx,z:e.z-u*e.nx-d*e.nz}
}
export function local(e:Entry,p:Point){
  const x=p.x-e.x,z=p.z-e.z
  return {u:x*e.nz-z*e.nx,d:-x*e.nx-z*e.nz}
}
export function crossStreet(z:number){
  let k=0
  while(k<streets.length-1&&z<(streets[k][0]+streets[k+1][0])*.5)k++
  return k+57
}

export const trades:Kind[]=['books','tailor','cafe','florist','books','tailor','bakery','florist',
 'books','tailor','cafe','florist','books','tailor','cafe','florist',
 'music','market','workshop','post','music','market','workshop','bakery',
 'hotel','apartment','gallery','apartment','hotel','apartment','gallery','apartment']
export const names=[
 'Hollis Books','Ravel Tailors','East Side Coffee','Bloom & Briar',
 'Ink House','Hughes & Ward','Hart Bakery','Stem Studio',
 'Out of Print','Palmer Sons','Elm Diner','The Orchid Room',
 'North Editions','Nine Madison','Afternoon Tea','Parlour Floral',
 'Encore Records','Cedar Grocery','Alba Cycles','Parcel & Print',
 'Side B','Green Basket','The Menders','Golden Hour',
 'Hotel Emerson','The Beaumont','Studio Annex','East Court',
 'Pine Hotel','The Linden','Frame Room','Alder House',
]

// Entrances to the eight independently modelled buildings. Coordinates
// refer to the built facade including setback, walkways and stairs.
export interface Hall {
  name:string; kind:Kind; x:number; z:number; east:boolean
  front:number; offset:number; lift:number; width:number; depth:number; height:number
  north:number; south:number; back:number
  well?:{x:number;d:number;r:number;roof:number}
}
export const halls:Record<number,Hall>={
 165:{name:'Jewish Museum',kind:'gallery',x:15.4,z:-2699.7,east:true,
   front:.48,offset:7.96,lift:.42,width:3.4,depth:10,height:3.45,north:14.7,south:14.7,back:31},
 248:{name:'Cooper Hewitt',kind:'gallery',x:30.4,z:-2553.4,east:true,
   front:.25,offset:0,lift:.46,width:8,depth:12,height:5.2,north:19,south:19,back:49},
 283:{name:'Guggenheim',kind:'gallery',x:15.85,z:-2396.9,east:true,
   front:-2.86,offset:6.9,lift:.4,width:7.6,depth:17,height:3.12,north:28.5,south:28.5,back:21,
   well:{x:.32,d:12.23,r:3.24,roof:16.138}},
 421:{name:'The Met',kind:'gallery',x:-32,z:-1863.9,east:false,
   front:.56,offset:0,lift:4.08,width:9.52,depth:16,height:9,north:151,south:151,back:167},
 660:{name:'The Carlyle',kind:'hotel',x:168,z:-1392.2,east:true,
   front:.18,offset:2,lift:.42,width:6.7,depth:11,height:2.67,north:15.45,south:15.45,back:55.6},
 728:{name:'Breuer Building',kind:'gallery',x:169.1,z:-1261.1,east:true,
   front:-10.01,offset:-3,lift:.67,width:4.4,depth:12,height:4.1,north:14.6,south:14.6,back:36},
 879:{name:'Frick Collection',kind:'gallery',x:29.6,z:-913.9,east:true,
   front:.25,offset:0,lift:.46,width:8,depth:12,height:5.2,north:26.5,south:26.5,back:49},
 1308:{name:'Plaza Hotel',kind:'hotel',x:-78,z:41,east:false,
   front:.17,offset:0,lift:.31,width:4.7,depth:13,height:5.6,north:28.4,south:28.4,back:74.1}
}

type Raw=[number,number,number,number,number[]]
function outline(id:number,x:number,z:number,v:number[]){
  const m=halls[id]
  if(m){
    const w=m.east?m.x-m.front:m.x-m.back,e=m.east?m.x+m.back:m.x+m.front
    const n=m.z-m.north,s=m.z+m.south
    if(id===421){
      const rim=[[w,-151],[-45,-151],[-45,-148.5],[-38,-148.5],[-38,-50],[-26.56,-50],
        [-26.56,-32.5],[e,-32.5],[e,32.5],[-26.56,32.5],[-26.56,50],[-38,50],
        [-38,148.5],[-45,148.5],[-45,151],[w,151]]
      return rim.map(([x,d])=>({x,z:m.z+d}))
    }
    if(id===283)return [[w,n],[e,n],[e+17,n+6],[e+17,m.z+7.5],[e,m.z+7.5],[e,s],[w,s]]
      .map(([x,z])=>({x,z}))
    return [{x:w,z:n},{x:e,z:n},{x:e,z:s},{x:w,z:s}]
  }
  const ring:Point[]=[]
  for(let i=0;i<v.length;i+=2)ring.push({x:x+v[i]*.1,z:z+v[i+1]*.1})
  // Two simplified survey rings lost corners and no longer enclose their
  // building centres. Reconnect them at the adjoining party walls.
  if(id===813)ring.push({x:223.8,z:-1114.6},{x:229.9,z:-1114.6})
  if(id===724){
    ring.splice(3,0,{x:83.9,z:-1247.2})
    ring.push({x:90,z:-1277.6})
  }
  return ring
}

interface Wall { a:Point; b:Point; length:number; nx:number; nz:number }
function sides(p:Point[]):Wall[]{
  return p.map((a,i)=>{
    const b=p[(i+1)%p.length],length=Math.hypot(a.x-b.x,a.z-b.z)
    return {a,b,length,nx:(b.z-a.z)/length,nz:(a.x-b.x)/length}
  })
}

// Clip each other edge to a proposed room's width. Its first intersection
// limits how far back a rectangular ground-floor room can extend.
function reach(walls:Wall[],front:Wall,x:number,z:number,r:number,setback=1.3){
  const {nx,nz}=front
  let end=10.2
  for(const w of walls){
    if(w===front)continue
    let a=(w.a.x-x)*nz-(w.a.z-z)*nx,b=(w.b.x-x)*nz-(w.b.z-z)*nx
    if((a<-r&&b<-r)||(a>r&&b>r))continue
    let d=(x-w.a.x)*nx+(z-w.a.z)*nz,t=(x-w.b.x)*nx+(z-w.b.z)*nz
    if(a>b){const q=a;a=b;b=q;const h=d;d=t;t=h}
    const slope=b>a?(t-d)/(b-a):0
    if(a<-r)d+=(-r-a)*slope
    if(b>r)t-=(b-r)*slope
    if(Math.max(d,t)>-setback)end=Math.min(end,Math.min(d,t)-.13)
    if(end<2.7)return 0
  }
  return end
}

// Prefer the shop side of Madison, then a cross street. On an inset lot
// reserve clearance outside the door even if it means taking a smaller room.
// The east edge faces the service lane beyond the surveyed rows.
function fit(id:number,walls:Wall[],near:Wall[]){
  const hall=halls[id]
  if(hall){
    const nx=hall.east?-1:1
    const x=hall.x+nx*hall.front,z=hall.z-nx*hall.offset
    const edge=walls.findIndex(w=>w.a.x===x&&w.b.x===x&&(w.a.z-z)*(w.b.z-z)<0)
    if(edge<0)throw new Error('Check landmark threshold '+hall.name)
    return {x,z,nx,nz:0,edge,width:hall.width,depth:hall.depth}
  }
  let best:ReturnType<typeof candidate>|undefined
  function candidate(w:Wall,edge:number,offset:number){
    const {nx,nz}=w
    const x=.5*(w.a.x+w.b.x)+offset*nz,z=.5*(w.a.z+w.b.z)-offset*nx
    const r=Math.min(5.4,w.length*.5-Math.abs(offset)-.137)
    const street=crossStreet(z)
    const av=(x<76?FIFTH:x>283?302:MADISON)-x,cross=streets[street-57][0]-z
    const main=Math.max(0,av*nx>0?Math.abs(nx)*81-Math.abs(av)*1.34:0)
    const side=Math.max(0,cross*nz>0?Math.abs(nz)*63-Math.abs(cross)*1.32:0)
    let merit=-Infinity,width=0,depth=0
    if(reach(near,w,x,z,.78)<2.7)return {x,z,nx,nz,edge,width,depth,merit}
    const location=Math.max(main,side)-Math.abs(offset)*.39-(reach(near,w,x,z,.94,4.2)<2.7?98:0)
    for(let half=r;half>=1.051;half-=.30){
      const d=reach(walls,w,x,z,half)
      if(d<2.7)continue
      const score=location+half*1.9+d*1.32
      if(score>merit){merit=score;width=2*half;depth=d}
      if(d>=10.2)break
    }
    return {x,z,nx,nz,edge,width,depth,merit}
  }
  for(let i=0;i<walls.length;i++){
    const w=walls[i]
    if(w.length<2.45)continue
    const mid=candidate(w,i,0)
    if(!best||mid.merit>best.merit)best=mid
    if(mid.depth>7.8&&mid.width>4)continue
    for(let delta=1;delta<w.length*.5-1.15;delta+=1.25){
      for(const sign of [-1,1]){
        const q=candidate(w,i,sign*delta)
        if(q.merit>best.merit)best=q
      }
    }
  }
  if(!best||!best.depth)throw new Error('No clear entrance to survey lot '+id)
  return best
}

function build(){
  const nameFor=nameLots()
  const plans=(blocks as Raw[]).map(([x,z,roof,year,v],id)=>{
    const points=outline(id,x,z,v),xs=points.map(p=>p.x),zs=points.map(p=>p.z)
    return {x,z,roof,year,id,points,walls:sides(points),
      w:Math.min(...xs),e:Math.max(...xs),n:Math.min(...zs),s:Math.max(...zs)}
  })
  const byNorth=plans.slice().sort((a,b)=>a.n-b.n)
  return plans.map((a):Lot=>{
    const {x,z,roof,year,id,points:shape}=a
    const near:Wall[]=[]
    for(const b of byNorth){
      if(b.n>a.s+5)break
      if(a!==b&&b.n<a.s+5&&b.w<a.e+5&&b.e>a.w-5&&b.s>a.n-5)near.push(...b.walls)
    }
    const chosen=fit(id,a.walls,near),hall=halls[id]
    const {x:px,z:pz,nx,nz,width,depth}=chosen
    const street=crossStreet(pz)
    const hash=Math.abs(Math.imul(78193+id,2654435761))
    const shopping=Math.abs(px-MADISON)<19&&Math.abs(nx)>.78
    const address=hash>>>7
    const sign=shopping||address%11<3?hash%24:
      address%13===0?24+hash%4*2:25+hash%4*2
    const kind=hall?.kind??trades[sign],name=hall?.name??nameFor(id,kind,names[sign])
    const span=Math.abs(nx)*width*.5
    const y=hall?elevation(hall.z)+hall.lift:
      Math.max(elevation(pz-span),elevation(pz+span),elevation(pz-nz*depth-span),elevation(pz-nz*depth+span))+.214
    const height=hall?.height??Math.min(3.28,elevation(z)+roof-y-.11)
    const entry:Entry={x:px,y,z:pz,nx,nz,width,depth,height,id,edge:chosen.edge,sign,kind,name,
      yaw:Math.atan2(nx,nz),street,landmark:!!hall}
    return {id,x,z,roof,year,outline:shape,entry}
  })
}
export const lots=build()
