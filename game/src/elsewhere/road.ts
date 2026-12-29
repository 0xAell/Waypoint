import * as T from 'three'
import {lampSpread} from '../core/pigment'
import {elevation} from '../manhattan/line'
import {film,reflect,silver} from './film'
import {boardwalk} from './deck'
import {waveField} from './water'
import {raindrops} from './raindrops'
import {drainage} from './drainage'
import {footsteps} from './footsteps'
import type {Site} from './site'
import {carriageway,pavement} from './surface'

const header=/*glsl*/`
  varying vec3 asphalt;
  varying vec4 guide;
  varying float span;
  uniform sampler2D field;
  uniform float dark,storm,seconds;
  uniform vec3 skyline;
  float stripe(float d,float radius,float aa){
    return 1.-smoothstep(radius-aa*.57,radius+aa*.57,abs(d));
  }
  float periodic(float x,float period){
    return abs(mod(x+period*.5,period)-period*.5);
  }
  // One joint between staggered bricks or cast-metal plates. Round
  // the corner and fade the gap when it is narrower than a pixel.
  float joints(vec2 p,vec2 size,float stagger,float g){
    vec2 cell=p/size;
    cell.x+=mod(floor(cell.y),2.)*stagger;
    vec2 d=(.5-abs(fract(cell)-.5))*size;
    float f=max(.003,length(fwidth(p)));
    float seam=1.-smoothstep(g,g+f,min(d.x,d.y));
    return seam*(1.-smoothstep(g,g*9.,f));
  }
`

const paint=/*glsl*/`
  vec2 pos=asphalt.xz;
  #ifdef PATHWAY
    vec3 facing=normalize(cross(dFdx(asphalt),dFdy(asphalt)));
    float side=1.-smoothstep(.69,.96,abs(facing.y));
    vec2 wall=vec2(pos.x+pos.y,asphalt.y);
    pos=mix(pos,wall,side);
  #endif
  vec4 aggregate=texture2D(field,pos*.497);
  vec4 smear=texture2D(field,pos*vec2(.14,.0271));
  vec4 puddle=texture2D(field,pos*vec2(.042,.053));
  float spot=dot(puddle,vec4(.55,.31,.12,.02));
  float grit=dot(aggregate,vec4(.09,.14,.31,.46));
  float pebbles=1.+.67*(grit-.5)+.18*(spot-.5);
  float flood=smoothstep(.26,.77,spot+.17*(grit-.5));
  float drenched=storm*.91;
  float joint=0.;
  float spec=.82;
  float spill=0.;
  vec3 tone=vec3(.079,.081,.087);
  #if defined(PATHWAY)
    float curb=min(abs(abs(asphalt.x-.9)-7.),abs(abs(asphalt.x-155.7)-8.));
    float px=max(.004,length(fwidth(pos)));
    vec2 slab=pos;
    joint=joints(slab,vec2(.98,1.36),.5,.008);
    tone=vec3(.35,.321,.29);
    #if defined(ALPINE)
      float slush=.46*spot+.18*grit+.2*aggregate.x+.16*smear.x;
      float parallel=curb+.19*(smear.y-.5)+.08*(aggregate.y-.5);
      float shovel=1.-smoothstep(.28,.46,abs(parallel-1.67));
      float plough=.28*smear.y+.17*aggregate.x+.49*slush-.184*shovel;
      float path=packing(curb,asphalt.z,aggregate.y,spot,px)*(1.-side);
      float low=smoothstep(.03,.94,curb);
      float powder=smoothstep(.22,.69,plough+.14*low);
      tone=mix(vec3(.29,.347,.398),vec3(.84,.94,1.),powder);
      joint*=.38*(1.-powder);
      float salt=smoothstep(.61,.86,.44*aggregate.b+.35*grit+.21*smear.x);
      tone*=1.-vec3(.68,.51,.36)*path-.22*salt;
      tone*=1.-.094*shovel;
      pebbles=mix(pebbles,1.,.53);
      drenched=.08+.17*shovel;
    #elif defined(FUTURE)
      // Weathered ceramics, a knurled warning strip beside the curb
      // and a second band carrying the wayfinding lights to each lift.
      float lane=(1.-side)*(1.-smoothstep(6.79,7.21,curb));
      float narrow=stripe(curb-.773,.387,px);
      float guideLine=stripe(curb-3.79,.313,px);
      float warm=stripe(abs(curb-3.79)-.339,.036,px);
      float returnEdge=stripe(curb-1.176,.026,px);
      float dimples=length(vec2(periodic(curb-.779,.141),periodic(pos.y,.149)));
      float grip=stripe(dimples,.024,px)*(1.-smoothstep(.014,.099,px));
      float blade=stripe(curb-3.79,.034,px);
      float dotPath=stripe(periodic(pos.y,1.866),.283,px);
      float seam=max(guideLine,narrow);
      vec2 unit=vec2(1.17,1.917);
      float edgeSeen=step(1.2,curb)*step(curb,3.47);
      joint=joints(slab,unit,.5,.012)*(1.-.51*seam);
      vec2 block=floor(slab/unit);
      float tile=fract(dot(block,vec2(.7117,.72354)));
      float area=mix(.97,.889+.189*tile,edgeSeen);
      vec3 fine=vec3(.438,.476,.456)*area;
      vec3 pale=vec3(.271,.313,.321)*(.91+.23*spot+.126*grit);
      vec3 setts=vec3(.201,.239,.272)*(.938+.424*grip-.169*smear.x);
      vec3 metal=vec3(.648,.333,.118)*(.951+.283*grit);
      vec3 band=mix(pale,fine,smoothstep(.25,1.37,curb));
      band=mix(band,setts,narrow);
      band=mix(band,vec3(.107,.235,.247),guideLine);
      band=mix(band,metal,max(warm,returnEdge));
      spill=blade*lane*(.136+.461*dotPath);
      tone=mix(fine,band,lane);
      spec-=.39*lane*max(max(warm,returnEdge),guideLine*.73);
    #elif defined(EMBER)
      joint=joints(slab,vec2(1.25,1.42),0.,.007)*.68;
      tone=mix(vec3(.184,.099,.077),vec3(.53,.239,.085),smoothstep(.18,.74,spot));
      drenched=0.;
    #elif defined(TIDE)
      ${boardwalk}
    #endif
    float edge=stripe(curb,.282,px);
    float cap=stripe(curb,.013,px);
    float sill=stripe(curb-.275,.009,px);
    float gap=stripe(periodic(asphalt.z,1.74),.006,px);
    float foot=1.-smoothstep(.022,.131,guide.x+.013*(grit-.5));
    float face=side*smoothstep(-.069,.0,guide.x);
    vec3 stone=tone*.64+vec3(.084+.036*grit);
    stone*=1.-.49*gap-.36*sill+.27*cap;
    tone*=1.-joint*.48;
    tone=mix(tone,stone,edge*(1.-side)+face);
    tone*=1.-face*foot*.71;
    drenched*=1.-side;

  #else
    vec2 px=max(fwidth(pos),vec2(.004));
    float dir=guide.x;
    float hw=guide.z;
    float dist=dir*(guide.w-pos.y);
    float side=hw+dir*(pos.x-guide.y);
    float edge=min(side,2.*hw-side);
    float offset=periodic(side-1.92+.031*(smear.x-.51),3.46);
    float worn=1.-smoothstep(.08,.52,abs(offset-.94));
    float rut=1.-smoothstep(.025,.17,abs(offset-.938)+.032*(aggregate.x-.49));
    float verge=1.-smoothstep(.11,.74,edge+.16*(smear.y-.5));
    float fade=1.-smoothstep(.11,.65,px.x);
    float approach=stripe(dist-4.55,.215,px.y);
    float crosswalk=stripe(min(dist,span-dist)-2.05,1.39,px.y);
    float zebra=stripe(periodic(side-.59,1.13),.265,px.x)*crosswalk;
    float solid=stripe(side-3.675,.07,px.x);
    float dash=stripe(periodic(dist-6.,9.72),1.42,px.y);
    float lanes=stripe(side-7.16,.073,px.x)+stripe(side-10.61,.073,px.x);
    float mark=max(approach,max(zebra,solid+dash*lanes))*fade;
    float middle=stripe(periodic(side-1.92,3.46),1.65,px.x);
    if(abs(dir)<.5){
      worn=0.; rut=0.; verge=0.;
      float roadEdge=min(abs(abs(pos.x-.9)-7.-2.03),abs(abs(pos.x-155.7)-8.-2.03));
      float stripes=stripe(periodic(pos.y-guide.y+hw-.62,1.07),.265,px.y);
      mark=stripe(roadEdge,1.315,px.x)*stripes*step(-6.1,pos.x);
    }
    float glaze=smear.x*.41+smear.y*.31+grit*.28;
    vec3 dye=vec3(.83,.804,.692);
    tone*=.88+.21*glaze-.22*worn-.08*rut-.24*verge;
    #if defined(PAST)
      joint=joints(pos,vec2(.334,.182),.5,.006);
      tone=mix(vec3(.097,.081,.072),vec3(.184,.16,.14),glaze)*(.86-.14*worn+.17*grit);
      tone*=1.-joint*.56;
      if(dir<0.){
        float flange=abs(abs(side-5.37)-.714);
        float rail=stripe(flange,.043,px.x)*fade;
        tone*=1.-.56*stripe(flange,.108,px.x)*fade;
        tone=mix(tone,vec3(.214,.198,.179),rail);
        spec-=.51*rail;
      }
      mark*=mix(.5,.86,step(.44,glaze));
    #elif defined(ALPINE)
      float frost=glaze*.49+spot*.45+.15*grit+.36*verge-.18*worn-.14*rut;
      float powder=smoothstep(.56,.85,frost+.08*(1.-middle));
      drenched=mix(.74,.14,powder);
      vec3 snow=mix(vec3(.26,.32,.375),vec3(.73,.81,.93),smoothstep(.48,.88,frost));
      tone=mix(tone,snow*.85,powder);
      mark*=1.-.84*powder*(1.-approach);
    #elif defined(FUTURE)
      drenched=.57+.36*storm;
      joint=joints(pos,vec2(3.46,5.12),0.,.014);
      tone=mix(vec3(.058,.09,.114),vec3(.106,.146,.19),glaze)*(.94-.13*worn-.46*joint);
      float ribbon=stripe(edge-.368,.058,px.x)*fade;
      float tab=stripe(periodic(dist,3.81),.215,px.y);
      spill=(ribbon*(.22+.84*tab)+solid*.19)*abs(dir);
      dye=mix(dye,vec3(.178,.867,.927),solid);
      pebbles=mix(1.,pebbles,.36);
    #elif defined(EMBER)
      joint=joints(pos,vec2(3.46,4.24),0.,.013);
      float dust=smoothstep(.08,.89,.3*glaze+.7*spot+.25*verge-.16*worn-.28*rut);
      tone=mix(vec3(.058,.05,.063),vec3(.374,.116,.052),dust);
      tone*=1.-joint*.48;
      dye=mix(dye,vec3(1.,.58,.09),solid);
      drenched=0.;
    #elif defined(TIDE)
      joint=joints(pos,vec2(1.73,3.84),0.,.012);
      tone=mix(vec3(.054,.065,.081),vec3(.113,.154,.151),glaze);
      tone*=1.-joint*.51-.17*worn;
      dye=mix(dye,vec3(.991,.583,.102),solid);
      float tick=stripe(periodic(dist,4.37),.49,px.y)*stripe(edge-.31,.089,px.x);
      spill=tick*abs(dir);
      drenched=.67+.32*storm;
    #endif
    float wear=smoothstep(.14,.47,glaze*.4+grit*.39+spot*.21);
    tone=mix(tone,dye,min(1.,mark)*(.67+.29*wear));
    if(abs(dir)>.5){
      tone*=.64+.36*smoothstep(.0,.117,edge+.021*(grit-.5));
      drains(vec2(side,dist),edge,span,max(px.x,px.y),glaze,tone,spec,spill);
    }
  #endif
  vec3 ripple=vec3(0.);
  #ifdef ROAD_FILM
    float gathered=smoothstep(.413,.574,spot+.11*(smear.y-.5)+.083*joint);
    flood=mix(flood,gathered,.69*storm);
    ripple=raindrop(pos,flood);
    #ifdef PATHWAY
      ripple*=1.-side;
    #endif
    spec-=storm*.061*flood;
    tone*=1.-storm*.144*flood;
  #endif
  spec*=1.-drenched*(.32+.33*flood);
  diffuseColor.rgb=tone*pebbles*(1.-.23*drenched);
  totalEmissiveRadiance+=spill*vec3(.047,.89,1.08)*(.58+.72*dark);
`

const glisten=/*glsl*/`
  float peak=max(max(totalSpecular.x,totalSpecular.y),totalSpecular.z);
  outgoingLight-=totalSpecular*(1.-1./(1.+3.2*peak));
  vec3 ray=normalize(asphalt-cameraPosition);
  float fresco=pow(max(0.,1.+ray.y),4.);
  float amount=(.027+.22*fresco)*(.19+.81*flood)*drenched;
  vec3 glint=skyline*.66;
  #ifdef ROAD_FILM
    vec2 uv=vec2(aggregate.y-.5,puddle.x+smear.y-1.)*vec2(.006,.036);
    uv+=ripple.xy*vec2(.14,.22);
    vec3 plane=asphalt;
    #ifdef PATHWAY
      // The sidewalk stands fifteen centimetres above the street.
      plane.y-=.3;
      amount*=1.17;
    #else
      amount*=1.46;
    #endif
    glint=reflection(plane,uv,glint);
    outgoingLight+=ripple.z*skyline*.78;
  #endif
  outgoingLight=mix(outgoingLight,glint,amount);
`

function roadImage(site:Site){
  if(site.place!=='future'&&(site.place!=='past'||site.mode!==1))return
  return film(site,(normal,center)=>{
    const {x,y,z}=site.focus
    center.set(x,y+.02,z)
    normal.set(0,1,(elevation(z-4)-elevation(z+4))*.125).normalize()
    return true
  })
}

function material(site:Site,path:boolean,mirror?:ReturnType<typeof film>){
  const m=new T.MeshStandardMaterial()
  const glaze=!!mirror
  const defs='#define '+site.place.toUpperCase()+'\n'+(path?'#define PATHWAY\n':'')+(glaze?'#define ROAD_FILM\n':'')
  m.customProgramCacheKey=()=>'elsewhere-street-'+defs
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,site.u,mirror)
    const varying='varying vec3 asphalt; varying vec4 guide; varying float span;\n'
    const attributes=path?'attribute float rise;\n':'attribute vec4 road; attribute float runLength;\n'
    shader.vertexShader=attributes+varying+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      asphalt=(modelMatrix*vec4(transformed,1.)).xyz;
      ${path?'guide=vec4(rise,0.,0.,0.); span=0.;':'guide=road; span=runLength;'}
    `)
    const wake=path&&site.place==='tide'?waveField:''
    shader.fragmentShader=defs+(glaze?silver:'')+header+wake+raindrops+(path?(site.place==='alpine'?footsteps:''):drainage)+shader.fragmentShader
      .replace('#include <lights_pars_begin>',lampSpread(83))
      .replace('#include <color_fragment>',paint)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(spec,.16,.96);')
      .replace('#include <normal_fragment_maps>',`
        vec2 bump=(aggregate.zw-.5)*.073+(smear.zw-.5)*.018+ripple.xy;
        normal=normalize(normal+mat3(viewMatrix)*vec3(bump.x,0.,bump.y));
      `)
      .replace('#include <opaque_fragment>',glisten+'\n#include <opaque_fragment>')
  }
  return m
}

export function street(site:Site){
  const mirror=roadImage(site)
  const road=new T.Mesh(carriageway(site.place),material(site,false,mirror))
  road.name='Avenue grade'
  const curb=new T.Mesh(pavement(site.place),material(site,true,site.mode===1?mirror:undefined))
  curb.name='Boarding pavement'
  curb.receiveShadow=road.receiveShadow=true
  if(site.place==='tide')reflect(curb)
  site.root.add(road,curb)
  return mirror
}
