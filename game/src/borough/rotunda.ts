import * as T from 'three'
import {Builder} from '../core/builder'
import {lerp,smooth} from '../core/math'
import {halls,type Entry} from './addresses'
import {PI,rod,sides,type V3} from './joinery'

const white='#f5f2e9',warm='#efe4d2',steel='#626761',paint='#d2ccbd'
const tau=2*PI
const turns=4.452,pitch=2.634,perTurn=92
const bearing=-.173
const radial=(a:number,r:number,y:number):V3=>[r*Math.sin(a),y,r*Math.cos(a)]

// Sweep the inner face, soffit and capping of the gallery up a true helix.
// Each surface has a distinct normal across the profile and a continuous
// normal along the slope. The first rise starts above visitor headroom.
function spiral(b:Builder,y:number,r:number,r1:number,h1:number,r2:number,h2:number,color:string,revolutions=turns){
  const n=Math.round(perTurn*revolutions)
  const points:number[]=[],faces:number[]=[]
  for(let i=0;i<=n;i++){
    const t=i/perTurn,a=bearing+tau*t,base=y+pitch*t
    const landing=smooth(.182,0,Math.min(i,n-i)/perTurn)
    const radius=(q:number)=>q===r?r+.056:q>r-.4?q:lerp(q+.029*t,r+.056,landing)
    points.push(...radial(a,radius(r1),base+h1),...radial(a,radius(r2),base+h2))
    if(i===n)continue
    const j=2*i
    faces.push(j,j+1,j+2,j+1,j+3,j+2)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(faces)
  b.add(geo,color)
}

function lightwell(b:Builder,g:Builder,r:number,roof:number){
  // Ribbed laylight, with a central boss and a graduated web of ordinary
  // round and rectangular sections. The luminous glass stays above the ribs.
  g.cyl(r+.064,r+.064,.046,'#e1f2ff',[0,roof,0],undefined,92,1.267)
  for(const [radius,section] of [[.291,.039],[.594,.024],[1.291,.021],[2.052,.037],[2.849,.026],[r-.036,.087]]){
    const y=roof-.117-.291*radius/r
    b.add(new T.TorusGeometry(radius,section,7,72),steel,[0,y,0],[PI*.5,0,0])
  }
  for(let j=0;j<36;j++){
    const a=j*tau/36,primary=j%3===0
    const start=primary?.285:j%2?.591:1.291
    const p=radial(a,start,roof-.117-.291*start/r)
    const q=radial(a,r,roof-.41)
    rod(b,p,q,primary?.039:.014,primary?paint:steel,true)
    if(primary){
      for(const side of sides){
        const h=radial(a+side*tau/24,1.291,roof-.233)
        rod(b,h,radial(a,2.052,roof-.304),.023,steel,true)
        rod(b,h,radial(a,.594,roof-.173),.019,steel,true)
      }
      b.cyl(.062,.053,.112,steel,radial(a,2.058,roof-.329),undefined,8)
    }
  }
  b.cyl(.117,.087,.142,steel,[0,roof-.126,0],undefined,12)
  b.cyl(.097,.117,.054,paint,[0,roof-.186,0],undefined,12)
}

function gallery(b:Builder,g:Builder,y:number,r:number,roof:number){
  b.lathe([[r+.048,roof+.011],[r+.048,y-.01]],'#8a8376',[0,0,0],undefined,96)
  const band=(a:number,h:number,c:number,k:number,color:string)=>spiral(b,y,r,a,h,c,k,color)
  band(r,.013,2.222,.013,paint)
  band(2.222,.013,2.234,.154,white)
  band(2.234,.154,2.269,.788,white)
  band(2.269,.788,2.246,.788,steel)
  band(2.246,.788,2.246,.841,warm)
  band(2.246,.841,2.39,.841,white)
  band(2.39,.841,2.39,.132,paint)
  band(2.39,.132,r,.132,paint)
  const upper=(roof-y-2.461)/pitch
  spiral(b,y,r,r-.102,1.98,r-.102,2.144,'#5d5850',upper)
  spiral(g,y,r,r-.108,2.031,r-.108,2.081,'#ffe1ad',upper)
  for(let i=0;i<turns*18;i++){
    const t=i/18,a=bearing+t*tau,h=y+pitch*t
    if(h>roof-2.681)break
    if(i%3===0){
      b.box(.104,2.536,.342,warm,radial(a,r-.092,h+1.344),[0,a,0])
    }else{
      const tint=['#c78c49','#324a50','#507675','#b65b49','#d4bf92'][i%5]
      b.box(.726,.893,.048,paint,radial(a,r-.009,h+1.196),[0,a,0])
      b.box(.594,.766,.051,tint,radial(a,r-.037,h+1.196),[0,a,0])
      b.box(.381,.431,.047,'#d7b490',radial(a,r-.062,h+1.213),[0,a,i*.87])
    }
  }
  // Tapered ribs read as one connected drum when viewed from the lobby.
  for(let j=0;j<12;j++){
    const a=j*tau/12+.179
    rod(b,radial(a,r-.08,roof-.383),radial(a,r-.114,roof-1.41),.056,white,true)
  }
}

export function rotunda(e:Entry,b:Builder,g:Builder){
  const {x,d,r,roof}=halls[e.id].well!
  const h=e.height,w=e.width*.5
  const plane=new T.Shape()
  plane.moveTo(-w,0);plane.lineTo(w,0);plane.lineTo(w,e.depth);plane.lineTo(-w,e.depth);plane.closePath()
  const hole=new T.Path()
  hole.absarc(x,d,r,0,tau,true)
  plane.holes.push(hole)
  b.extrude(plane,.078,white,[0,h,0],[-PI*.5,0,0],0,48)
  const stone=new Builder('indexed')
  const lamps=new Builder('indexed')
  const base=h+.076
  gallery(stone,lamps,base,r,roof)
  lightwell(stone,lamps,r,roof)
  stone.add(new T.TorusGeometry(r,.069,8,96),warm,[0,h-.008,0],[PI*.5,0,0])
  b.merge(stone,[x,0,-d])
  g.merge(lamps,[x,0,-d])
}
