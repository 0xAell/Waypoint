import * as T from 'three'
import {roomView} from './salon'
import type {Site} from './site'

/** Per-face, per-storey details without a row of identical texture tiles.
 * The instance data carries the finish, random offset and storey count.
 * View-dependent recesses put sashes behind their masonry reveals. */
const header=/*glsl*/`
  varying vec3 streetP,wallN,house;
  varying vec2 metres,bays;
  uniform float dark;
  uniform sampler2D field;
  uniform vec3 skyline,solar;

  float shuffle(vec2 c){
    vec3 q=fract(vec3(c.xyx)*vec3(.1093,.1123,.1293));
    q+=dot(q,q.yzx+17.13);
    return fract((q.x+q.y)*q.z);
  }
  float fillet(float x,float w,float d){
    return 1.-smoothstep(w-d,w+d,abs(x));
  }
  float panel(vec2 p,vec2 size,vec2 d){
    vec2 f=1.-smoothstep(size-d,size+d,abs(p));
    return f.x*f.y;
  }
  float grooves(vec2 p){
    vec2 d=max(fwidth(p)*.57,vec2(.014));
    vec2 e=.5-abs(fract(p)-.5);
    vec2 line=1.-smoothstep(vec2(.049)-d,vec2(.049)+d,e);
    return max(line.x,line.y)*(1.-smoothstep(.13,.59,max(d.x,d.y)));
  }
  vec3 opposite(vec3 sight,vec3 tangent,float u){
    vec3 ray=reflect(-sight,wallN);
    float x=dot(ray,tangent)/max(.17,dot(ray,wallN));
    float run=1.38*x+(u*.031);
    float roof=.22+.57*shuffle(vec2(floor(run),house.y));
    float y=ray.y+streetP.y*.012;
    float rise=smoothstep(roof-.071,roof+.031,y);
    float glitter=shuffle(vec2(floor(run*8.),floor(y*11.)));
    vec3 block=mix(vec3(.062,.053,.055),vec3(.126,.182,.234),glitter);
    return mix(block*(1.-.91*dark),skyline,rise);
  }
`

const windowLight=/*glsl*/`
  int id=int(floor(house.x+.5));
  const vec3 paints[8]=vec3[8](
    vec3(.324,.109,.061),vec3(.274,.146,.099),vec3(.671,.558,.414),vec3(.383,.396,.324),
    vec3(.54,.44,.327),vec3(.206,.094,.071),vec3(.403,.338,.268),vec3(.268,.225,.192));
  bool fired=id==0||id==1||id==5||id==7;
  bool art=id==2||id==3;
  vec2 exact=metres+house.y*vec2(3.71,0.);
  vec4 coarse=texture2D(field,exact*vec2(.071,.019));
  vec4 grit=texture2D(field,exact*.43);
  vec2 course=metres/(fired?vec2(.258,.083):vec2(1.17,.472));
  course.x+=.5*mod(floor(course.y),2.);
  float grout=grooves(course);
  float unit=shuffle(floor(course)+house.y);
  float brick=1.-smoothstep(.091,.64,fwidth(course.y));
  vec3 base=paints[id]*(.76+.46*fract(house.y)+.14*(unit-.5)*brick);
  vec3 cladding=base*(.83+.14*coarse.x+.098*grit.y+.109*coarse.z);
  cladding=mix(cladding,fired?vec3(.401,.335,.269):vec3(.227,.192,.145),grout*.54);
  vec2 cell=floor(bays);
  vec2 local=fract(bays)-.5;
  vec2 aa=max(fwidth(bays)*.54,vec2(.001));
  float detail=1.-smoothstep(.103,.34,max(aa.x,aa.y));
  vec2 seed=cell+house.y;
  float rand=shuffle(seed);
  float lock=shuffle(seed+57.83);
  float top=shuffle(seed-15.28);
  float width=id==7?.401:art?.337:id==4?.275:.238;
  float height=art?.356:.318;
  vec2 extent=vec2(width,height);
  float rim=panel(local,extent+vec2(.037,.026),aa);
  float cut=panel(local,extent,aa);
  vec3 stone=mix(cladding,vec3(.553,.478,.366),fired?.73:.42);
  vec3 wall=mix(cladding,stone*.86,rim);
  if(art){
    float pier=1.-fillet(local.x,.416,aa.x);
    wall*=1.+.21*pier;
    wall*=1.-.32*fillet(abs(local.x)-.404,.009,aa.x);
  }
  float sill=fillet(local.y+height+.032,.021,aa.y)*fillet(local.x,width+.061,aa.x);
  float lintel=fillet(local.y-height-.044,.026,aa.y)*fillet(local.x,width+.057,aa.x);
  float shadow=fillet(local.y+height+.078,.027,aa.y)*fillet(local.x,width+.061,aa.x);
  wall*=1.-.39*shadow;
  wall=mix(wall,stone*1.16,max(sill,lintel));
  vec3 sight=normalize(cameraPosition-streetP);
  vec3 tangent=cross(vec3(0.,1.,0.),wallN);
  float face=max(.13,dot(sight,wallN));
  vec2 look=vec2(dot(tangent,sight),sight.y)/face;
  vec2 sash=local-look*vec2(.039,.034);
  float glass=panel(sash,extent-vec2(.012),aa)*cut;
  vec3 reveal=stone*(.23+.28*step(0.,-sash.x));
  wall=mix(wall,reveal,cut);
  vec3 sky=opposite(sight,tangent,dot(tangent,streetP));
  float fresnel=.043+.42*pow(max(0.,1.-face),4.);
  vec2 room=sash-.12*look;
  float curtain=smoothstep(.54,.81,abs(room.x)/width);
  float shade=step(.61,top)*smoothstep(height-.57*lock-.018,height-.57*lock+.018,sash.y);
  float fold=.89+.14*sin(room.x*86.);
  float lit=step(.924-.47*dark,rand);
  float blinds=shade*(.82+.12*step(.5,fract(sash.y*28.))*detail);
  float clutter=step(.72,shuffle(floor(room*vec2(12.,4.))+seed))*step(room.y,-.11);
  float pane=.063+.031*sash.y+.09*curtain*fold;
  vec3 inside=vec3(.35,.52,.67)*pane*(1.-.68*dark);
  vec3 warmth=mix(vec3(.68,.32,.12),vec3(1.,.72,.43),top)*(.59+.58*lock);
  float glow=lit*(.71+.48*sash.y-.18*clutter);
  inside=mix(inside,warmth*.72,glow);
  vec2 dx=dFdx(bays),dy=dFdy(bays);
  float nearWindow=1.-smoothstep(.032,.083,max(aa.x,aa.y));
  if(nearWindow*glass*house.z>.01&&abs(wallN.y)<.5){
    vec2 aperture=vec2(.5,.542)+sash*vec2(.82,.91);
    vec3 suiteLight=roomView(aperture,-look*vec2(.73,.84),floor(top*3.),floor(lock*4.),
      0.,dx,dy,false);
    vec3 roomLight=mix(vec3(.056,.092,.126)+.26*suiteLight,suiteLight*vec3(1.23,.94,.75),lit);
    inside=mix(inside,roomLight*(1.-dark*.68)*(1.-.28*shade),nearWindow*.79);
    warmth=mix(warmth,.143*warmth+suiteLight*vec3(1.41,1.03,.791),nearWindow);
  }
  inside=mix(inside,vec3(.329,.243,.154),blinds);
  vec3 reflection=mix(inside,sky,fresnel+.13);
  reflection*=1.-.44*step(.73,sash.y/height)-.21*step(.86,-sash.x/width);
  float frame=max(fillet(sash.x,.008,aa.x),fillet(sash.y-.042,.012,aa.y));
  if(id==7||id==3)frame=max(frame,fillet(abs(sash.x)-width*.5,.008,aa.x));
  vec3 paint=mix(vec3(.054,.069,.067),vec3(.419,.37,.287),step(.72,lock));
  vec3 paneLight=mix(reflection,paint,frame*detail);
  wall=mix(wall,paneLight,glass);
  float ground=1.-step(.5,house.z);
  float roof=step(.5,abs(wallN.y));
  float channel=grooves(metres/vec2(1.62,.534));
  vec3 foundation=mix(vec3(.348,.271,.184),vec3(.619,.542,.402),.25+.67*float(art));
  foundation*=.73+.19*coarse.x+.16*grit.y-.29*channel;
  wall=mix(wall,foundation,ground);
  wall=mix(wall,vec3(.099,.089,.077)*(.76+.41*grit.x),roof);
  diffuseColor.rgb=wall;
  vec3 warm=warmth*glow*(.063+dark*1.56)*(1.-.53*shade);
  totalEmissiveRadiance+=(warm+sky*fresnel*.36)*glass*(1.-frame*detail)*(1.-ground)*(1.-roof);
`

export function sash(site:Site,map:T.Texture){
  const walls=site.material(new T.MeshLambertMaterial())
  walls.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u,{suite:{value:map}})
    s.vertexShader='varying vec3 streetP,wallN,house; varying vec2 metres,bays;\n'+s.vertexShader
      .replace('#include <project_vertex>',/*glsl*/`
        #include <project_vertex>
        streetP=(instanceMatrix*vec4(position,1.)).xyz;
        wallN=normalize(mat3(instanceMatrix)*normal);
        house=instanceColor;
        float w=abs(normal.x)>.5?length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz);
        float height=length(instanceMatrix[1].xyz);
        float spacing=house.x==3.?2.03:house.x==1.?2.56:2.82;
        float belt=max(2.,floor(w/spacing+.5));
        metres=uv*vec2(w,height);
        bays=uv*vec2(belt,max(1.,house.z));
      `)
    s.fragmentShader=header+roomView+s.fragmentShader.replace('#include <color_fragment>',windowLight)
  }
  return walls
}
