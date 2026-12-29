import * as T from 'three'
import {halls,type Entry} from './addresses'
import {panes,type Fixture} from './rooms'
import {elevationOf} from './front'
import {bent,canopy,door,left,right} from './journal'
import {lamps} from './ceiling'
import {finishes,floors,surfaces} from './finishes'
import {materials} from './materials'
import {occlusion} from './occlusion'
import {windowSill,windowTrim} from './portico'
import {Exposure} from './sunline'

export {lamps}

export function openingLight(material:T.ShaderMaterial,e:Entry,damage:number){
  material.uniforms.bay.value.z=damage&canopy?0:elevationOf(e).overhang
  material.uniforms.frames.value.set(damage&left?0:1,damage&right?0:1,damage&bent?0:1,damage&door?0:1)
}

// One program for all trades, sizes and damage states. Fittings, occluders,
// sun direction and the opening share coordinates with the actual meshes.
export function roomFinish(e:Entry,pieces:Fixture[],damage:number,night:number,host:{u:number;d:number},small=false,
  light=new Exposure(e)){
  const spots=lamps(e),sun=light.direction,style=finishes(e)
  const contact=occlusion(e,pieces,damage,host,spots,sun,small)
  const {y}=elevationOf(e),leaves=panes(e)
  const {rail,band,pitch}=windowTrim(e)
  const well=halls[e.id]?.well
  const atrium=well?new T.Vector4(well.x,-well.d,well.r,well.roof):new T.Vector4()
  const count=spots.length
  while(spots.length<6)spots.push(new T.Vector3())
  const material=new T.ShaderMaterial({
    uniforms:{
      atrium:{value:atrium},size:{value:new T.Vector3(e.width*.5,e.height,e.depth)},dark:{value:night},
      spots:{value:spots},count:{value:count},contact:{value:contact},sun:{value:sun},
      shadeLine:{value:light.roofline},beam:{value:light.beam},
      parked:{value:false},vehicle:{value:light.coach.line},
      opening:{value:new T.Vector4(windowSill(e),band?y-band:-2,rail||-2,Math.ceil(leaves[1].w/pitch))},
      bay:{value:new T.Vector4(y,leaves[0].w*.5,0,Math.ceil(leaves[1].w/2.18))},
      frames:{value:new T.Vector4()},setback:{value:.044},
      finish:{value:new T.Vector4(floors.indexOf(style.floor),surfaces.indexOf(style.surface),style.warmth,style.rug)},
      seed:{value:e.id%107},slide:{value:0}
    },
    vertexColors:true,
    vertexShader:interior,
    fragmentShader:lamplight
  })
  openingLight(material,e,damage)
  material.addEventListener('dispose',()=>contact.dispose())
  return material
}

// Sample tiny stems and paper edges inside the covered area. With MSAA
// the pixel centre can sit far outside a thin triangle, extrapolating its
// room coordinates into a spurious high-energy highlight in the bloom pass.
const interior=`
  centroid varying vec3 p,n,paint,eye;
  void main(){
    paint=color;
    p=position;
    n=normal;
    vec4 v=modelViewMatrix*vec4(p,1.);
    eye=-v.xyz*mat3(modelViewMatrix);
    gl_Position=projectionMatrix*v;
  }`

const lamplight=`
  centroid varying vec3 p,n,paint,eye;
  uniform vec3 size,sun,beam,spots[6],vehicle[65];
  uniform bool parked;
  uniform vec4 finish,bay,frames,atrium,opening;
  uniform float dark,seed,slide,setback,shadeLine[33];
  uniform int count;
  uniform sampler2D contact;
  ${materials}

  // Project onto the open face of the shop. Keep the silhouettes of fixed
  // mullions, movable leaves and the canvas shade separate for breakage.
  float glazing(vec2 hit,float blur,vec2 ray){
    float x=abs(hit.x),y=hit.y;
    float dx=size.x-x-.089;
    float dy=min(y,bay.x-y);
    float aperture=smoothstep(-blur,blur,min(dx,dy));
    float xEdge=abs(x-bay.y);
    float sash=1.-smoothstep(.046-blur,.061+blur,xEdge);
    // The moving pair sits just inside the fixed windows. As the doors
    // slide they still throw shadows, including over the adjacent panes.
    vec2 door=hit-setback*ray;
    float leaf=abs(door.x)-.982*slide*bay.y;
    float edge=min(leaf,bay.y-leaf);
    float coverage=smoothstep(-.006-blur,.006+blur,edge);
    float stile=1.-smoothstep(.041-blur,.051+blur,edge);
    float kick=1.-smoothstep(.147-blur,.166+blur,door.y);
    float frame=max(sash*frames.z,frames.w*coverage*max(stile,kick));
    if(x>bay.y){
      float intact=hit.x<0.?frames.x:frames.y;
      float pitch=(size.x-bay.y)/bay.w;
      float strip=abs(fract(xEdge/pitch+.5)-.5)*pitch;
      float glass=1.-smoothstep(.021-blur,.041+blur,strip);
      float sill=1.-smoothstep(opening.x-.011-blur,opening.x+.011+blur,y);
      float band=1.-smoothstep(.018-blur,.027+blur,min(abs(y-opening.y),abs(y-opening.z)));
      if(opening.y>0.&&y>opening.y){
        float upright=(size.x-bay.y)/opening.w;
        float bar=abs(fract(xEdge/upright+.5)-.5)*upright;
        band=max(band,1.-smoothstep(.009-blur,.018+blur,bar));
      }
      frame=max(frame,intact*max(max(glass,sill),band));
    }
    float reach=(size.x-sign(ray.x)*hit.x)/max(.0001,abs(ray.x));
    float hood=1.-smoothstep(bay.x-.069-blur,bay.x+.018+blur,y+ray.y*clamp(reach,0.,bay.z));
    return aperture*(1.-.924*frame)*hood;
  }

  float skyline(vec2 hit){
    float spot=32.*clamp(.5+hit.x/(2.*size.x),0.,1.);
    int k=min(int(spot),31);
    float height=mix(shadeLine[k],shadeLine[k+1],spot-float(k));
    float direct=smoothstep(height-.142,height+.142,hit.y);
    if(parked){
      float slot=2.*spot;
      int j=min(int(slot),63);
      vec3 a=vehicle[j],b=vehicle[j+1];
      float part=slot-float(j);
      float crown=mix(a.x,b.x,part);
      float roof=smoothstep(crown-.061,crown+.061,hit.y);
      float left=smoothstep(-.058,.058,a.z-abs(hit.y-a.y));
      float right=smoothstep(-.058,.058,b.z-abs(hit.y-b.y));
      float saloon=mix(left,right,part);
      direct*=max(roof,.459*saloon);
    }
    return direct;
  }

  void main(){
    vec3 N=normalize(n),V=normalize(eye);
    vec2 world=p.xz+p.y*vec2(1.,-.76);
    float grit=hash(floor(211.*world));
    grit=mix(grit,.5,smoothstep(.005,.023,length(fwidth(world))));
    vec3 base=paint*(.956+grit*.081);
    float gloss=.026;
    float toSide=size.x-abs(p.x),toBack=size.z+p.z;
    float toWall=min(toSide,toBack);
    float toCeiling=size.y-p.y;
    bool woodwork=abs(toWall-.102)<.002&&abs(N.y)<.09;
    bool floorFace=abs(p.y)<.002&&N.y>.97;
    float ambient=1.;
    float contactShade=1.;
    float sunshine=1.;
    float fromLamps=1.;
    vec2 uv=vec2(.5+p.x/(size.x*2.),-p.z/size.z);
    if(floorFace){
      flooring(p.xz,grit,base,gloss);
      vec4 shadow=texture2D(contact,uv);
      contactShade=shadow.r;
      sunshine=shadow.g;
      fromLamps=shadow.b;
      ambient=.52+.48*smoothstep(.072,.67,toWall);
    }else if(woodwork){
      vec2 wallUV=vec2(abs(N.z)>.55?p.x:p.z,p.y);
      wall(wallUV,grit,base,gloss);
      vec2 offset=N.xz*vec2(.5,-1.)/size.xz;
      float height=texture2D(contact,uv+offset*.187).a*2.656;
      ambient=.56+.44*smoothstep(.064,.585,min(min(p.y,toCeiling),max(toSide,toBack)));
      contactShade=.694+.306*smoothstep(height-.112,height+.451,p.y);
    }else if(toCeiling<.015){
      ambient=.581+.419*smoothstep(.041,.591,toWall);
      base*=.932+.078*noise(p.xz*3.76);
    }else{
      float cavity=min(toWall,min(toCeiling,p.y));
      ambient=.626+.374*smoothstep(-.056,.408,cavity);
      // The broad grain of stained wood remains legible on close inspection.
      if(paint.r>paint.g*1.42&&paint.g>paint.b*1.39){
        float stain=grain(vec2(p.y+.217*p.z,p.x+p.z));
        base*=.573+.435*stain;
        gloss=.043;
      }
    }
    vec3 radiance=vec3(.161,.166,.171)*(.955+.153*N.y);
    vec3 specular=vec3(0.);
    float day=1.-smoothstep(.035,.64,dark);
    float skylight=exp(.273*p.z)*(1.-.828*dark);
    float angle=max(0.,dot(N,normalize(vec3(-.067,.578,1.))));
    radiance+=skylight*(.249+angle*.821)*vec3(.829,.967,1.17);
    if(sun.z>.05&&day>.004){
      float t=-p.z/sun.z;
      vec2 window=p.xy+sun.xy*t;
      float through=glazing(window,.015+.013*t,sun.xy/sun.z)*skyline(window);
      float light=max(0.,dot(N,normalize(sun)));
      radiance+=day*through*sunshine*(.041+1.68*light)*beam;
    }
    if(floorFace&&gloss>.021){
      vec3 R=reflect(-V,N);
      if(R.z>.033){
        vec2 window=p.xy+R.xy*(-p.z/R.z);
        float mirror=glazing(window,.063+.023*abs(p.z),R.xy/R.z);
        float fresnel=.24+.76*pow(1.-max(.0,V.y),3.);
        specular+=mirror*fresnel*gloss*(1.-.782*dark)*vec3(.724,.91,1.178);
      }
    }
    vec3 tint=mix(vec3(.852,.935,1.041),vec3(1.096,.726,.421),finish.z);
    float power=mix(.873,1.112,dark);
    for(int i=0;i<6;i++){
      if(i>=count)break;
      vec3 D=spots[i]-p;
      float d2=dot(D,D);
      vec3 L=D*inversesqrt(max(.0001,d2));
      float fall=4.97/(1.52+.872*d2);
      float wrap=max(0.,.147+.853*dot(N,L));
      float lamp=fall*fromLamps*power;
      radiance+=tint*lamp*wrap*(.425+.575*smoothstep(-.42,.61,L.y));
      float spec=max(0.,dot(N,normalize(L+V)));
      specular+=tint*(.72+.28*grit)*lamp*pow(spec,floorFace?68.:40.)*gloss;
    }
    if(size.y>8.2){
      float shaft=.794-.467*dark;
      float wash=1.-smoothstep(.716,3.952,abs(p.x));
      radiance+=vec3(.202,.229,.243)*shaft*(.439+wash)*fromLamps*max(.24,N.y);
      if(floorFace){
        vec3 ray=reflect(-V,N);
        vec2 image=p.xz+ray.xz*8.43/max(.01,ray.y);
        float edge=min(image.y+size.z,-image.y);
        float light=(1.-smoothstep(1.194,1.68,abs(image.x)))*smoothstep(.1,.721,edge);
        float pattern=smoothstep(.017,.219,abs(fract(image.y*1.575)-.5));
        specular+=vec3(1.,.934,.811)*shaft*(.147+.092*pattern)*light;
      }
    }
    if(atrium.z>.5){
      vec2 centre=atrium.xy-p.xz;
      float radius=length(centre);
      float high=smoothstep(size.y-.17,size.y+.771,p.y);
      float opening=1.-smoothstep(atrium.z-1.177,atrium.z+.36,radius);
      float light=mix(1.,.421,dark);
      vec3 L=normalize(vec3(centre.x,atrium.w-p.y,centre.y));
      float balcony=(.227+.535*max(0.,dot(N,L))+.293*max(.0,dot(N.xz,normalize(centre))))
        *(.447+.553*opening);
      float room=opening*(.204+.578*max(0.,N.y))*fromLamps;
      radiance+=vec3(.846,.956,1.132)*mix(room,balcony,high)*light;
      if(floorFace){
        float bearing=atan(centre.x,centre.y);
        float web=abs(sin(bearing*6.))*radius;
        float oculus=(1.-smoothstep(1.517,1.729,radius))*(.645+.355*smoothstep(.06,.346,web));
        float frame=band(radius-1.794,.018)+band(radius-1.856,.007);
        float face=(band(radius-1.426,.006)+band(radius-.611,.006)+band(web,.034))
          *smoothstep(.266,.309,radius)*(1.-smoothstep(1.538,1.554,radius));
        base=mix(base,vec3(.227,.157,.089),clamp(frame+.473*face,0.,1.));
        radiance+=oculus*light*vec3(.197,.241,.288)*fromLamps;
        vec3 ray=reflect(-V,N);
        vec2 sky=centre-ray.xz*atrium.w/max(.02,ray.y);
        specular+=light*.117*(1.-smoothstep(atrium.z-.932,atrium.z+.727,length(sky)));
      }
    }
    float rim=pow(1.-max(dot(N,V),0.),3.);
    vec3 color=base*radiance+specular+rim*vec3(.037,.041,.052);
    gl_FragColor=vec4(color*ambient*contactShade,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
