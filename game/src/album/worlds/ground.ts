import * as T from 'three'
import {elevation,latitude} from '../../manhattan/line'
import {film,silver} from '../../elsewhere/film'
import {street} from '../../elsewhere/road'
import {blocks,channels,shore,slip} from '../../elsewhere/surface'
import {footsteps} from '../../elsewhere/footsteps'
import type {Soil,World} from './world'
import {snowLane} from './post/verge'
import {bounce} from './pigment'

export const water=(soil:Soil)=>soil==='sea'||soil==='river'||soil==='reed'
export const drop=(soil:Soil)=>soil==='sea'?.58:soil==='river'?.37:soil==='reed'?.24:.075
type Lens=ReturnType<typeof film>
/** One reflection target, even when a nearby sheet of ice has its
 * own elevation. The local rule may decline a view back at the road. */
export type ReflectionPlane={lens:Lens;local?:Parameters<typeof film>[1]}

// Sawn flags pick up the same dust as the carriageway. Address each flag
// in its staggered course so its mineral colour holds still in reflections.
const weathering=/*glsl*/`
  #if defined(PATHWAY) && defined(ALPINE)
    // Combed snow catches in the lee of the kerb. Sample the long
    // ridges across the grain of the wind, not on the paving grid.
    vec2 sweep=mat2(.628,.778,-.778,.628)*pos;
    vec4 flake=texture2D(field,sweep*vec2(.056,.393)+.091*smear.xy);
    float veil=smoothstep(.24,.81,dot(flake.rgb,vec3(.53,.33,.14)));
    float drift=(1.-side)*smoothstep(.37,1.76,curb)*(1.-.58*shovel);
    float furrow=sin(sweep.y*27.43+flake.r*2.4+smear.g*4.31);
    float pleat=furrow*veil*(1.-smoothstep(.02,.084,px))*drift;
    float rime=drift*smoothstep(.39,.71,slush+.23*veil);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.821,.91,.994),.46*rime);
    diffuseColor.rgb*=1.+.114*pleat+.167*(flake.b-.5)*drift;
    diffuseColor.rgb*=1.-vec3(.22,.196,.147)*(1.-smoothstep(.0,.62,curb+.12*smear.g));
    diffuseColor.rgb=rakePath(diffuseColor.rgb,asphalt.xz,aggregate.rg);
  #elif defined(PATHWAY) && defined(ALBUM)
    {
      vec2 size=vec2(.98,1.36);
      vec2 flag=slab/size;
      flag.x+=mod(floor(flag.y),2.)*.5;
      vec2 lot=floor(flag);
      vec2 seam=(.5-abs(fract(flag)-.5))*size;
      float grain=fract(dot(lot,vec2(.63413,.25831))+.41*fract(.181*lot.x));
      float tooth=(1.-smoothstep(.009,.054+px*.59,min(seam.x,seam.y)+.026*(grit-.5)));
      float detail=1.-smoothstep(.084,.42,px);
      float salt=(.19*(grain-.5)+.06*(smear.b-.5)-.21*tooth)*detail;
      float rust=smoothstep(.48,.83,.55*smear.r+.45*spot);
      diffuseColor.rgb*=vec3(1.)+salt+vec3(.039,-.047,-.132)*(rust-.35);
      diffuseColor.rgb*=1.-vec3(.19,.174,.135)*(1.-smoothstep(.19,.71,curb+.08*smear.y));
    }
  #elif defined(ALBUM)
    // Traffic polishes a cool aggregate through the warmer dust film.
    diffuseColor.rgb*=1.+(vec3(-.063,.014,.082)*worn+vec3(.062,-.038,-.119)*verge)*(1.-mark);
  #endif
`

/** The two active lanes share the sampled Manhattan survey. Only the
 * finish changes. Keep the wear marks, stops, drainage and signs in place. */
function carriage(w:World,lens:Lens){
  const {site}=w
  street(site)
  const soil=w.setting.ground[0]
  const winter=soil==='snow'||soil==='ice'
  for(const name of ['Avenue grade','Boarding pavement']){
    const mesh=site.root.getObjectByName(name) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    const path=name==='Boarding pavement'
    mesh.layers.set(0)
    const m=mesh.material
    const compile=m.onBeforeCompile
    m.customProgramCacheKey=()=>`night-album-grade-4-${path}-${winter}`
    m.onBeforeCompile=(s,r)=>{
      compile.call(m,s,r)
      Object.assign(s.uniforms,lens)
      if(path)Object.assign(s.uniforms,w.stallCast,{winterStop:w.brush.winterStop,nearby:w.brush.nearby,radiance:w.brush.radiance})
      // Limit the variant to this visit's own material. The earlier
      // five destinations retain their original street shader programs.
      s.fragmentShader=s.fragmentShader
        .replace('#define TIDE',winter?'#define ALPINE':'#define ALBUM')
        .replace('void main() {',(path&&winter?footsteps+snowLane:'')+silver+(path?bounce:'')+/*glsl*/`
          #ifdef PATHWAY
            uniform vec4 castFoot[2];
            uniform float castWeight;
          #endif
          void main() {
        `)
        .replace('#include <normal_fragment_begin>',weathering+'\n#include <normal_fragment_begin>')
        .replace('#include <opaque_fragment>',/*glsl*/`
          vec3 lookout=asphalt;
          #ifdef PATHWAY
            lookout.y-=.284;
          #endif
          vec2 puddles=vec2(aggregate.g-.5,.59*smear.x+.41*aggregate.b-.5)*vec2(.007,.039);
          float wetFilm=drenched*(.24+.76*flood)*(.083+fresco*.397);
          vec3 glimmer=reflection(lookout,puddles,skyline*.57);
          outgoingLight=mix(outgoingLight,glimmer,wetFilm);
          #ifdef PATHWAY
            outgoingLight+=diffuseColor.rgb*lamplight(asphalt,vec3(.0,1.,.0))*(1.-side);
            #ifdef ALPINE
              // Sunlit ice at walking distance, fixed in the pavement.
              float speck=smoothstep(.902,.986,aggregate.a)*smoothstep(.69,.89,flake.a);
              outgoingLight+=speck*(.16+.391*fresco)*rime*vec3(.767,.89,1.);
            #endif
            if(castWeight>.0){
              vec2 a=max(vec2(.0),abs(pos-castFoot[0].xy)-castFoot[0].zw);
              vec2 b=max(vec2(.0),abs(pos-castFoot[1].xy)-castFoot[1].zw);
              float k=min(dot(a,a),dot(b,b));
              float shadow=.32*(1.-smoothstep(.0,.058,k))+.24*(1.-smoothstep(.0,.581,k));
              outgoingLight*=1.-vec3(.99,.91,.81)*shadow*castWeight*(1.-side);
            }
          #endif
          #include <opaque_fragment>
        `)
    }
  }
}

function surface(w:World,lens:Lens){
  const [soil,a,b]=w.setting.ground
  const kind=['sod','sea','river','basalt','sand','snow','ice','garden','paving','yard','reed','desert','moor'].indexOf(soil)
  const m=new T.MeshLambertMaterial({side:T.DoubleSide})
  m.customProgramCacheKey=()=>'night-album-soil-4'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,w.brush,lens,{
      stain:{value:new T.Color(a)},fibre:{value:new T.Color(b)},nature:{value:kind},
    })
    const vary='varying vec3 where; varying float bank;\n'
    s.vertexShader=vary+/*glsl*/`
      attribute float shoulder;
      uniform int nature;
      uniform float seconds,breeze;
    `+s.vertexShader.replace('#include <begin_vertex>',/*glsl*/`
      #include <begin_vertex>
      bank=shoulder;
      if(nature==1||nature==2||nature==10){
        float ripple=sin(position.x*.46+position.z*.32+seconds*.96)
             +.61*cos(position.z*.92-position.x*.53+seconds*1.31);
        transformed.y+=ripple*breeze*min(1.,bank*.46)*(nature==1?.113:.041);
      }
      where=transformed;
    `)
    s.fragmentShader=bounce+silver+snowLane+vary+/*glsl*/`
      uniform sampler2D field;
      uniform vec3 stain,fibre,solar,accent,glowTint,skyline,highSky;
      uniform float seconds,dark,passage,breeze,pressure,storm,shine;
      uniform int nature;
    `+s.fragmentShader.replace('#include <color_fragment>',/*glsl*/`
      vec2 p=where.xz;
      vec4 clump=texture2D(field,p*.013);
      vec4 peat=texture2D(field,p*.057+clump.rg*.128);
      vec4 seed=texture2D(field,p*.428+peat.rg*.071);
      vec4 spot=texture2D(field,p*1.71);
      float edge=smoothstep(.15,2.76,bank);
      float cover=dot(peat,vec4(.43,.294,.176,.1));
      float blend=.34*clump.r+.47*cover+.19*seed.r;
      float blade=dot(seed,vec4(.16,.39,.31,.14));
      float grit=dot(spot,vec4(.19,.31,.27,.23));
      bool water=nature==1||nature==2||nature==10;
      bool ice=nature==6;
      float t=seconds+1.72*(breeze-1.);
      vec2 slope=vec2(.0);
      float froth=0.;
      float polished=.04;
      vec3 ink=mix(stain,fibre,smoothstep(.24,.81,blend));
      if(water||ice){
        float roll=ice?0.:t;
        vec2 sampleAt=p*vec2(.081,.181)+clump.gb*.123;
        vec4 small=texture2D(field,sampleAt+roll*vec2(.016,-.019));
        vec4 large=texture2D(field,sampleAt.yx*.41+roll*vec2(.013,.011));
        float intensity=nature==1?.101:nature==2?.054:nature==10?.029:.009;
        slope=(small.rg+.79*large.gb-.895)*intensity;
        slope+=.14*intensity*vec2(cos(p.y*.771+t*1.19),cos(p.x*.881+t*.97));
        polished=ice?.68:nature==10?.81:.93;
        // The shelf at the waterline stays translucent as the bank drops.
        float shallow=1.-smoothstep(.16,2.73,bank+.68*(cover-.5));
        ink=mix(ink,fibre,shallow*.36);
        polished*=1.-shallow*.23;
        froth=(1.-smoothstep(.05,1.89,bank-1.26*large.g))*
          smoothstep(.31,.76,small.g*.61+large.r*.39);
        if(ice){
          float vein=abs(.536-dot(large.xyz,vec3(.52,.31,.17)));
          float split=1.-smoothstep(.0,.022+min(.18,fwidth(vein)*1.17),vein);
          ink=mix(ink,stain*.21,split*.87);
          froth+=.46*split+.63*smoothstep(.61,.77,cover);
        }
      }else if(nature==8||nature==9){
        vec2 sz=nature==8?vec2(1.42,.872):vec2(3.11,5.62);
        vec2 tile=p/sz;
        tile.x+=.5*mod(floor(tile.y),2.);
        vec2 joint=(.5-abs(fract(tile)-.5))*sz;
        float px=max(.002,length(fwidth(p)));
        float seam=1.-smoothstep(.007,.019+px*.57,min(joint.x,joint.y));
        float flag=fract(dot(floor(tile),vec2(.4137,.6181)));
        ink*=.89+.23*grit+(.151*(flag-.5)-.58*seam)*(1.-smoothstep(.09,.34,px));
        slope=(seed.gb+.64*spot.gr-.82)*.036;
        polished=storm*(.09+.264*smoothstep(.37,.73,blend));
      }else if(nature==3||nature==4||nature==11){
        float strata=fract(clump.x*12.+.232*peat.g+.13*seed.g);
        ink*=.91+.21*strata;
        slope=(peat.gr-.5)*.17;
      }else if(nature==5){
        ink*=.91+.27*cover+.11*blade;
        ink=rakePath(ink,p,seed.rg);
        polished=.089;
        slope=(seed.rg-.5)*.041;
      }else{
        vec4 grass=texture2D(field,vec2(p.x*.96,p.y*.43)+clump.rg*.022);
        float meadow=.17*grass.r+.28*grass.g+.19*grass.b+.36*blade;
        // High grass catches a dry ochre tip. The hollows stay cool.
        ink*=.646+.77*meadow+vec3(.324,.038,-.238)*(cover-.5);
        slope=(grass.br-.5)*.091;
      }
      diffuseColor.rgb=ink*(.59+.38*blade+.37*grit)*(.659+.341*edge);
    `).replace('#include <normal_fragment_maps>',/*glsl*/`
      normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
    `).replace('#include <opaque_fragment>',/*glsl*/`
      vec3 ray=normalize(where-cameraPosition);
      vec3 up=normalize(vec3(slope.x,1.,slope.y));
      vec3 dir=reflect(ray,up);
      float sunlight=clamp(dot(dir,solar),0.,1.);
      float fresnel=pow(clamp(1.+dot(ray,up),0.,1.),3.);
      vec3 background=mix(skyline,highSky,clamp(dir.y*2.7,0.,1.));
      vec3 mirror=reflection(where,slope*vec2(.389,.662),background);
      outgoingLight+=diffuseColor.rgb*lamplight(where,up);
      vec3 surface=mix(outgoingLight,mirror,polished*(.291+.617*fresnel));
      float grain=.64+.81*grit;
      surface+=glowTint*polished*grain*(.271*pow(sunlight,41.)+1.31*pow(sunlight,324.));
      surface+=glowTint*(.36-.19*dark)*froth;
      outgoingLight=surface;
      #include <opaque_fragment>
    `)
  }
  return m
}

/** Fields and water occupy openings in the paving mesh. The cross
 * streets are real bridges, even where there is no bus turn. */
function inlets(w:World){
  const [soil]=w.setting.ground
  const wet=water(soil)
  const gap=drop(soil)
  const vertices:number[]=[],indices:number[]=[],bank:number[]=[]
  const edge=shore('tide')
  function tile(a:number,b:number,left:number,right:number,steps:number,rows:number,
    coast:'inside'|'west'|'east'|'open'='inside'){
    const first=vertices.length/3
    const wide=right-left
    const span=b-a
    for(let j=0;j<=rows;j++){
      const z=a+span*j/rows
      const height=elevation(z)+.17-gap
      for(let i=0;i<=steps;i++){
        const k=i/steps
        const x=coast==='west'?right-wide*k*k:coast==='east'?left+wide*k*k:left+wide*k
        const border=coast==='inside'?Math.min(x-left,right-x,z-a,b-z):coast==='west'?right-x:coast==='east'?x-left:0
        vertices.push(x,height,z)
        bank.push(border)
        if(i===steps||j===rows)continue
        const v=first+j*(steps+1)+i
        indices.push(v,v+steps+1,v+1,v+1,v+steps+1,v+steps+2)
      }
    }
  }
  for(const {n,s,a,b} of blocks()){
    tile(n,s,-1390,edge.left,wet?17:1,wet?7:1,'west')
    tile(n,s,edge.right,1550,wet?16:1,wet?7:1,'east')
    for(const [l,r] of channels)tile(a+slip,b-slip,l,r,wet?13:4,wet?6:4)
  }
  tile(latitude(97)-1390,latitude(97),-1390,1550,1,1,'open')
  tile(latitude(57),latitude(57)+1390,-1390,1550,1,1,'open')
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('shoulder',new T.Float32BufferAttribute(bank,1))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function ground(w:World){
  const {site,setting:s}=w
  const [soil]=s.ground
  const wet=water(soil)||soil==='ice'
  const lens=film(site,(normal,centre,camera)=>{
    if(w.film?.local?.(normal,centre,camera))return true
    if(site.u.cloud.value>.81||(!wet&&site.u.storm.value<.24))return false
    const {x,z}=site.focus
    centre.set(x,elevation(z)+(wet?.17-drop(soil):.02),z)
    normal.set(0,1,(elevation(z-3)-elevation(z+3))/6).normalize()
    return true
  })
  w.film={lens}
  carriage(w,lens)
  const mesh=new T.Mesh(inlets(w),surface(w,lens))
  mesh.name='Land · '+soil
  mesh.receiveShadow=true
  site.root.add(mesh)
}
