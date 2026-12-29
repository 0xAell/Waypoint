import * as T from 'three'
import {normals,strips} from './terrain'
import {clamp01,noise2,smooth} from '../core/math'
import {reflect} from './film'
import {atmosphere} from './horizon'
import type {Site} from './site'

// Eroded shoulders below a row of horns. Each summit has a distinct
// fall line and span, x/z along the survey and the fifth value in radians.
const spurs=[
  [-1720,1350,897,1140,.72],[-590,1640,781,1040,-.18],[-290,1420,654,730,.44],
  [361,2130,1066,1570,-.62],[824,1550,724,1120,-.33],[1330,1170,856,1460,.11],
  [2280,600,1070,1400,.51],[1640,-422,648,1220,-.83],[2280,-1270,1090,1550,.23],
  [1835,-1521,811,1170,-.57],[1370,-2020,477,970,.93],[2440,-2740,1430,1850,.36],
  [1570,-3380,874,1240,-.14],[1930,-4480,1165,1830,.67],[1140,-4290,795,870,-.82],
  [441,-4770,881,1230,.18],[148,-5100,1176,1700,-.62],[-767,-4400,796,1590,-.31],
  [-1270,-4410,940,1360,.47],[-2190,-3890,1280,1620,.95],[-1410,-3040,718,1080,-.32],
  [-1900,-2600,917,1250,.47],[-2100,-2200,1080,1730,.2],[-1435,-1690,560,870,-.71],
  [-2480,-1210,1340,1910,.23],[-1730,-990,801,1210,-.28],[-2190,-380,997,1460,-.6],
  [-1560,234,721,1080,-.3],
].map(([x,z,h,r,a])=>({x,z,h,inv:1/r,c:Math.cos(a),s:Math.sin(a)}))

function altitude(x:number,z:number){
  const shore=Math.hypot(Math.max(0,-122-x,x-250),Math.max(0,-3150-z,z-230))
  if(shore<89)return -12
  const n=(x:number,z:number,d:number)=>noise2(x/d+279,z/d+45)-.5
  const u=x+205*n(x,z,382)+91*n(z,x,176)
  const v=z+261*n(z,x,491)+68*n(x,z,160)
  let peak=0
  for(const p of spurs){
    const dx=(u-p.x)*p.inv,dz=(v-p.z)*p.inv
    if(Math.abs(dx)>1.34||Math.abs(dz)>1.34)continue
    const a=Math.abs(dx*p.c+dz*p.s),b=Math.abs(dz*p.c-dx*p.s)
    const sides=Math.max(a,b*.77)+.36*Math.min(a,b*.77)
    peak=Math.max(peak,p.h*(1-sides))
  }
  const ridge=(d:number)=>.205-Math.abs(n(u,v,d))
  const bench=n(x+200,z,1050)*135+n(u,v,470)*69
  const erosion=835*ridge(742)+343*ridge(306)+143*ridge(121)+67*ridge(66)+32*ridge(30)
  const lo=shore+bench
  const foothill=Math.min(187,lo*.129)
  const jagged=.32+smooth(15,750,peak)*.75
  return -16+smooth(118,371,lo)*(foothill+.85*peak+erosion*jagged)
}

// Interpolate the same terrain triangle used in the scenery. Cable
// terminations rest on the roof of the slope even along a steep ravine.
export function ridgeAt(x:number,z:number,step=24){
  const x0=Math.floor((x+3014)/step)*step-3014
  const z0=Math.floor((z+6050)/step)*step-6050
  const dx=(x-x0)/step,dz=(z-z0)/step
  const b=altitude(x0+step,z0),c=altitude(x0,z0+step)
  return dx+dz<1
    ?altitude(x0,z0)*(1-dx-dz)+dx*b+dz*c
    :altitude(x0+step,z0+step)*(dx+dz-1)+(1-dz)*b+(1-dx)*c
}

/** Bake the visibility of the sun across the valley. A static mountain
 * several kilometres from the coach never needs a live shadow map. */
function* terrain(sun=new T.Vector3(-.65,.38,.84).normalize(),step=24){
  const nx=Math.ceil(6130/step),nz=Math.ceil(9030/step)
  const verts=new Float32Array(nx*nz*3),crease=new Float32Array(verts.length)
  const tri=new Uint32Array((nx-1)*(nz-1)*6)
  const grove=new Float32Array(nx*nz)
  let k=0
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    if(!i&&j%24===23)yield
    const p=i+j*nx
    const x=i*step-3014,z=j*step-6050
    verts[p*3]=x
    const y=altitude(x,z)
    verts[p*3+1]=y
    verts[p*3+2]=z
    if(y>10&&y<182){
      const soil=noise2(4+x/97,95+z/173)+.24*(noise2(x/51,z/49)-.5)
      grove[p]=smooth(10,21,y)*(1-smooth(133,182,y))*smooth(.193,.814,soil)
    }
    if(j===nz-1||i===nx-1)continue
    tri[k++]=p;tri[k++]=p+nx;tri[k++]=p+1
    tri[k++]=p+1;tri[k++]=p+nx;tri[k++]=p+nx+1
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    if(!i&&j%54===53)yield
    const p=i+j*nx,y=verts[p*3+1]
    if(y<2)continue
    let lit=1
    for(let r=1.8;r<126;r=r*1.26+1){
      const u=Math.round(i+sun.x*r),v=Math.round(j+sun.z*r)
      if(u<0||v<0||u>=nx||v>=nz)break
      const wall=verts[(u+v*nx)*3+1]
      lit=Math.min(lit,.5+(y+r*step*sun.y-wall)/(step*.63+r*1.26))
      if(lit<=0)break
    }
    let shelter=0
    for(const n of [p-nx*3,p+nx*3,p-3,p+3])shelter+=Math.max(0,(verts[n*3+1]??y)-y)
    crease[p*3]=clamp01(1.1-shelter/(step*7))
    crease[p*3+1]=clamp01(lit)
    crease[p*3+2]=clamp01(y/1020)
  }
  yield
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(verts,3))
  g.setAttribute('relief',new T.BufferAttribute(crease,3))
  g.setAttribute('grove',new T.BufferAttribute(grove,1))
  g.setIndex(new T.BufferAttribute(tri,1))
  yield* normals(g)
  return {geometry:g,nx}
}

export function massif(sun?:T.Vector3,step?:number){
  const work=terrain(sun,step)
  let part=work.next()
  while(!part.done)part=work.next()
  return part.value.geometry
}

export const distant=/*glsl*/`
  // Preserve bearing and ordering beyond the short driving frustum.
  // Perspective depth is compressed only behind the inhabited valley.
  vec4 distant(vec3 point){
    vec4 v=viewMatrix*vec4(point,1.);
    float d=length(v.xyz);
    if(d>820.){
      float r=d-820.;
      v.xyz*=(820.+r/(1.+r/1030.))/d;
    }
    return projectionMatrix*v;
  }
`

const alpine=/*glsl*/`
  varying vec3 ridge;
  varying float cover;
  varying vec3 world;
  varying vec3 wall;
  vec4 rock(vec3 p,vec3 axis){
    return texture2D(field,p.yz)*axis.x+texture2D(field,p.zx)*axis.y+texture2D(field,p.xy)*axis.z;
  }
  void main(){
    if(world.y<11.54)discard;
    vec3 toward=world-cameraPosition;
    float range=length(toward);
    vec3 ray=toward/range;
    vec3 plane=normalize(cross(dFdx(world),dFdy(world)));
    vec3 n=normalize(mix(normalize(wall),plane,.32));
    vec3 axis=n*n;
    vec3 p=world;
    p.y+=.075*p.z-.14*p.x;
    vec4 broad=rock(p*.00128,axis);
    vec4 grain=rock(p*vec3(.004,.009,.003)+broad.g*.084,axis);
    vec4 chips=rock(p*vec3(.013,.022,.018)+broad.r*.119,axis);
    float cleft=dot(broad,vec4(.44,.38,.14,.04));
    float mineral=dot(grain,vec4(.35,.43,.17,.05));
    float fins=dot(chips,vec4(.23,.35,.25,.17));
    float crack=min(1.,1.53*abs(fins*1.72-.92));
    n=normalize(n+.28*(grain.xyz-.5)+.23*(chips.xyz-.5));
    float noon=max(0.,dot(n,solar));
    float slope=smoothstep(.33,.89,n.y+.23*(mineral+cleft-1.));
    float drift=world.y-196.+198.*(mineral-.5)+245.*(cleft-.5);
    float glacier=smoothstep(-75.,56.,drift);
    float coat=smoothstep(.57,.68,slope*.44+glacier*.55+.31*(fins-.5)-.15*crack);
    vec3 shale=mix(vec3(.064,.071,.089),vec3(.243,.211,.184),mineral);
    shale*=.54+.41*cleft+.54*fins-.24*crack;
    vec3 pine=mix(vec3(.011,.039,.041),vec3(.08,.147,.134),mineral*mineral);
    vec3 ice=mix(vec3(.60,.77,.88),vec3(1.,.987,.971),smoothstep(.24,.74,ridge.x+.14*mineral));
    vec3 face=mix(shale,pine,smoothstep(-87.,73.,-drift));
    face=mix(face,ice,coat);
    float clearing=smoothstep(.126,.763,cover+.36*(fins-.5));
    float belt=(1.-smoothstep(119.,216.,world.y))*smoothstep(.34,.86,n.y);
    vec3 understory=mix(ice*.948,pine*(.89+.32*mineral),clearing);
    face=mix(face,understory,.872*belt);
    float ao=.33+.67*smoothstep(.17,.91,ridge.x+.1*mineral);
    vec3 cold=mix(vec3(.21,.29,.52),vec3(.34,.5,.84),slope);
    vec3 bounce=cold*(.47+.39*ridge.z)*mix(.74,.066,dark);
    float cloudCover=wind(world.xz*.00029+vec2(seconds*.00089,.13));
    float shadow=mix(.34,1.,smoothstep(.31,.68,cloudCover+.1*ridge.y));
    vec3 lit=bounce*ao+glowTint*shadow*noon*1.86*ridge.y*(1.-storm*.44);
    vec3 col=face*lit;
    // Rayleigh blue on cold upper slopes and a shallow bank of warmer
    // golden mist at the waterline, drawn along the terrain contours.
    float low=exp(-max(0.,world.y)*.006);
    vec3 bank=mix(highSky,fogTone,.44+.5*low);
    float veil=1.-exp(-range*(.000132+.00042*low));
    float light=max(0.,dot(ray,solar));
    col=mix(col,bank,.86*veil);
    float sheet=wind(world.xz*.0008+vec2(seconds*.0011,.52));
    float mist=exp(-abs(world.y-92.-87.*(sheet-.5))*.019);
    col=mix(col,fogTone,.17*mist);
    col+=glowTint*(.23*pow(light,18.)+.43*pow(light,166.))*veil;
    col=mix(col,fogTone,cloud);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function* mountains(site:Site){
  const {geometry,nx}=yield* terrain(site.light.direction)
  const mat=new T.ShaderMaterial({
    uniforms:site.u,
    vertexShader:distant+/*glsl*/`
      attribute vec3 relief;
      attribute float grove;
      varying float cover;
      varying vec3 ridge,world,wall;
      void main(){
        world=position;
        wall=normal;
        ridge=relief;
        cover=grove;
        gl_Position=distant(world);
      }
    `,
    fragmentShader:atmosphere+alpine,
  })
  const mountain=yield* strips(geometry,mat,nx,'Vesper ridge and glacier',true)
  site.root.add(reflect(mountain))
  return geometry
}
