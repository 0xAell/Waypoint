import * as T from 'three'
import {Rng} from '../../core/math'
import {Builder} from '../../core/builder'
import {pin,type Pin,type World,type V,tau} from './world'
import {Strokes,twig,boulder,stem,type Color} from './forms'
import {pigment} from './pigment'
import {evergreen,plant,woodland} from './grove'
import {drop} from './ground'
import {elevation} from '../../manhattan/line'

/** Cluster shape is separate from placement. The same plants can follow
 * a surveyed shoulder, line a wall, or emerge from a particular inlet. */
export function grass(b:Builder,seed:number,at:V,size:V,tones:readonly Color[],count=180,bend=.19){
  const rng=new Rng(seed)
  for(const col of tones){
    const blades=new Strokes()
    for(let j=0;j<count/tones.length;j++){
      const a=rng.next()*tau,r=Math.sqrt(rng.next())
      const x=at[0]+Math.sin(a)*r*size[0],z=at[2]+Math.cos(a)*r*size[2]
      const y=at[1]
      const tall=size[1]*(1-r*.49)*rng.range(.53,1.43)
      const wide=tall*rng.range(.026,.086)
      const reach=rng.range(.04,.59)*tall
      const ux=reach*Math.sin(a)+bend*tall,uz=reach*Math.cos(a)
      const base:V=[x,y,z],corner:V=[x+.29*ux,y+.61*tall,z+.38*uz],tip:V=[x+ux,y+tall,z+uz]
      const side:V=[wide*Math.cos(a),0,wide*Math.sin(a)]
      blades.band(base,corner,side,.71)
      blades.band(corner,tip,[side[0]*.71,0,side[2]*.71],0)
    }
    blades.merge(b,col)
  }
}

export function reeds(w:World,pins:Pin[],tones:readonly [number,number,number],tips:number,bright=false){
  const rng=new Rng(182911)
  plant(w,'Reed islands',pins,(b,l)=>{
    boulder(b,tones[0],[0,-.24,0],[3.07,.43,1.68],302,11)
    grass(b,6671,[0,-.17,0],[3.23,1.37,1.92],tones,131,.14)
    for(let i=0;i<11;i++){
      const x=rng.range(-2.4,2.4),z=rng.range(-1.16,1.16),h=rng.range(.74,1.86)
      const head:V=[x+.18,h,z+.092]
      twig(b,tones[1],[x,-.11,z],head,.024,.017,4)
      twig(bright?l:b,tips,head,[x+.203,h+.278,z+.107],.051,.041,5,bright?1.9:1)
    }
  },137)
}

export function banks(w:World,density=3,jitter=1.17,push=0){
  const gap=drop(w.setting.ground[0])
  return w.row((p,r)=>Array.from({length:density},(_,j)=>{
    const f=(j+.5)/density-.5
    const d=9.43+push+r.range(-.96,.72)*jitter
    return p.at(d,p.span*.78*f+r.range(-1.58,1.58),r.range(.73,1.27),-gap,r.range(-.58,.58))
  }))
}

/** Foliage sketched in layers around broad, bent forks. The older
 * central limbs are exposed and a hanging twig can reach the water. */
export function willow(w:World,pins:Pin[],bark:number,greens:readonly [number,number,number],shimmer?:number){
  const rng=new Rng(95462)
  plant(w,'Weeping boughs',pins,(b,l)=>{
    const fronds=greens.map(()=>new Strokes())
    const pearls=new Strokes()
    boulder(b,greens[0],[0,-.31,0],[4.13,1.21,3.74],362,11)
    boulder(b,greens[0],[1.87,-.19,1.32],[3.79,.89,2.4],932,10)
    boulder(b,bark,[-2.54,-.25,-1.18],[3.49,.92,2.17],1343,9)
    grass(b,3451,[0,.27,0],[4.17,.83,3.61],greens,98)
    stem(b,bark,t=>[.361*Math.sin(t*4.6),4.83*t,.421*Math.sin(t*5.23)],t=>.79-.41*t,8)
    for(let i=0;i<9;i++){
      const a=i*2.399967
      const r=rng.range(2.21,4.37),y=rng.range(5,7.81)
      const source=1.6+.251*i
      const top:V=[r*Math.cos(a),y,r*Math.sin(a)]
      stem(b,bark,t=>[.11+t*top[0],source+(y-source)*(1-(1-t)**1.74),t*top[2]],t=>.371-.303*t,5,5)
      const root:V=[.251*Math.cos(a),rng.range(.42,1.91),.31*Math.sin(a)]
      twig(b,bark,root,[1.91*Math.cos(a),-.17,1.71*Math.sin(a)],.284,.075,5)
      boulder(b,greens[i%3],[top[0],y+.22,top[2]],[1.74,1.39,1.81],4582+i,8)
      boulder(b,greens[(i+1)%3],[top[0]-.54,y+.34,top[2]+.653],[1.47,1.09,1.63],9931+i,7)
      for(let j=0;j<14;j++){
        const c=rng.range(0,tau)
        const wide=rng.range(.69,2.13),reach=rng.range(1.31,Math.min(y,5.34))
        const x=top[0]+Math.cos(c)*wide,z=top[2]+Math.sin(c)*wide
        const h=y+.81-.42*wide+.35*Math.sin(j)
        const col=rng.int(0,2)
        const bent:V=[x,h,z]
        const cascade=fronds[col]
        const aw=.04+rng.next()*.039
        cascade.band(top,bent,[0,aw*2,.11],1.21)
        let tip=bent
        for(let k=1;k<=7;k++){
          const f=k/7,side=k%2?1:-1
          const flare=Math.sin(f*Math.PI*.7)*.736
          const xn=x+flare*Math.cos(c)+.176*f+.116*Math.sin(f*5+c)
          const zn=z+flare*Math.sin(c)+.187*Math.sin(f*3+c)
          const yn=h-reach*Math.pow(f,1.31)
          const next:V=[xn,yn,zn]
          const r=aw*(1-.72*f)
          cascade.band(tip,next,[r*Math.sin(c),0,r*Math.cos(c)],.86)
          const half=.206*(1.33-f*.74)
          fronds[(col+k)%3].band(next,[xn+side*half*Math.sin(c),yn-half*2.43,zn+half*Math.cos(c)],
            [half*.56*Math.cos(c),.021,half*.56*Math.sin(c)],0)
          tip=next
        }
        if(shimmer&&j%4===0)pearls.band(tip,[tip[0]+.077,tip[1]-.116,tip[2]],[.059,0,.049],.28)
      }
    }
    for(const [i,col] of greens.entries())fronds[i].merge(b,col)
    if(shimmer)pearls.merge(l,shimmer,1.47)
  },189)
}

export function fir(b:Builder,seed:number,h:number,wide:number,bark:Color,tones:readonly Color[],frost?:Color){
  const rng=new Rng(seed)
  twig(b,bark,[0,-1.16,0],[0,h,0],h*.038,h*.002,7)
  const shoots=tones.map(()=>new Strokes())
  const snow=new Strokes()
  for(let level=0;level<9;level++){
    const f=level/9
    const split=h*(.164+f*.831)
    const step=wide*(.98-.78*f)
    const count=Math.round(12-4*f)
    for(let i=0;i<count;i++){
      const a=(i+.35*level)*tau/count
      const r=step*rng.range(.72,1.19)
      const y=split+rng.range(-.071,.07)*h
      const x=r*Math.cos(a),z=r*Math.sin(a)
      const tip:V=[x,y+.059*r,z]
      const n=Math.min(h-y,h*.21)
      const root:V=[0,y+n,0]
      const l:V=[-.38*z+x*.63,y-.193*r,z*.63+.38*x]
      const q:V=[.38*z+x*.63,y-.193*r,z*.63-.38*x]
      const branch=shoots[rng.int(0,tones.length-1)]
      branch.face(root,l,tip)
      branch.face(root,tip,q)
      branch.face(l,q,tip)
      if(frost&&rng.chance(.69))snow.face([l[0],l[1]+.061,l[2]],tip,[x*.26,y+n*.87+.06,z*.26])
    }
  }
  shoots.forEach((branch,i)=>branch.merge(b,tones[i]))
  if(frost)snow.merge(b,frost)
  b.cone(wide*.197,h*.231,tones[0],[0,h*.909,0],undefined,8)
}

export function conifers(w:World,pins:Pin[],tones:readonly number[],frost?:number,h=12,width=2.48,far=271){
  plant(w,'Fir line',pins,b=>{
    if(woodland(w))evergreen(w,b,h,width,tones,frost)
    else fir(b,91491,h,width,0x533d35,tones,frost)
  },far,h)
}

export function orchard(w:World,pins:Pin[],trunk:number,leaves:readonly number[],fruit?:number,bare=false){
  const rng=new Rng(38620)
  const wild=woodland(w)
  plant(w,'Orchard',pins,(b,l)=>{
    const core=(t:number):V=>[-.21*t+.13*Math.sin(t*6),t*3.84-.51,.16*t]
    stem(b,trunk,core,t=>.32-.18*t,5,7)
    const tips=new Strokes()
    const spray=wild&&!bare?leaves.map(()=>new Strokes()):[]
    for(let i=0;i<10;i++){
      const a=2.39963*i
      const r=1.81+.763*Math.sin(a*3.07),y=2.97+i*.217
      const x=r*Math.cos(a),z=r*Math.sin(a)
      const mid:V=[x*.61,y-.96,z*.61],fork:V=[x,y,z]
      const at=1.19+.171*i
      twig(b,trunk,wild?core((at+.51)/3.84):[0,at,0],mid,.136,.071,5)
      twig(b,trunk,mid,fork,.081,.043,5)
      for(let j=0;j<6;j++){
        const d=rng.range(0,tau)
        const tip:V=[x+.92*Math.cos(d),y+rng.range(.47,1.35),z+.92*Math.sin(d)]
        tips.line(fork,tip,.031,.07)
        if(bare)tips.line(tip,[tip[0]+.341,tip[1]+.539,tip[2]-.29],.021,.05)
      }
      if(!bare){
        boulder(b,leaves[i%leaves.length],[x,y+.36,z],[1.31,1.28,1.39],i*193+61,7)
        boulder(b,leaves[(i+1)%leaves.length],[x-.71,y+.095,z-.48],[1.13,.73,1.11],i*81+11,6)
        // A few hanging shoots carry the colour past the crown's edge.
        if(wild)for(let j=-1;j<=1;j++){
          const d=a+j*1.71+.31*Math.sin(i+w.place.number)
          const dx=Math.cos(d),dz=Math.sin(d)
          const shoulder:V=[x+1.13*dx,y+.17,z+1.13*dz]
          tips.line(fork,shoulder,.043,.41)
          const tuft=spray[(i+j+1)%spray.length]
          for(const s of [-1,1]){
            const end:V=[x+1.47*dx+s*.21*dz,y-.47-.23*Math.sin(d+s),z+1.47*dz-s*.21*dx]
            tuft.band(shoulder,end,[.239*dz,.083,-.239*dx],.12)
          }
        }
      }
      if(fruit)for(let j=0;j<4;j++){
        const u=j*tau/4+a
        const at:V=[x+Math.sin(u),y-.41,z+Math.cos(u)]
        if(wild){
          const spur:V=[at[0],y+.16+.09*Math.sin(a+j),at[2]]
          tips.line(fork,spur,.046,.53)
          tips.line(spur,[at[0],at[1]+.073,at[2]],.023,.63)
        }
        l.ball(.117,fruit,at,[.87,1.16,.87],6,1.24)
      }
    }
    tips.merge(b,trunk)
    spray.forEach((brush,i)=>brush.merge(b,leaves[i],1.25))
  },174)
}

/** Broken shelves at the foot of cliffs. */
export function scree(w:World,pins:Pin[],colours:readonly number[],frost=false){
  w.piece('Broken rock',pins,b=>{
    const rng=new Rng(77854)
    for(let i=0;i<9;i++){
      const x=rng.range(-2.31,2.31),z=rng.range(-1.27,1.27)
      boulder(b,colours[i%colours.length],[x,-.19,z],[rng.range(.41,1.17),rng.range(.54,1.81),rng.range(.67,1.43)],79*i+21,7)
    }
  },{far:157,cast:false,pigment:pigment(w,frost?'snow':'stone')})
}

export function belt(w:World,count:number,distance:number,jitter:number,low=.71,high=1.33){
  const y=-drop(w.setting.ground[0])
  return w.row((p,r)=>Array.from({length:count},(_,j)=>{
    const scale=r.range(low,high)
    const d=distance+r.range(-jitter,jitter)
    const along=p.span*.768*((j+.5)/count-.5)+r.range(-2.16,2.16)
    return p.at(d,along,[scale,scale*r.range(.78,1.26),scale],y,r.next()*tau)
  }))
}

/** A closed background belt continues past the termini. */
export function forestEdge(w:World,tones:readonly number[],h=17,frost?:number){
  const lots:Pin[]=[]
  const r=w.rng
  for(const east of [-1,1])for(let i=0;i<364;i++){
    const x=east<0?-r.range(67,171):r.range(269,398)
    const z=-3360+i*10.21+r.range(-4.8,4.8)
    const y=elevation(z)-.23
    const scale=r.range(.74,1.39)
    lots.push(pin(x,y,z,r.next()*tau,[scale,scale*r.range(.74,1.39),scale]))
  }
  for(const z of [-3160,238])for(let i=0;i<56;i++)
    lots.push(pin(-132+i*8.7,elevation(z)-.23,z+r.range(-29,29),r.next()*tau,r.range(.75,1.51)))
  w.piece('Far needles',lots,b=>{
    b.cyl(.183,.39,h*.51,0x513c32,[0,h*.21,0],undefined,5)
    for(let i=0;i<4;i++){
      const wide=(.28-.041*i)*h
      b.cone(wide,h*.41,tones[i%tones.length],[0,h*(.31+i*.169),0],undefined,6)
      if(frost)b.cone(wide*.74,h*.32,frost,[0,h*(.399+i*.169),0],undefined,6)
    }
  },{far:447,cast:false,receive:false})
}

export function leaves(w:World,pins:Pin[],tones:readonly number[]){
  const rng=new Rng(21747)
  w.piece('Fallen leaves',pins,b=>{
    for(let i=0;i<63;i++){
      const at:V=[rng.range(-2.13,2.13),.039+rng.next()*.03,rng.range(-.49,.49)]
      b.box(rng.range(.081,.231),.023,rng.range(.06,.154),tones[i%tones.length],at,
        [.11*rng.next(),rng.next()*tau,.16*rng.next()])
    }
  },{far:74,cast:false,reflect:false})
}

/** Thin seasonal tints for the green at the side of the lane. */
export function mix(a:number,b:number,t:number){
  return new T.Color(a).lerp(new T.Color(b),t)
}
