import * as T from 'three'
import {Builder,canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {pin,scatter,type Pin} from './props'
import type {Site} from './site'
import {crownPages} from './crowns'

// Draw one drooping spruce bough from its branching structure. The same
// needles appear on the close limbs and distant whole-tree impostors.
function needles(){
  const rng=new Rng(12582)
  return canvasTexture(384,208,(g,w,h)=>{
    const stroke=(a:number,b:number,c:number,d:number,t:number,ink:string)=>{
      g.lineWidth=t
      g.strokeStyle=ink
      g.beginPath()
      g.moveTo(a,b)
      g.lineTo(c,d)
      g.stroke()
    }
    g.lineCap='round'
    const axis=(u:number)=>h*.5+5*Math.sin(u*3.7)+4*Math.cos(u*13.2)
    for(let pass=0;pass<2;pass++){
      for(let j=0;j<32;j++){
        const x=j*11.2+4,y=axis(x/w)
        if(!pass)stroke(x,y,x+16,axis((x+16)/w),10*(1-x/w)+3,'#34362c')
        for(const side of [-1,1]){
          const len=Math.sqrt(1-x/w)*rng.range(52,100)
          const angle=rng.range(.23,1.01)*side
          const dx=Math.cos(angle)*len,dz=Math.sin(angle)*len
          stroke(x,y,x+dx,y+dz,pass?4:9,pass?'#3f5650':'#102e2d')
          for(let n=0;n<15;n++){
            const q=n/15
            const a=x+q*dx,b=y+q*dz
            const curl=angle+Math.cos(n*3.14)*rng.range(.34,1.22)
            const size=rng.range(9,25)*(1-q*.58)
            const ink=pass?rng.pick(['#295046','#637c71','#40725d','#82a695']):'#112b27'
            stroke(a,b,a+size*Math.cos(curl),b+size*Math.sin(curl),pass?2.2:4.9,ink)
          }
          if(!pass||!rng.chance(.84))continue
          const amount=rng.range(.29,.94)
          for(let n=1;n<11;n++){
            const q=amount*n/12
            const a=x+q*dx,b=y+q*dz
            const r=rng.range(4.2,10.4)*(1-q*.44)
            g.fillStyle='#91abc4'
            g.beginPath()
            g.ellipse(a,b+2,r*1.43,r,angle,0,6.2832)
            g.fill()
            g.fillStyle=rng.pick(['#dde9f8','#fffaf2','#f4fcff'])
            g.beginPath()
            g.ellipse(a+1,b-1.8,r*1.32,r*.83,angle,0,6.2832)
            g.fill()
          }
        }
      }
    }
  })
}

function distantFir(branch:HTMLCanvasElement){
  const rng=new Rng(16731)
  return crownPages(320,640,(g,j,_w,h)=>{
    g.fillStyle='#453b33'
    g.beginPath()
    g.moveTo(-9,h)
    g.lineTo(0,6)
    g.lineTo(9,h)
    g.fill()
    const rows=26+j*6
    for(let i=0;i<rows;i++){
      const t=i/rows
      for(const side of [-1,1]){
        const y=(.815-t*.789)*h+rng.range(-9,9)
        if(j===1&&rng.chance(.13))continue
        for(let k=0;k<3;k++){
          const taper=j===0?1-t*.92:j===1?1-t*t*.92:Math.pow(1-t*.91,1.25)
          const len=taper*rng.range(92,149)*(k===0?.6:1)
          g.save()
          g.translate(0,y)
          g.scale(side,1)
          g.rotate(rng.range(.11,.57)-t*t*.42)
          g.drawImage(branch,-3,-len*.233,len,len*.64)
          g.restore()
        }
      }
    }
  })
}

type Program=Parameters<T.Material['onBeforeCompile']>[0]
type Layer='limbs'|'stem'|'stand'|'forest'

/** Wind is in world space. Each tree converts one gust to its own
 * axes. The solid branches and their sun shadows bend together. */
function breeze(site:Site,s:Program,layer:Layer){
  const planes=layer==='forest'||layer==='stand'
  Object.assign(s.uniforms,site.u)
  s.vertexShader='uniform float seconds,storm;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec2 root=instanceMatrix[3].xz;
    vec2 localX=normalize(instanceMatrix[0].xz);
    vec2 localZ=normalize(instanceMatrix[2].xz);
    float h=clamp(position.y/9.,0.,1.);
    float seed=fract(dot(root,vec2(.14723,-.11768)));
    float gust=sin(.71*seconds+.183*root.x-.061*root.y)+.31*sin(seconds*1.461+.163*root.y);
    vec2 run=vec2(1.,.27)*(.053+(1.+storm*.68)*gust*.131);
    vec2 bend=vec2(dot(localX,run),dot(localZ,run))*h*h;
    ${planes?`
      vMapUv.x=(floor(3.*seed)+.014+.972*vMapUv.x)/3.;
      transformed.xz*=.86+.32*fract(seed*12.47);
    `:''}
    ${layer==='forest'?`
      vec2 toEye=cameraPosition.xz-root;
      vec2 across=normalize(vec2(toEye.y,-toEye.x)+.00001);
      transformed.xz=transformed.x*vec2(dot(localX,across),dot(localZ,across));
    `:''}
    ${layer==='limbs'?`
      float phase=seed*19.+position.y*1.92+position.x*.713;
      transformed.y+=.043*uv.x*sin(phase+seconds*1.713+gust);
      transformed.xz*=.88+.26*seed+.064*cos(phase);
    `:''}
    transformed.xz+=bend;
  `)
}

function living(site:Site,mesh:T.InstancedMesh,layer:Layer){
  const m=mesh.material as T.MeshLambertMaterial
  const bind=(mat:T.Material)=>{
    mat.customProgramCacheKey=()=>'snow-fir-'+layer
    mat.onBeforeCompile=s=>breeze(site,s,layer)
  }
  bind(m)
  if(!mesh.castShadow)return
  const depth=site.material(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}))
  bind(depth)
  mesh.customDepthMaterial=depth
}

function boughs(){
  const rng=new Rng(81401)
  const points:number[]=[],uv:number[]=[],normals:number[]=[],colors:number[]=[],indices:number[]=[]
  for(let level=0;level<23;level++){
    const t=level/22
    const y=1.92+t*6.87
    const count=8-Math.floor(t*3)
    for(let k=0;k<count;k++){
      const a=(k+rng.range(-.21,.21))*6.2832/count+level*2.4
      const x=Math.sin(a),z=Math.cos(a)
      const len=(1.97-1.68*t)*rng.range(.89,1.14)
      const pull=rng.range(.18,.71)-t*t*.47
      const joint=y+rng.range(-.13,.13)
      for(let j=0;j<4;j++){
        const u=j/3,run=len*u
        const droop=run*(pull+.213*Math.sin(u*2.6))
        const drift=run*.086*Math.sin(a+u*3.)
        const first=points.length/3
        for(const d of [-1,0,1]){
          const width=len*.301*d+drift
          points.push(x*run+z*width,joint-droop+width*.132-len*.092*Math.abs(d),z*run-x*width)
          uv.push(u,(d+1)*.5)
          normals.push(.63*x,.77,.63*z)
          const shade=.36+.28*t+.42*u
          colors.push(shade,shade,shade)
        }
        if(j<3)for(const a of [first,first+1])indices.push(a,a+3,a+1,a+1,a+3,a+4)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  return g
}

function stand(){
  const p:number[]=[],uv:number[]=[],faces:number[]=[],normal:number[]=[]
  for(let i=0;i<3;i++){
    const x=Math.cos(i*2.094),z=Math.sin(i*2.094),start=p.length/3
    for(const d of [-1,1])for(const y of [0,1]){
      p.push(x*d*2.12,y*9,z*d*2.12)
      uv.push(.5+.5*d,y)
      normal.push(d*x*.35,.93,d*z*.35)
    }
    faces.push(start,start+2,start+1,start+1,start+2,start+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(faces)
  return g
}

export function* pines(site:Site,spots:Pin[],ridge:T.BufferGeometry){
  const branch=site.texture(needles())
  yield
  const atlas=site.texture(yield* distantFir(branch.image))
  const fir=new T.MeshLambertMaterial({map:branch,alphaTest:.36,side:T.DoubleSide,vertexColors:true})
  const grove=new T.MeshLambertMaterial({map:atlas,alphaTest:.286,side:T.DoubleSide})
  const trunk=new Builder('indexed')
  trunk.cyl(.036,.213,8.97,0x4f372e,[0,4.42,0],undefined,8)
  trunk.cyl(.176,.337,.59,0x665045,[0,.24,0],undefined,8)
  trunk.ball(.52,0xd3dae0,[0,.041,0],[1,.37,1.23],7)
  living(site,scatter(site,'Fir trunks',trunk,site.paint.clone(),spots,{far:75,cast:true}),'stem')
  living(site,scatter(site,'Snow-laden branches',boughs(),fir,spots,{far:55,cast:true}),'limbs')
  living(site,scatter(site,'Upper tree line',stand(),grove,spots,{near:55,far:387,mirror:true}),'stand')
  yield
  const rng=new Rng(5276),hillside:Pin[]=[]
  const {position:p}=ridge.attributes
  const index=ridge.index!
  for(let i=0;i<index.count;i+=3){
    if(i%61440===61437)yield
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    const level=p.getY(a)
    if(level<10||level>155)continue
    const thick=ridge.attributes.grove.getX(a)
    for(let j=0,count=Math.floor(thick*6.24);j<count;j++){
      const u=rng.next(),v=rng.range(0,1-u),w=1-u-v
      const x=p.getX(a)*u+p.getX(b)*v+p.getX(c)*w
      const z=p.getZ(a)*u+p.getZ(b)*v+p.getZ(c)*w
      const y=p.getY(a)*u+p.getY(b)*v+p.getY(c)*w
      if(y<12)continue
      const scale=rng.range(1.14,2.32)
      const shade=rng.range(.17,.33)
      const tint=new T.Color(shade,shade*1.1,shade*1.21)
      hillside.push(pin(x,y-scale*1.75,z,rng.range(.22,1.65),scale,tint))
    }
  }
  // The opposite shore is in the thin, blue air under the ridges.
  // Ordinary street fog would turn every distant tree white.
  const hill=grove.clone()
  hill.fog=false
  hill.customProgramCacheKey=()=>'vesper-woodland'
  hill.onBeforeCompile=shader=>{
    breeze(site,shader,'forest')
    shader.fragmentShader='uniform vec3 fogTone,highSky; uniform float cloud;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        float d=length(vViewPosition);
        vec3 haze=mix(highSky,fogTone,.72);
        outgoingLight=mix(outgoingLight,haze,(1.-exp(-d*.00059))*.8);
        outgoingLight=mix(outgoingLight,fogTone,cloud);
        #include <opaque_fragment>
      `)
  }
  const crowns=new T.PlaneGeometry(4.91,9).translate(0,4.5,0)
  const n=crowns.attributes.normal
  for(let j=0;j<n.count;j++)n.setXYZ(j,j%2?.31:-.31,.93,.18)
  scatter(site,'Across the lake',crowns,hill,hillside,{far:1012,mirror:true,receive:false})
}
