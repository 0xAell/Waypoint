import * as T from 'three'
import type {Site} from './site'
import {foyers,concourse} from './foyer'

// Panorama projected from each pane, with a short range in the street
// canyon and a wider one facing the park. Parallax at office depth is
// independent of the enamel and glass on the outside of the building.
export const panoramaHeader=/*glsl*/`
  uniform sampler2D field;
  uniform float seconds,dark,lightBudget;
  uniform vec3 skyline,highSky,solar,glowTint;
  varying vec3 facadeP,facadeN;
  float code(vec2 x){
    vec3 p=fract(x.xyx*vec3(.1171,.1591,.1793));
    p+=dot(p,p.yxz+17.13);
    return fract((p.x+p.z)*p.y);
  }
  float joint(float x,float w,float aa){
    return 1.-smoothstep(w-aa,w+aa,abs(x));
  }
  vec3 panorama(vec3 ray){
    float park=step(facadeP.x,58.)*step(ray.x,0.);
    float upward=ray.y/max(.19,length(ray.xz));
    float azimuth=(atan(ray.x,ray.z)+3.14159)*5.092958;
    float u=azimuth+facadeP.z*.014+facadeP.x*.008;
    float altitude=upward+facadeP.y/mix(57.,178.,park);
    vec2 seed=vec2(mod(floor(u),32.),31.);
    float roof=code(seed)*(1.44-1.18*park)+.24;
    float turret=code(seed+381.);
    roof+=step(.63,turret)*(.24+.43*turret)*(1.-park*.71);
    float corner=smoothstep(.85,.987,abs(fract(u)*2.-1.));
    float aa=clamp(fwidth(u)+fwidth(altitude),.012,.23);
    float gap=smoothstep(roof-aa,roof+aa,altitude+.14*corner);
    float y=clamp(ray.y,0.,1.);
    vec3 air=mix(skyline,highSky,pow(y,.52));
    vec2 vapour=ray.xz/(y+.135)*.31+seconds*.00089;
    vec4 veil=texture2D(field,vapour);
    float cloud=smoothstep(.48,.82,dot(veil.rgb,vec3(.48,.35,.17)));
    air=mix(air,skyline*1.17,cloud*.57);
    float flash=max(dot(ray,solar),0.);
    air+=glowTint*(.72*pow(flash,54.)+4.8*pow(flash,1220.));
    vec2 window=vec2(u*15.,altitude*13.);
    float room=code(floor(window));
    float scale=clamp(max(fwidth(window.x),fwidth(window.y)),.019,2.);
    float distant=smoothstep(.21,.79,scale);
    float floorBand=joint(fract(window.y)-.5,.38,scale);
    float edge=joint(fract(window.x)-.5,.36,scale);
    float blinds=mix(.48,1.,room)*floorBand*edge;
    vec3 block=mix(vec3(.047,.082,.106),vec3(.24,.32,.38),turret);
    block*=.71+.28*blinds-.27*corner;
    block*=1.-dark*.93;
    block+=mix(step(.79,room)*blinds,.089,distant)*vec3(.25,.193,.125)*dark;
    vec3 mirror=mix(block,air,gap);
    float underground=1.-smoothstep(-.26,.14,altitude);
    return mix(mirror,skyline*.17,underground);
  }
`

const curtainWall=/*glsl*/`
  int finish=int(floor(style.x+.5));
  const vec3 glaze[7]=vec3[7](
    vec3(.047,.154,.206),vec3(.092,.216,.249),vec3(.317,.166,.085),
    vec3(.023,.133,.118),vec3(.067,.102,.159),vec3(.209,.166,.159),vec3(.049,.252,.274));
  const vec3 lines[7]=vec3[7](
    vec3(.193,.91,.99),vec3(.83,.99,.93),vec3(1.,.482,.164),vec3(.154,.922,.611),
    vec3(.274,.543,1.),vec3(1.,.724,.332),vec3(.567,.998,.94));
  vec3 n=normalize(facadeN);
  vec3 sight=normalize(cameraPosition-facadeP);
  vec3 tangent=cross(vec3(0.,1.,0.),n);
  float front=max(.076,dot(n,sight));
  vec3 ray=reflect(-sight,n);
  float crown=step(storey.y,-.5);
  float lobby=step(style.z,0.);
  vec2 cell=floor(tile);
  vec2 where=fract(tile)-.5;
  vec2 aa=clamp(fwidth(tile)*.51,.001,.41);
  float detail=1.-smoothstep(.096,.32,max(aa.x,aa.y));
  vec2 key=vec2(floor(tile.x*.5),cell.y)+style.y;
  float light=code(key);
  float tenancy=code(key+31.);
  float officeFloor=code(vec2(cell.y,style.y));
  float district=fract(style.y*.371);
  float demand=.089+.239*district+.14*officeFloor;
  float lamp=smoothstep(.935,.989,light+dark*demand+.063*lobby);
  float slat=code(cell+style.y);
  float bright=officeFloor;
  float tint=.76+slat*.19+tenancy*.11;
  //------------------------------------ recessed office behind the pane
  vec2 look=vec2(dot(tangent,sight),sight.y)/front;
  vec2 desk=where-look*vec2(.493,.216);
  float ceiling=smoothstep(.22,.38,desk.y);
  float floorLine=smoothstep(-.56,-.31,desk.y);
  float overhead=joint((fract(desk.x*.57)-.5),.23,.06)*joint(desk.y-.45,.052,.03);
  float clutter=step(.56,code(floor(desk*vec2(5.,2.))+key))*step(desk.y,-.082);
  float curtain=step(.82,tenancy)*smoothstep(.26-tenancy*.49,.31-tenancy*.49,where.y);
  float wave=sin(163.*where.y);
  float jamb=joint(abs(fract(desk.x*.33)-.5)-.45,.027,.034);
  float shade=1.-smoothstep(-.39,-.146,where.y);
  float office=(.46+.26*floorLine-.28*ceiling+.68*overhead-.28*clutter-.24*jamb);
  office*=1.-.61*shade;
  office=mix(office,.52+wave*.049*detail,curtain);
  vec3 warm=mix(vec3(1.,.476,.17),vec3(.72,.929,1.),smoothstep(.24,.81,tenancy));
  vec3 interior=warm*office*lamp*(.26+dark*.75)*(.33+.77*bright)*(.44+.56*tenancy);
  //------------------------------------ reflected weather and skyline
  vec3 env=panorama(ray)*mix(vec3(.74,.88,.98),vec3(1.,.69,.41),float(finish==2||finish==5));
  float incidence=.124+.57*pow(max(0.,1.-front),3.35);
  float reflection=(incidence+.214*(1.-.56*lobby))*(1.-.4*lamp);
  reflection*=1.-.172*curtain;
  vec3 enamel=glaze[finish];
  vec3 lightLine=lines[finish];
  vec3 glass=enamel*tint*(.396+.54*front);
  glass*=1.-.24*ceiling-.13*curtain;
  //------------------------------------ mullions, floor slabs and fins
  float rib=.5-abs(where.x);
  float spandrel=.5-abs(where.y);
  float frame=joint(rib,.017,aa.x);
  float cap=joint(spandrel,mix(.118,.041,lobby),aa.y);
  float frameWidth=joint(spandrel,.018,aa.y);
  float repeatWidth=(finish==3||finish==1)?4.:7.;
  float spine=joint((fract(tile.x/repeatWidth)-.5)*repeatWidth,.069,aa.x);
  float jointLine=joint((fract(tile.y/5.)-.5)*5.-2.442,.049,aa.y);
  float support=max(max(frame,spine),frameWidth);
  float cover=clamp(.83*cap+support,0.,1.);
  vec3 alloy=mix(vec3(.551,.591,.574),vec3(.654,.397,.169),float(finish==2||finish==5));
  vec3 finishRGB=mix(glass,enamel*.39,cap);
  finishRGB=mix(finishRGB,alloy*(.58+.36*detail),support);
  float ridge=step(.51,bright)*step(.113,tenancy);
  float trace=joint(spandrel-.098,.009,aa.y)*ridge;
  float accent=max(trace*.26,jointLine*.41)*(1.-lobby);
  accent=max(accent,joint(spandrel-.036,.014,aa.y)*lobby);
  vec3 lightFromGlass=env*reflection+interior*(1.-incidence*.67);
  lightFromGlass*=1.-.87*cover;
  lightFromGlass+=lightLine*accent*(.157+2.16*dark);
  float foot=mix(.73,1.,smoothstep(.0,.084,storey.y));
  if(lobby>.5&&crown<.5&&front>.15){
    float seed=floor(style.y+.5);
    float floorNumber=floor(passage.x);
    float transmission=code(vec2(floor(tile.x/8.),seed*53.+floorNumber));
    float high=step(.5,floorNumber);
    float filterLight=smoothstep(.26,.71,transmission-.17*high);
    float entry=smoothstep(.15,.62,front)*(1.-smoothstep(47.,104.,distance(cameraPosition,facadeP)));
    entry*=mix(.284,.042,high)+.64*filterLight;
    vec3 hall=throughHall(look,storey,seed,aa);
    vec3 lower=env*(.261+.72*incidence)+hall*(1.-.87*incidence);
    lower*=1.-cover*.941;
    lower+=lightLine*accent*(.194+1.79*dark);
    lightFromGlass=mix(lightFromGlass,lower,entry);
    finishRGB*=1.-entry*(.81-.72*cover);
  }
  diffuseColor.rgb=mix(finishRGB*foot,vec3(.18,.205,.19),crown);
  totalEmissiveRadiance+=lightFromGlass*(1.-crown)*foot;
`

export function curtain(site:Site){
  const m=site.material(new T.MeshLambertMaterial())
  const map=foyers(site)
  m.onBeforeCompile=s=>{
    s.uniforms.passages={value:map}
    Object.assign(s.uniforms,site.u)
    s.vertexShader='varying vec3 facadeP,facadeN,style; varying vec2 tile,storey; varying vec3 passage;\n'+s.vertexShader
      .replace('#include <project_vertex>',/*glsl*/`
        #include <project_vertex>
        facadeP=(instanceMatrix*vec4(position,1.)).xyz;
        mat3 mat=mat3(instanceMatrix);
        vec3 span=vec3(length(mat[0]),length(mat[1]),length(mat[2]));
        facadeN=normalize(mat*(normal/(span*span)));
        style=instanceColor;
        float lobby=step(style.z,0.);
        float panels=max(8.,floor((span.x+span.z)*mix(1.32,2.116,lobby)));
        storey=uv;
        tile=uv*vec2(panels,abs(style.z));
        float level=(span.y-1.16)/abs(style.z);
        passage=vec3((uv.y*span.y-1.16)/max(1.,level),level,(span.x+span.z)*3.76823);
        tile.y=mix(tile.y,passage.x,lobby);
      `)
    s.fragmentShader=panoramaHeader+concourse+'varying vec3 style; varying vec2 tile,storey;\n'+s.fragmentShader.replace('#include <color_fragment>',curtainWall)
  }
  return m
}
