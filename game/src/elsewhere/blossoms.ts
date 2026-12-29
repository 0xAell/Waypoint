import * as T from 'three'
import {canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {beds,sprigs} from './botany'
import type {Pen} from './lettering'
import {pin,scatter,type Pin,type V} from './props'
import type {Site} from './site'

const leaves=[
  ['#366445','#56722e','#3d7248','#85a63d'],
  ['#357349','#33895a','#647f4a','#8faf5a'],
  ['#255646','#558948','#69a54e','#98af58'],
  ['#56824d','#639e4e','#81a83c','#c4bd71'],
]
const buds=[
  ['#c8914a','#e58945','#ffc061'],['#eaa8da','#ccbde3','#cec3f6'],
  ['#fbea93','#ffeac2','#fff9e4'],['#d54d64','#f4866d','#dc6477'],
]

function clump(g:Pen,i:number){
  const rng=new Rng(839195+31*i)
  const kind=i>>2
  const hue=leaves[kind],flowers=buds[kind]
  for(let j=0;j<97;j++){
    const x=rng.range(1,175),h=rng.range(28,77)
    const width=rng.range(1.3,4.26)
    const side=rng.range(-17,17)
    const bend=side*rng.range(.74,2.441)
    g.fillStyle=rng.pick(hue)
    g.beginPath()
    g.moveTo(x-width,112)
    g.quadraticCurveTo(x+side,105-h*.72,x+bend,113-h)
    g.quadraticCurveTo(x+side*.681,93-h*.62,x+width,112)
    g.fill()
    if(j%6||!rng.chance(.719))continue
    const stemX=x+bend*.676,stemY=108-h*1.21
    g.strokeStyle=hue[1];g.lineWidth=1.27
    g.beginPath();g.moveTo(x,112)
    g.quadraticCurveTo(x+side,89-h*.64,stemX,stemY)
    g.stroke()
    for(let k=0;k<6;k++){
      const a=k*2.412
      const dx=Math.cos(a)*(kind===2?6:2.2)
      const dy=kind===2?Math.sin(a)*3.3:-k*1.46
      g.fillStyle=rng.pick(flowers)
      g.beginPath()
      g.ellipse(stemX+dx,stemY+dy,rng.range(1.27,2.391),1.43,a,0,6.29)
      g.fill()
    }
  }
  g.globalCompositeOperation='source-atop'
  const dusk=g.createLinearGradient(0,26,0,111)
  dusk.addColorStop(0,'#ffefc500')
  dusk.addColorStop(.72,'#06291938')
  dusk.addColorStop(1,'#062117d0')
  g.fillStyle=dusk;g.fillRect(0,20,176,92)
}

function understory(site:Site){
  const map=site.texture(canvasTexture(704,448,g=>{
    for(let i=0;i<16;i++){
      g.save()
      g.translate(i%4*176,Math.floor(i/4)*112)
      g.beginPath();g.rect(0,0,176,112);g.clip()
      clump(g,i)
      g.restore()
    }
  }))
  map.anisotropy=2
  return new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.341})
}

function tussock(){
  const p:number[]=[],n:number[]=[],uv:number[]=[],indices:number[]=[]
  const rng=new Rng(677)
  for(const [j,[x,z]] of [[0,0],[-.199,-.24],[.193,-.237],[-.237,.223],[.21,.231]].entries()){
    for(const side of [-1,1]){
      const a=rng.range(.166,.681)+side*Math.PI*.25
      const r=rng.range(.241,.347)*(j>0?1:1.328)
      const h=rng.range(.49,.883)
      const k=p.length/3
      for(const lead of [-1,1])for(const up of [0,1]){
        const run=r*lead+.043*up
        p.push(x+Math.cos(a)*run,h*up-.039,z+Math.sin(a)*run)
        uv.push(.5+.5*lead,up)
        n.push(-Math.sin(a)*.27,.93,Math.cos(a)*.27)
      }
      indices.push(k,k+1,k+2,k+2,k+1,k+3)
    }
  }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(p,3))
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  mesh.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  mesh.setIndex(indices)
  return mesh
}

/** Distinct curved leaves at the near bank avoid intersecting image
 * cards and square cut edges when the driver looks down the footpath. */
export function wild(){
  const rng=new Rng(341)
  const p:number[]=[],n:number[]=[],c:number[]=[],uv:number[]=[],indices:number[]=[]
  const floret:number[]=[]
  const greens=[0x5d903e,0x437a43,0x799a48,0x6bb04e,0x8eb45c,0x347459]
  for(let j=0;j<225;j++){
    const x=(j%15+rng.range(.04,.96))/15-.5
    const z=(Math.floor(j/15)+rng.range(.04,.96))/15-.5
    const bearing=rng.next()*Math.PI*2
    const dx=Math.sin(bearing),dz=Math.cos(bearing)
    const stalk=j%10===0
    const width=stalk?.00427:rng.range(.005,.015)
    const h=stalk?rng.range(.59,.929):rng.range(.154,.641)
    const bend=rng.range(.027,.152)
    const pigment=new T.Color(rng.pick(greens))
    const k=p.length/3
    const id=rng.next()
    function point(t:number,side:number,across=false){
      const r=width*side*(1-.33*t)
      p.push(x+dx*bend*t*t+(across?dx:dz)*r,h*t-.049,z+dz*bend*t*t+(across?dz:-dx)*r)
      n.push(-dx*.612,.72,-dz*.612)
      const bright=.294+t*1.017
      c.push(bright*pigment.r,bright*pigment.g,bright*pigment.b)
      uv.push(t,id)
      floret.push(0)
    }
    point(0,-1);point(0,1)
    point(.578,-1);point(.578,1)
    point(1,0)
    indices.push(k,k+2,k+1,k+1,k+2,k+3,k+2,k+4,k+3)
    if(!stalk)continue
    floret[k+4]=2
    const radius=rng.range(.011,.033)
    for(let j=0;j<8;j++){
      const angle=j*Math.PI*.25
      const r=j%2?radius*.817:radius
      p.push(x+dx*bend+Math.cos(angle)*r,h-.048+.017*Math.cos(angle+bearing),z+dz*bend+Math.sin(angle)*r)
      n.push(.17,.88,.11)
      c.push(1,1,1)
      uv.push(1,id)
      floret.push(1)
      indices.push(k+4,k+5+(j+1)%8,k+5+j)
    }
    const m=p.length/3
    point(0,-1,true);point(0,1,true)
    point(.578,-1,true);point(.578,1,true)
    indices.push(m,m+2,m+1,m+1,m+2,m+3,m+2,k+4,m+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('floret',new T.Float32BufferAttribute(floret,1))
  g.setIndex(indices)
  return g
}

function blades(site:Site){
  const m=site.material(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u)
    s.vertexShader='attribute float floret; uniform float seconds,storm,lightBudget; uniform vec3 focus;\n'+s.vertexShader
      .replace('#include <color_vertex>',/*glsl*/`
        float species=floor(instanceColor.r*.25);
        vec3 foliage=mix(vec3(1.21,.911,.714),vec3(.831,1.,.877),step(.5,species));
        foliage=mix(foliage,vec3(1.16,.941,.74),step(2.5,species));
        vec3 bud=mix(vec3(1.,.598,.144),vec3(.839,.554,.938),step(.5,species));
        bud=mix(bud,vec3(1.,.96,.704),step(1.5,species));
        bud=mix(bud,vec3(1.,.181,.224),step(2.5,species));
        bud=mix(bud,vec3(.863,.437,.113),step(1.3,floret));
        vColor=vec4(mix(color*instanceColor.g*foliage,bud,step(.5,floret)),1.);
      `)
      .replace('#include <begin_vertex>',/*glsl*/`
        #include <begin_vertex>
        vec3 root=instanceMatrix[3].xyz;
        float d=length(root.xz-focus.xz)/mix(.61,1.,lightBudget);
        float fade=1.-smoothstep(20.,32.,d);
        float a=uv.y*14.384+instanceColor.r*1.717+root.z*.513;
        vec2 shift=vec2(sin(a),cos(a*1.291));
        float gust=seconds*2.07+root.z*.752-root.x*.313;
        float high=uv.x*uv.x;
        float breeze=sin(gust+position.z*1.74)+.37*cos(gust*1.768+uv.y*.896);
        transformed.xz+=shift*(.029+high*.041);
        transformed.x+=breeze*high*(.028+.019*storm);
        transformed.z+=.018*high*cos(gust*.79+a*.15);
        transformed.y=(transformed.y+.053)*fade*(1.+.21*shift.x)-.053;
      `)
  }
  return m
}

function petals(){
  const points:number[]=[],tones:number[]=[],bud:number[]=[],indices:number[]=[]
  function ribbon(rows:[V,V,number][],flower=0){
    for(const [j,[p,q,colour]] of rows.entries()){
      const k=points.length/3
      points.push(...p,...q)
      bud.push(flower,flower)
      const c=new T.Color(colour)
      tones.push(c.r,c.g,c.b,c.r,c.g,c.b)
      if(j)indices.push(k-2,k,k-1,k-1,k,k+1)
    }
  }
  // A pair of woody stalks and the bent leaves at the base.
  for(const s of [-1,1]){
    const rise=s<0?.735:.926
    for(let j=0;j<2;j++){
      const edge=(k:number,y:number):V=>[s*.146*y*y+.014*k*j,y,s*.044*y+.015*k*(1-j)]
      ribbon([
        [edge(-1,-.039),edge(1,-.039),0x2d5336],
        [edge(-1,.599),edge(1,.599),0x5d873d],
        [edge(-1,rise),edge(1,rise),0x95a651],
      ])
    }
    for(let i=0;i<7;i++){
      const a=2.401*i+.27*s
      const blade=(r:number,w:number,y:number):V=>[
        Math.sin(a)*r+Math.cos(a)*w+s*.146*rise*rise,
        rise+y,
        Math.cos(a)*r-Math.sin(a)*w+s*.044*rise,
      ]
      ribbon([
        [blade(.003,-.014,0),blade(.003,.014,0),0xbb7066],
        [blade(.047,-.034,.019),blade(.047,.034,.019),0xffece7],
        [blade(.096,-.017,.041),blade(.096,.017,.041),0xffffff],
      ],1)
      ribbon([
        [blade(-.014,-.017,.008),blade(-.014,.017,.008),0xc37132],
        [blade(.024,-.012,.035),blade(.024,.012,.035),0xffe996],
      ])
    }
  }
  for(let i=0;i<11;i++){
    const a=2.401*i
    const h=.541+.231*Math.cos(a*2.73)
    const leaf=(l:number,r:number,y:number):V=>[
      Math.sin(a)*l+Math.cos(a)*r,y*h,Math.cos(a)*l-Math.sin(a)*r,
    ]
    ribbon([
      [leaf(.008,-.009,-.051),leaf(.008,.009,-.051),0x162e27],
      [leaf(.114,-.047,.49),leaf(.114,.047,.46),0x347347],
      [leaf(.203,-.048,.78),leaf(.203,.048,.84),0x699044],
      [leaf(.327,-.005,.936),leaf(.327,.005,.936),0x9bbc64],
    ])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  g.setAttribute('flower',new T.Float32BufferAttribute(bud,1))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

function breeze(site:Site,m:T.MeshLambertMaterial){
  const flowers=!m.map
  m.customProgramCacheKey=()=>flowers?'garden-petals':'garden-leaves'
  m.onBeforeCompile=s=>{
    s.uniforms.seconds=site.u.seconds
    s.uniforms.storm=site.u.storm
    s.uniforms.focus=site.u.focus
    s.uniforms.lightBudget=site.u.lightBudget
    const attr=flowers?'attribute float flower;\n':'uniform vec3 focus; uniform float lightBudget;\n'
    s.vertexShader=attr+'uniform float seconds,storm;\n'+s.vertexShader
      .replace('#include <begin_vertex>',/*glsl*/`
        #include <begin_vertex>
        vec3 root=instanceMatrix[3].xyz;
        float t=seconds*2.07+root.z*.752-root.x*.313;
        float high=max(0.,position.y);
        float base=high*high*(.75+.34*storm);
        float gust=.74*sin(t)+.31*sin(t*1.347+position.x);
        transformed.x+=base*gust*.122;
        transformed.z+=base*cos(t*.841+position.z)*.064;
        transformed.y-=base*abs(gust)*.019;
      `)
    if(flowers){
      s.vertexShader=s.vertexShader.replace('#include <color_vertex>',/*glsl*/`
        vColor=vec4(color*mix(vec3(1.),instanceColor,flower),1.);
      `)
    }else{
      s.vertexShader=s.vertexShader
        .replace('transformed.y-=base*abs(gust)*.019;',/*glsl*/`
          float span=length(focus.xz-root.xz)/mix(.61,1.,lightBudget);
          float fade=.281+.719*smoothstep(16.,28.,span);
          transformed.y=(transformed.y+.039)*fade-.042;
        `)
        .replace('#include <color_vertex>','vColor=vec4(vec3(instanceColor.g),1.);')
        .replace('#include <uv_vertex>',/*glsl*/`
          #include <uv_vertex>
          vec2 id=vec2(mod(instanceColor.r,4.),3.-floor(instanceColor.r*.25));
          vMapUv=(id+.018+.964*uv)*.25;
        `)
    }
  }
  return m
}

export function* flowerBeds(site:Site){
  const rows=beds()
  const grass:Pin[]=[],exhibit:Pin[]=[]
  yield
  for(const {x,y,z,w,d,h,tile} of rows){
    const dye=new T.Color().setRGB(tile,.73+h*.413,0)
    grass.push(pin(x,y,z,0,[w,h,d],dye))
  }
  yield
  const surface=understory(site)
  scatter(site,'Shore meadow',wild(),blades(site),grass,{far:34.6})
  scatter(site,'Far meadow',tussock(),breeze(site,surface),grass,{far:104})
  yield
  for(const {x,y,z,h,yaw,hue} of sprigs(rows)){
    exhibit.push(pin(x,y,z,yaw,h,new T.Color(hue)))
  }
  const colour=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  scatter(site,'Water garden blossoms',petals(),breeze(site,colour),exhibit,{far:57})
}
