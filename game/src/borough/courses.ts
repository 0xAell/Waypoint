import * as T from 'three'
import {painted} from '../core/pigment'
import {brickwork,head} from './sash'

// Every building keeps its original wall meshes and low-resolution atlas.
// Near a wall, resolve the mortar and the recess between the street edge
// and a wooden sash. Work in metres so the paint and joints have the same
// scale on a short side wall and a long run of windows.
const tools=`
  uniform vec4 bodyColour[16];
  uniform float dusk;
  flat varying vec4 span;
  flat varying float design;
  flat varying float address;
  centroid varying vec2 repeatUv;
  centroid varying vec3 place;

  float mottle(vec2 p){
    vec3 h=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  float cover(float width,float d,float pixel){
    return 1.-smoothstep(width-pixel,width+pixel,d);
  }
  float boxMask(vec2 p,vec2 extent,float pixel){
    vec2 d=abs(p)-extent;
    return cover(0.,max(d.x,d.y),pixel);
  }
  float darker(float phase,float pixel){
    return smoothstep(-pixel,pixel,phase);
  }
  float decision(float key,float salt){
    return mottle(vec2(key*27.37+salt,salt+.631));
  }

  // Stretcher bond. Tilt the normal towards the cut in the mortar. Vary
  // fire colour between adjacent bricks, and make stone courses wider.
  vec3 bond(vec2 p,vec4 ink,float salt,float pixel,out vec2 bevel){
    float brick=ink.w;
    vec2 pitch=mix(vec2(.768,.334),vec2(.217,.076),brick);
    vec2 grid=p/pitch;
    grid.x+=mod(floor(grid.y),2.)*.5;
    vec2 block=floor(grid);
    float kiln=mottle(block+vec2(21.821,13.033))-.5;
    float burn=mottle(block.yx+vec2(4.251,91.29))-.5;
    vec2 local=fract(grid)-.5;
    vec2 edge=(.5-abs(local))*pitch;
    float low=min(edge.x,edge.y);
    float width=.0048-.0012*brick;
    float peak=width+.006+.0006*burn;
    float crack=cover(width,low,pixel);
    float arc=cover(peak,low,pixel)-crack;
    float fade=1.-smoothstep(.011,.049,pixel);
    bevel=(edge.x<edge.y?vec2(sign(local.x),0.):vec2(0.,sign(local.y)))*arc*.51*fade;
    vec3 tint=ink.rgb*(1.+kiln*(.132+.211*brick)+salt*.274);
    // Hotter bricks go russet. Lighter blocks pick up a trace of slate.
    tint*=1.+burn*mix(vec3(.041,.086,.167),vec3(.19,.102,.043),brick);
    vec3 line=mix(ink.rgb*.51,vec3(.239,.199,.158),brick)*(.841+.36*salt);
    // Sun catches the top arris. The mortar underneath keeps a cooler lip.
    float top=edge.y<=edge.x?sign(local.y):0.;
    vec3 joint=mix(tint,line,crack)*(.991-(.188-.123*top)*arc);
    return mix(tint,joint,fade);
  }

  // Behind the glass a ray meets a wall, floor or ceiling. Shallow
  // partitions slide past wall art and a rail as the viewer walks.
  vec3 alcove(vec2 q,vec2 ray,vec2 gap,float seed,float pixel){
    vec2 room=gap+vec2(.563,.647);
    vec2 along=(room+sign(ray)*q)/max(abs(ray),vec2(.0001));
    float back=2.318+seed*1.139;
    float depth=min(back,min(along.x,along.y));
    vec2 p=q-ray*depth;
    float soft=pixel*(2.+depth*2.3);
    vec3 paper=mix(vec3(.424,.287,.181),vec3(.856,.683,.445),seed);
    vec3 shade;
    if(depth==along.y){
      float boards=.61+.096*cos(p.x*19.)+.072*cos(depth*3.);
      shade=p.y>0.?vec3(.621,.476,.343):paper*boards*.55;
    }else{
      if(depth==along.x)p.x=(depth-back*.5)*sign(p.x);
      shade=paper*(depth==along.x?.582:.87);
      shade*=.683+.317*smoothstep(.014,.491,room.y-abs(p.y));
      shade*=.59+.41*smoothstep(-.56,-.514,p.y);
      shade=mix(shade,vec3(.195,.134,.081),cover(.021,abs(p.y+.529),soft));
      if(depth==back){
        vec2 portrait=p-vec2(seed-.5,.217);
        shade=mix(shade,vec3(.114,.074,.039),boxMask(portrait,vec2(.446,.376),soft));
        shade=mix(shade,vec3(.641,.546,.363),boxMask(portrait,vec2(.406,.333),soft));
        shade=mix(shade,mix(vec3(.147,.303,.243),vec3(.566,.292,.151),seed),
          boxMask(portrait,vec2(.321,.258),soft));
      }
    }
    float side=seed>.45?1.:-1.;
    if(depth>1.54&&decision(seed,17.9)>.748){
      vec2 shelves=q-ray*1.54-vec2(.49*side,-.47);
      float body=boxMask(shelves,vec2(.614,1.021),soft);
      vec2 v=shelves*vec2(13.,3.);
      float timber=cover(.052,abs(fract(v.y)-.906),soft*2.);
      float book=mottle(floor(v)+seed*3.14);
      float row=boxMask(shelves,vec2(.574,.973),soft)*(1.-timber)*cover(.634+.21*book,fract(v.y),soft);
      vec3 spines=mix(vec3(.071,.135,.071+seed*.193),vec3(.51,.113+seed*.13,.073),book);
      shade=mix(shade,mix(vec3(.153,.069,.033),spines,row),body);
    }
    vec2 light=q-ray*.861;
    float style=decision(seed,6.37);
    if(style>.65&&depth>.861){
      float lamp=light.x+.526*side;
      float stalk=boxMask(vec2(lamp,light.y+.878),vec2(.014,.817),pixel*2.);
      float cone=boxMask(vec2(lamp,light.y+.071),vec2(.201-light.y*.197,.152),pixel*2.);
      shade=mix(shade,vec3(.091,.057,.037),stalk);
      shade=mix(shade,vec3(1.65,1.093,.632),cone);
    }else if(style<.32&&depth>.861){
      float lamp=light.x+seed*.392-.152;
      float cord=boxMask(vec2(lamp,light.y-1.219),vec2(.009,.53),pixel);
      float orb=cover(.187,length(vec2(lamp,light.y-.673)),pixel*1.5);
      shade=mix(shade,vec3(.092,.05,.037),cord);
      shade=mix(shade,vec3(1.74,1.37,.918),orb);
    }
    return shade;
  }

  // Roller blinds and split curtains hang a little behind the window.
  vec3 treatment(vec3 room,vec2 q,vec2 ray,vec2 gap,float seed,float pixel){
    vec2 sheet=q-ray*.126;
    vec2 ratio=sheet/gap;
    float blind=decision(seed,39.77);
    float openness=smoothstep(.14,.634,blind);
    float bottom=gap.y*(1.01-openness*(.526+.932*seed));
    float pleat=1.-smoothstep(.015,.041,pixel);
    float row=fract((sheet.y-bottom)/.0465);
    float rib=1.-.465*pleat*cover(.12,abs(row-.21),pixel/.0465);
    vec3 shade=mix(vec3(.698,.581,.452),vec3(.416,.373,.297),seed)*rib;
    room=mix(room,shade,darker(sheet.y-bottom,pixel));
    room=mix(room,shade*.38,cover(.012,abs(sheet.y-bottom),pixel));
    float edge=.86-.147*seed+.05*sin(ratio.y*2.811);
    float light=.76+pleat*(.194*sin(sheet.x*48.7)+.097*sin(sheet.x*83.704));
    vec3 fabric=mix(vec3(.337,.124,.069),vec3(.828,.614,.429),blind);
    fabric=mix(fabric,vec3(.105,.209,.191),step(.763,seed)*.81);
    return mix(room,fabric*light,darker((abs(ratio.x)-edge)*gap.x,pixel)*step(.267,seed));
  }

  // The city reflection is softer than the rail. At grazing angles the
  // reflected sky and opposite roofline mask the deeper interior.
  vec3 reflection(vec2 p,vec2 slope,float normalCos,float pixel){
    vec2 q=p-slope*16.4;
    float level=12.+31.*mottle(vec2(floor(q.x*.068),9.481));
    float sky=smoothstep(level-.734,level+.81,q.y);
    float ground=1.-smoothstep(-1.613,2.143,q.y);
    vec2 cell=fract(q/vec2(2.965,3.35))-.5;
    float windows=boxMask(cell,vec2(.268,.31),min(.295,.062+pixel*5.));
    vec3 tower=mix(vec3(.157,.151,.142),vec3(.031,.067,.114),windows);
    vec3 haze=vec3(.322,.467,.624)*(.824+.176*exp(-abs(q.y)*.02));
    vec3 shine=mix(mix(tower,haze,sky),vec3(.075,.078,.083),ground);
    float rim=1.-normalCos;
    return shine*(.136+.621*rim*rim)*mix(1.,.132,dusk);
  }

  vec3 pane(vec2 local,vec2 gap,vec2 ray,vec2 p,float warm,float wide,float pixel,
            float normalCos,vec3 edging,float grain,out vec2 incline,out vec3 lit){
    // Subtract the lateral distance travelled by a ray from the granite
    // reveal to the painted wood jamb, 14 cm behind the wall.
    float seed=decision(warm,24.82);
    vec2 q=local-ray*.14;
    vec2 border=gap-abs(q);
    vec2 nearWall=gap-abs(local);
    float band=min(border.x,border.y);
    float depth=min(nearWall.x,nearWall.y);
    incline=vec2(0.);
    lit=vec3(0.);
    float side=q.y>0.?.387:.912;
    vec3 jamb=edging*(border.x<border.y?.614:side)*(.631+.31*smoothstep(-.08,0.,-depth));
    if(band<-pixel)return jamb;
    float rail=abs(q.x);
    if(wide>.5)rail=min(rail,abs(abs(q.x)-gap.x*.5)*1.276);
    float crossing=abs(q.y-.024);
    float joint=min(band-.069,min(rail-.023,crossing-.036));
    float trim=cover(0.,joint,pixel);
    vec3 wood=mix(vec3(.049,.087,.093),vec3(.491,.415,.324),step(.491,seed));
    wood*=1.+grain*.188;
    float bead=cover(.007,abs(joint+.01),pixel);
    wood=mix(wood,wood*1.63,bead);
    vec2 profile=rail<crossing?vec2(sign(q.x),0.):vec2(0.,sign(q.y));
    if(band<.107)profile=border.x<border.y?vec2(-sign(q.x),0.):vec2(0.,-sign(q.y));
    incline=profile*bead*.47;
    if(joint<-pixel)return mix(wood,jamb,cover(0.,band,pixel));
    vec3 interior=treatment(alcove(q,ray,gap,seed,pixel),q,ray,gap,seed,pixel);
    float lamp=step(.64,warm);
    float falloff=.285+.715*smoothstep(.002,.131,band);
    falloff*=.581+.419*smoothstep(.004,.046,joint);
    vec3 window=mix(vec3(.071,.123,.199),vec3(.486,.387,.207),lamp)*interior*falloff;
    // Diffuse light reaches the upper wall but pools near the lamp. At
    // grazing angles the reflected building overtakes the view indoors.
    float watt=lamp*(.064+dusk*.756)*(.615+.524*decision(seed,7.43));
    vec3 bulb=mix(vec3(1.,.629,.361),vec3(.818,.941,1.107),decision(seed,55.943));
    vec2 halo=q/gap-vec2((.5-seed)*.87,.092);
    float pool=.721+.518/(1.+dot(halo,halo)*1.48);
    float transmission=1.-.43*(1.-normalCos)*(1.-normalCos);
    vec3 ghost=reflection(p,ray,normalCos,pixel)*(.88+.12*falloff+.112*grain);
    lit=(watt*interior*bulb*falloff*pool*transmission+ghost)*(1.-trim);
    window*=transmission;
    return mix(mix(window,wood,trim),jamb,cover(0.,band,pixel));
  }
`

const facing=`
  float f=design;
  vec2 offset=vec2(mod(f,4.),3.-floor(f*.25));
  vec2 at=.25*(offset+clamp(fract(repeatUv),.003,.997));
  vec2 dx=dFdx(repeatUv),dy=dFdy(repeatUv);
  vec3 skin=textureGrad(map,at,dx*.25,dy*.25).rgb;
  vec3 indoorLight=vec3(0.),chisel=vec3(0.);
  float bay=f>11.5?4.:3.;
  vec2 index=floor(repeatUv*vec2(bay,3.));
  float warm=mottle(index+vec2(f*17.+address*.313,.27+address*.452));
  if(f<15.9){
    vec2 uv=vec2(fract(repeatUv.x*bay),fract((1.-repeatUv.y)*3.));
    vec2 panel=vec2(f>11.5?.85:mod(f,3.)<.5?.75:.52,(97.+mod(f,3.)*8.)*3./512.);
    vec2 centre=vec2(.5,${head}.0*3./512.+panel.y*.5);
    vec2 delta=uv-centre;
    float windowMask=step(abs(delta.x),panel.x*.5)*step(abs(delta.y),panel.y*.5);
    float softLight=step(.31,skin.r)*step(skin.g*1.37,skin.r)*step(skin.b*1.4,skin.g);
    float lamps=windowMask*step(.64,warm)*(.72+.192*softLight);
    indoorLight=lamps*vec3(1.,.627,.343)*(.279+skin.r*.63)*dusk;
    skin+=vec3(.045,.064,.081)*windowMask*(.4+.28*sin(.65*place.y))*(1.-dusk);
    vec3 eye=cameraPosition-place;
    float distanceToWall=length(eye);
    float pixel=max(.0002,.61*max(length(dx*span.xy),length(dy*span.xy)));
    float close=(1.-smoothstep(11.,31.,distanceToWall))*(1.-smoothstep(.034,.094,pixel));
    vec2 p=repeatUv*span.xy;
    vec2 metric=span.xy/vec2(bay,3.);
    vec2 gap=metric*panel*.5;
    vec2 local=delta*vec2(1.,-1.)*metric;
    vec2 outer=abs(local)-gap;
    if(close>.001){
      vec4 tone=bodyColour[int(f)];
      vec3 face,light=vec3(0.);
      vec2 bevel=vec2(0.);
      float grain=textureGrad(paintTile,p*.238,dx*span.xy*.238,dy*span.xy*.238).r-.5;
      vec3 edging=mix(vec3(.723,.611,.489),vec3(.584,.457,.316),tone.w)*(1.+grain*.162);
      if(windowMask>.5){
        vec3 viewer=eye/max(.001,distanceToWall);
        float normalCos=abs(dot(viewer.xz,vec2(span.w,-span.z)));
        vec2 ray=vec2(dot(viewer.xz,span.zw),viewer.y)/max(.145,normalCos);
        face=pane(local,gap,ray,p,warm,step(.711,panel.x),pixel,normalCos,edging,grain,bevel,light);
      }else{
        face=bond(p,tone,grain,pixel,bevel);
        float d=max(outer.x,outer.y);
        float sill=boxMask(local+vec2(0.,gap.y+.064),vec2(gap.x+.13,.054),pixel);
        float lintel=boxMask(local-vec2(0.,gap.y+.073),vec2(gap.x+.114,.06),pixel)*step(f,10.5);
        float edge=cover(.047,d,pixel);
        float below=-local.y-gap.y;
        float occlusion=cover(.129,outer.x,pixel+.026)*cover(.177,below,pixel+.067)*step(.0,below);
        face*=1.-max(cover(.061,d,pixel+.043)*.417,.632*occlusion);
        float ridge=cover(.008,abs(d-.038),pixel);
        vec3 trim=edging*(.819+.234*ridge+.129*sill*sign(.069-below));
        face=mix(face,trim,max(edge,max(sill,lintel)));
        bevel*=1.-max(edge,max(sill,lintel));
        bevel.y+=.254*sill*sign(local.y+gap.y+.064);
      }
      chisel=mat3(viewMatrix)*vec3(span.z*bevel.x,bevel.y,span.w*bevel.x)*close;
      skin=mix(skin,face,close);
      indoorLight=mix(indoorLight,light,close);
    }
    // A single mip-filtered wash over both the atlas and the detailed
    // stonework. Local metres keep salt lines continuous across door cuts
    // and the replaceable rim of a damaged panel, even on a steep block.
    float neighbourhood=1.-smoothstep(34.,83.,distanceToWall);
    if(neighbourhood>.001){
      float age=mottle(vec2(address,design+.173));
      vec2 drift=vec2(.042,.0048);
      float rain=textureGrad(paintTile,p*drift+age,dx*span.xy*drift,dy*span.xy*drift).r-.5;
      float rind=1.-smoothstep(-.14,.72,p.y+.242*rain);
      // Rain leaves two narrow trails below a projecting sill, and a
      // much broader shadow while the first few courses dry out.
      float down=-local.y-gap.y;
      float trail=cover(.045,abs(outer.x-.048+.046*rain),pixel+.068)
        *smoothstep(.052,.142,down)*(1.-smoothstep(.143,.361,down+.184*rain));
      float soot=cover(.126,outer.x,pixel+.15)*smoothstep(.063,.129,down)
        *(1.-smoothstep(.136,.379,down));
      float faceWeight=neighbourhood*(1.-windowMask);
      vec3 mineral=mix(vec3(.926,.973,1.038),vec3(1.061,.983,.901),age);
      mineral*=1.+rain*(.141+.166*age);
      mineral*=1.-vec3(.382,.317,.263)*rind-.163*soot;
      mineral*=1.-vec3(.297,.184,.176)*trail*(.59+.63*warm);
      skin*=mix(vec3(1.),mineral,faceWeight);
    }
    diffuseColor.rgb*=skin;
  }else if(f>17.5){
    float glint=fract(repeatUv.x*3.4);
    float sky=.318+.58*smoothstep(.09,.37,repeatUv.y+.052*glint);
    diffuseColor.rgb*=sky+step(.96,glint)*.413;
    indoorLight+=vec3(.197,.117,.043)*dusk*step(.52,warm)*sky;
  }else if(f>16.5)indoorLight+=diffuseColor.rgb*2.35*dusk;
`

export function dress(material:T.MeshLambertMaterial,dusk:{value:number},tones:string[]){
  const paint=tones.map((tone,i)=>{
    const c=new T.Color(tone)
    return new T.Vector4(c.r,c.g,c.b,brickwork(i)?1:0)
  })
  painted(material,.42)
  const base=material.onBeforeCompile.bind(material)
  material.customProgramCacheKey=()=>'stone-and-sash-2'
  material.onBeforeCompile=(shader,renderer)=>{
    base(shader,renderer)
    shader.uniforms.dusk=dusk
    shader.uniforms.bodyColour={value:paint}
    shader.vertexShader=`
      attribute float tile;
      attribute float house;
      attribute vec4 course;
      flat varying float design;
      flat varying float address;
      flat varying vec4 span;
      centroid varying vec2 repeatUv;
      centroid varying vec3 place;
    `+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      design=tile;
      address=house;
      span=vec4(16.*course.xy,course.zw);
      repeatUv=uv;
      place=position;
    `)
    shader.fragmentShader=tools+shader.fragmentShader.replace('#include <map_fragment>',facing)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(normal+chisel);
      `).replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=indoorLight;
      `)
  }
}
