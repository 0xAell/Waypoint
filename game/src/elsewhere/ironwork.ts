import * as T from 'three'
import {Builder,canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import {frontAt,podium,rise} from './masonry'
import {pin,rod,scatter,type Pin,type V} from './props'
import {vapour} from './air'
import {standard} from './posters'
import {blocks} from './surface'
import type {Plot} from './boulevard'
import type {Site} from './site'

const iron=0x22312d,copper=0x7b5031,bronze=0xbc9968,wood=0x8b6647,
  chimney=0x733a29,limestone=0xdbc9a8,baluster=0xafa18a

function landing(height:number){
  const b=new Builder('indexed')
  b.box(4,.091,1.24,iron,[0,0,.71])
  b.box(4,.113,.066,copper,[0,.071,1.29])
  b.box(4.12,.071,.069,iron,[0,1.01,1.29])
  for(let j=0;j<=12;j++)b.box(.042,.938,.042,iron,[-2+j/3,.534,1.29])
  for(const x of [-1.97,1.97]){
    b.box(.074,.068,1.27,iron,[x,1.01,.686])
    rod(b,[x,-.72,.088],[x,-.051,1.21],.047,iron,5)
  }
  if(height>0){
    for(const z of [.294,.966]){
      rod(b,[-1.66,.03,z],[1.65,height,z],.059,iron,4)
      rod(b,[-1.66,.79,z],[1.65,height+.79,z],.031,iron,4)
    }
    for(let j=1;j<13;j++)b.box(.254,.053,.714,iron,[-1.66+j*.254,j*height/13,.629])
  }
  return b
}

function cistern(){
  const b=new Builder('indexed')
  for(let i=0;i<6;i++){
    const pt=(j:number,y:number):V=>[1.56*Math.sin(j*1.0472),y,1.56*Math.cos(j*1.0472)]
    rod(b,pt(i,0),pt(i,2.88),.147,iron,5)
    rod(b,pt(i,.36),pt(i+1,2.74),.071,iron,4)
  }
  b.cyl(2.11,2.11,.27,iron,[0,2.88,0],undefined,14)
  b.cyl(1.97,1.97,4.14,wood,[0,5.06,0],undefined,14)
  for(const y of [3.27,4.06,5.46,6.73])b.cyl(2.02,2.02,.121,iron,[0,y,0],undefined,14)
  b.cone(2.29,1.44,0x544741,[0,7.81,0],undefined,14)
  for(const x of [-.319,.319])b.box(.061,7.61,.063,iron,[x,3.81,2.16])
  for(let j=0;j<15;j++)b.box(.641,.039,.062,iron,[0,.44+j*.477,2.16])
  return b
}

function banner(site:Site,flags:Pin[]){
  const map=site.texture(canvasTexture(768,256,g=>{
    for(let i=0;i<8;i++){
      g.save();g.translate(i%4*192,Math.floor(i/4)*128)
      standard(g,i)
      g.restore()
    }
  }))
  const m=new T.MeshLambertMaterial({map,side:T.DoubleSide})
  const depth=site.material(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}))
  for(const material of [m,depth])material.onBeforeCompile=s=>{
    s.uniforms.seconds=site.u.seconds
    s.uniforms.storm=site.u.storm
    s.vertexShader=/*glsl*/`
      uniform float seconds,storm;
      vec3 furl(vec3 p){
        float u=p.x/2.19;
        float front=seconds*(2.86+.73*storm)-instanceMatrix[3].z*.223;
        float gust=.81+.19*sin(front*.642+u*1.21);
        float ripple=sin(p.x*5.2-front+p.y*.82);
        float fold=sin(p.x*8.73-front*1.37+p.y*.76);
        p.x*=.881+.028*ripple+.046*storm;
        p.y+=u*(-.24+.17*storm+.106*sin(front*.84+p.x*3.42));
        p.z+=u*gust*((.306+storm*.114)*ripple+.064*fold);
        return p;
      }
    `+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=furl(position);')
    if(material===depth)return
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',/*glsl*/`
      #include <uv_vertex>
      vec2 unit=vec2(mod(instanceColor.r,4.),1.-floor(instanceColor.r*.25));
      vMapUv=(unit+.008+.984*uv)/vec2(4.,2.);
    `).replace('#include <beginnormal_vertex>',/*glsl*/`
      #include <beginnormal_vertex>
      vec3 start=furl(position);
      vec3 du=furl(position+vec3(.017,0.,0.))-start;
      vec3 dv=furl(position+vec3(0.,.017,0.))-start;
      objectNormal=normalize(cross(du,dv));
    `)
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','')
  }
  const pole=new Builder('indexed')
  rod(pole,[0,-2.47,-2.04],[0,-1.27,0],.059,bronze)
  pole.cyl(.041,.04,1.61,iron,[0,-.643,0],undefined,6)
  pole.ball(.124,bronze,[0,.17,0],1,7)
  const g=new T.PlaneGeometry(2.19,1.42,17,7).translate(1.095,-.71,0)
  scatter(site,'Park flags',g,m,flags,{far:199,mirror:true,cast:true}).customDepthMaterial=depth
  scatter(site,'Flag brackets',pole,site.paint,flags.map(p=>({matrix:p.matrix})),{far:199})
}

function vents(site:Site){
  const grates:Pin[]=[],steam:Pin[]=[]
  const rng=new Rng(5715)
  const lid=new Builder('indexed')
  lid.box(.59,.027,1.21,iron,[0,.019,0])
  for(let j=0;j<9;j++)lid.box(.563,.034,.051,0x6c665d,[0,.034,j*.117-.47])
  for(const {z,i} of blocks())for(const x of i%2?[8.58,164.4]:[-6.7,146.97]){
    if(rng.chance(.54))continue
    const at=z+rng.range(-16,16)
    const y=elevation(at)+.17
    grates.push(pin(x,y,at))
    steam.push(pin(x,y,at,0,[rng.range(.76,1.45),rng.range(2.71,4.36),1]))
  }
  scatter(site,'Steam grilles',lid,site.paint,grates,{far:76})
  vapour(site,'Steam from the mains',steam,'steam')
}

export function ironwork(site:Site,plots:Plot[]){
  const lower:Pin[]=[],tops:Pin[]=[],casks:Pin[]=[],stacks:Pin[]=[],clouds:Pin[]=[]
  const pennants:Pin[]=[],balconies:Pin[]=[],trim:Pin[]=[]
  let exhibit=0
  for(const p of plots){
    if(p.side>3)continue
    const rng=new Rng(p.seed*713)
    const level=rise(p)
    const base=podium(p)
    const roof=base+p.floors*level
    const rows=p.floors-(p.floors>=11?2:0)
    if(p.kind==='loft'||(p.kind==='flat'&&rng.chance(.57))||(p.kind==='terrace'&&rng.chance(.7))){
      const u=(p.width*.5-2.8)*rng.pick([-1,1])*.8
      for(let i=0;i<rows;i++){
        const pin=frontAt(p,u,base+i*level+.27,0,[1,level/3.39,1])
        if(i===rows-1)tops.push(pin)
        else lower.push(pin)
      }
    }else if(p.kind==='hotel'||p.kind==='tower'){
      const n=Math.floor(p.width/5.23)
      for(const y of [base+.31,base+level*4+.26]){
        for(let i=0;i<n;i++){
          const u=(i-(n-1)*.5)*4.52
          if(Math.abs(u)>2.34)balconies.push(frontAt(p,u,y,.03,[.78,1,.74]))
        }
      }
    }
    if(p.kind==='gallery'||p.kind==='hotel'||p.kind==='tower'){
      const motif=p.kind==='gallery'?exhibit++:p.seed%8
      const h=p.kind==='gallery'?11.72:8.43
      for(const sign of [-1,1]){
        const value=p.kind==='gallery'?21.86:Math.min(11.1,p.width*.5-2.91)
        pennants.push(frontAt(p,sign*value,h,2.04,1,new T.Color(motif,0,0)))
      }
    }
    if(p.kind!=='tower'){
      if(p.floors>=4&&p.kind!=='gallery'&&rng.chance(.64)){
        casks.push(frontAt(p,p.width*.19,roof,-p.depth*.258,rng.range(.81,1.08)))
      }
      if(rng.chance(.64)){
        const u=-p.width*.23,d=-p.depth*.35
        stacks.push(frontAt(p,u,roof,d))
        clouds.push(frontAt(p,u,roof+4.47,d,[3.67,rng.range(8,17),1]))
      }
      if(p.floors<11&&p.kind!=='gallery'){
        const count=Math.floor(p.width/.981)
        for(let j=0;j<count;j++){
          const u=(j+.5)*p.width/count-p.width*.5
          trim.push(frontAt(p,u,roof-.571,.174))
        }
      }
    }
  }
  scatter(site,'Fire escapes',landing(3.39),site.paint,lower,{far:137,cast:true,mirror:true})
  scatter(site,'Access decks',landing(0),site.paint,tops,{far:137})
  scatter(site,'Iron balconies',landing(0),site.paint,balconies,{far:171,cast:true})
  scatter(site,'Water tanks',cistern(),site.paint,casks,{far:314,mirror:true,cast:true})
  const flue=new Builder('indexed')
  flue.box(1.41,4.54,1.24,chimney,[0,2.26,0])
  flue.box(1.56,.27,1.39,baluster,[0,4.48,0])
  for(const x of [-.37,.37])flue.cyl(.191,.219,.74,copper,[x,4.89,0],undefined,6)
  scatter(site,'Brick flues',flue,site.paint,stacks,{far:242,mirror:true})
  const cornice=new Builder('indexed')
  cornice.box(.47,.54,.219,baluster,[0,0,0])
  cornice.box(.23,.48,.347,limestone,[0,.082,.084])
  scatter(site,'Dentil courses',cornice,site.paint,trim,{far:123})
  vapour(site,'Rooftop vapour',clouds,'steam')
  banner(site,pennants)
  vents(site)
}
