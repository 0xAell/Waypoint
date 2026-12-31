import * as T from 'three'
import type {Builder} from '../../core/builder'
import {clamp01,Rng,smooth} from '../../core/math'
import {stem} from './forms'
import {pigment} from './pigment'
import {tau,type Paint,type Pin,type V,type World} from './world'

type Stand='Fir line'|'Orchard'|'Reed islands'|'Weeping boughs'

export function woodland(w:World){
  const horizon=w.setting.horizon[0]
  return horizon!=='city'&&horizon!=='works'
}

/** Share the vertices on one side of a bough. Keep a crease down
 * the middle and break again where snow gives way to needles. */
class Sprays {
  private positions:number[]=[]
  private indices:number[]=[]
  fan(centre:V,...edge:V[]){
    const base=this.positions.length/3
    this.positions.push(...centre)
    for(let i=0;i<edge.length;i++){
      this.positions.push(...edge[i])
      if(i)this.indices.push(base,base+i,base+i+1)
    }
  }
  merge(b:Builder,tone:number){
    if(!this.indices.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setIndex(this.indices)
    b.add(g,tone)
  }
}

/** A distant spruce needs a broken silhouette even on a phone. Each
 * bough meets its cap on the same edge. The dark fringe underneath is
 * longer than the cap and the gaps turn with every tier of branches. */
export function spruce(b:Builder,n:number,h:number,tones:readonly number[],frost?:number){
  const rng=new Rng(58319+n*311)
  const fans=tones.map(()=>new Sprays()),drift=new Sprays()
  b.cyl(.083,.31,h*.859,0x513c32,[0,h*.389,0],undefined,5)
  for(let i=0;i<8;i++){
    const u=i/7
    const jMax=i<4?7:5
    const bend=.1+.062*(1-u)
    const span=(.21*(1-u)+.041)*h
    const y=(.271+.613*u)*h
    for(let j=0;j<jMax;j++){
      const d=2.39996*i+tau*(j+rng.range(-.13,.13))/jMax
      const x=Math.cos(d),z=Math.sin(d),r=span*rng.range(.793,1.119)
      const base=y+h*rng.range(-.027,.027)
      const limb=(reach:number,side:number,fall:number):V=>[
        r*(x*reach-z*side),base-bend*h*fall,r*(z*reach+x*side),
      ]
      const crown:V=[0,i===7?h:base+h*(.209-.073*u),0]
      const leaf=fans[rng.int(0,fans.length-1)]
      const wet=frost&&rng.chance(.81)?drift:leaf
      const l=limb(.59,-.447,.21),r1=limb(.82,.127,rng.range(.23,.53))
      const p=limb(.57,.439,.137)
      wet.fan(crown,l,r1,p)
      leaf.fan(r1,l,limb(.887,-.36,1.0),limb(1,0,.67),limb(.912,.337,.938),p)
    }
  }
  fans.forEach((group,i)=>group.merge(b,tones[i]))
  if(frost)drift.merge(b,frost)
}

/** An exposed pass grows a crooked windward shoulder. In a sheltered
 * hollow the limbs spread out in tiers. High, narrow trees keep their
 * hanging sprays much closer to the trunk. Use a separate seed so the
 * next clearing and everything in it retain their surveyed positions. */
export function evergreen(w:World,b:Builder,h:number,width:number,tones:readonly number[],frost?:number){
  const n=w.place.number
  const wind=[41,44,75,102,108].includes(n)
  const broad=[5,38,62,104,112,113].includes(n)
  const spire=[48,76,78,81,93].includes(n)
  const rng=new Rng(31981+953*n+Math.floor(h*31))
  const lean=wind?.37:spire?.053:.113
  const core=(t:number):V=>[width*(lean*t*t+.027*Math.sin(t*6.1)),h*t,width*.031*Math.sin(t*5.37)]
  const bark=Math.min(.036*h,.163*width)
  stem(b,0x533d35,t=>core(t-(1-t)*1.16/h),t=>bark*(1-.95*t),7,5)

  const fans=tones.map(()=>new Sprays()),caps=new Sprays()
  const levels=spire?9:broad?7:8
  const skirt=wind?.336:spire?.309:broad?.278:.26
  for(let j=0;j<levels;j++){
    const u=j/(levels-1),count=(broad?6:5)-(u>.71?1:0)
    const reach=width*(wind?1-.651*u**1.32:1-.783*(broad?u*u:u))
    for(let i=0;i<count;i++){
      const a=tau*(i+rng.range(-.22,.22))/count+2.39996*j
      const x=Math.cos(a),z=Math.sin(a)
      const t=skirt+(.949-skirt)*u+rng.range(-.031,.031)
      const root=core(t)
      const shoot=core(Math.min(1,t+.068+.043*(1-u)))
      const r=reach*rng.range(.81,1.11)*(wind?.823+.279*x:1)
      const sag=(spire?.171:broad?.126:.147)*h*(1-.53*u)*rng.range(.83,1.089)
      const span=r*(spire?.412:wind?.509:.447)
      const tip=(d:number,side:number,drop:number):V=>[
        root[0]+x*r*d-z*side,root[1]-sag*drop,root[2]+z*r*d+x*side]
      const ridge=tip(.461,0,-.039)
      const end=tip(1,rng.range(-.191,.191)*span,rng.range(.56,.91)-u*.27)
      const colour=fans[rng.int(0,fans.length-1)]
      const snow=frost&&rng.chance(wind?.47:.73)
      if(u<.78)colour.fan(root,shoot,ridge)
      for(const sign of [-1,1]){
        const shoulder=tip(.536,span*sign,.718)
        const fringe=tip(rng.range(.764,.932),span*sign*1.061,rng.range(1.01,1.219))
        const split=tip(.681,span*sign*.419,.847)
        // The cap and the needled fringe share edges. A snow lip
        // follows the bent branch without a floating second surface.
        if(snow&&(sign>0||rng.chance(.714))){
          caps.fan(ridge,shoot,shoulder,fringe)
          colour.fan(ridge,fringe,split,end)
        }else colour.fan(ridge,shoot,shoulder,fringe,split,end)
      }
    }
  }

  // Smaller trees and low brush break up the clear strip underneath
  // the first branches. Nothing grows beyond the parent's footprint.
  const young=n===75?0:broad||spire?2:1
  for(let i=0;i<young;i++){
    const a=2.71*i+1.19*n
    const x=.661*width*Math.cos(a),z=.661*width*Math.sin(a)
    const tall=Math.min(.259*h,width*rng.range(1.23,1.63))*(i?.681:1)
    let fork:V=[x,-.61,z]
    for(let j=0;j<3;j++){
      const tip:V=[x+.026*tall*j,tall*(.5+.25*j),z-.017*tall*j]
      for(let k=0;k<3;k++){
        const d=k*tau/3+j*2.38
        const r=width*rng.range(.269,.371)*(1-.29*j)
        const dx=r*Math.cos(d),dz=r*Math.sin(d)
        const y=tall*(.107+.241*j+rng.range(-.063,.063))
        const end:V=[x+dx,y,z+dz]
        const branch=fans[k%fans.length]
        branch.fan(fork,tip,end)
        branch.fan(tip,end,[x+.6*dx+.65*dz,y-.06*tall,z+.6*dz-.65*dx])
        const lit=frost&&k%2?caps:branch
        lit.fan(end,tip,[x+.68*dx-.69*dz,y+.03*tall,z+.68*dz+.69*dx])
      }
      fork=tip
    }
  }
  fans.forEach((fan,i)=>fan.merge(b,tones[i]))
  if(frost)caps.merge(b,frost)
}

/** Metres of travel and a delay along each spray. Bake the same bend
 * into the bark, fruit and hanging lamps even across separate batches. */
function flexibility(g:T.BufferGeometry,kind:Stand,h:number){
  const p=g.getAttribute('position')
  const flex=new Float32Array(2*p.count)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const r=Math.sqrt(x*x+z*z)
    let travel,delay
    switch(kind){
      case 'Fir line':{
        const t=clamp01((y-.49)/(h-.49))
        travel=.021*h*t*t+.042*Math.min(3.4,r)*smooth(.49,.19*h,y)
        delay=.79*t+.13*r+.071*x
        break
      }
      case 'Orchard':{
        const t=smooth(.53,6.18,y)
        travel=(.116+.09*smooth(.63,3.11,r))*t
        delay=.93*t+.23*x+.12*z
        break
      }
      case 'Reed islands':{
        const t=clamp01((y-.21)/1.81)
        travel=.277*t*t
        delay=.78*t+.381*x+.23*z
        break
      }
      case 'Weeping boughs':{
        // A hanging spray swings farther at its lower end. Keep the
        // roots and stones underneath the canopy still.
        const crown=smooth(1.08,8.24,y)
        const fringe=smooth(1.21,3.81,r)*smooth(6.71,2.47,y)*smooth(1.08,1.51,y)
        travel=.163*crown+.328*fringe
        delay=.59*crown+.931*fringe+.19*x+.11*z
        break
      }
    }
    flex[i*2]=travel
    flex[i*2+1]=delay
  }
  g.setAttribute('flex',new T.BufferAttribute(flex,2))
}

// The air crosses the avenue in world space. Transform the same gust
// back along each tree's axes, including its reflection and sun shadow.
function breeze<M extends T.Material>(w:World,m:M){
  const prepare=m.onBeforeCompile
  m.customProgramCacheKey=()=>'night-album-grove-1'
  m.onBeforeCompile=(s,r)=>{
    prepare.call(m,s,r)
    s.uniforms.seconds=w.site.u.seconds
    s.uniforms.breeze=w.brush.breeze
    s.vertexShader=/*glsl*/`
      attribute vec2 flex;
      uniform float seconds,breeze;
    `+s.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      #ifdef USE_INSTANCING
        float crossing=dot(instanceMatrix[3].xz,vec2(.126,.051));
        float gust=.28+.53*sin(seconds*1.09-crossing-flex.y)
                       +.19*sin(2.17*seconds-.79*crossing-2.31*flex.y);
        // Site holds seconds at zero during reduced motion, even if a
        // change in the weather is part of the scene's lighting cues.
        float push=flex.x*gust*smoothstep(0.,.89,seconds)*clamp(.55+.45*breeze,.36,1.29);
        vec2 air=vec2(.927,.375)*push;
        transformed.xz+=vec2(dot(normalize(instanceMatrix[0].xz),air),
                             dot(normalize(instanceMatrix[2].xz),air));
        transformed.y-=.091*push*push;
      #endif
      #include <project_vertex>
    `)
  }
  return m
}

export function plant(w:World,kind:Stand,pins:Pin[],draw:Paint,far:number,height=0){
  const {site}=w
  const start=site.root.children.length
  w.piece(kind,pins,draw,{far,cast:kind==='Orchard'})
  if(!woodland(w))return
  // Keep the existing instance bank, its frustum culling and the shadow
  // budget. The shared paint elsewhere in this world must stay rigid.
  for(let i=start;i<site.root.children.length;i++){
    const part=site.root.children[i]
    if(!(part instanceof T.InstancedMesh))continue
    flexibility(part.geometry,kind,height)
    const coat=part.material===w.body?pigment(w):
      site.material(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
    part.material=breeze(w,coat)
    if(part.castShadow)part.customDepthMaterial=breeze(w,site.material(
      new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})))
  }
}
