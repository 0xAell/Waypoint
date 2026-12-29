import * as T from 'three'
import {lerp} from '../../core/math'
import {reflect} from '../../elsewhere/film'
import type {World} from './world'

const dome=/*glsl*/`
  varying vec3 ray;
  uniform sampler2D field;
  uniform vec3 highSky,skyline,solar,glowTint,fogTone,accent;
  uniform vec2 mapOrigin;
  uniform float seconds,passage,pressure,cloud,overcast,dark,lightBudget,discSize,shine;
  uniform int body;

  float hash(vec3 p){
    p=fract(p*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }

  float stars(vec3 d,float f){
    vec3 v=d*f,cell=floor(v);
    float first=hash(cell);
    vec3 pos=.25+.5*vec3(hash(cell+1.),hash(cell+2.),hash(cell+3.));
    float s=length(fract(v)-pos);
    float blur=max(.016,min(length(fwidth(v)),.24));
    float size=.031+.119*smoothstep(.96,1.,first);
    return smoothstep(.941,.988,first)*(1.-smoothstep(size*.42,size+blur,s))*size/(size+blur);
  }
  float noise(vec2 x){
    return dot(texture2D(field,x),vec4(.547,.266,.131,.056));
  }

  // A sloping band of dust in a fixed direction. The finer stars do not
  // scroll with the vapour. The sky is still in a stationary coach.
  vec3 galaxy(vec3 d){
    vec2 p=vec2(dot(d,vec3(.617,.11,-.785)),dot(d,vec3(-.376,.868,-.324)));
    p+=mapOrigin;
    float edge=dot(d,normalize(vec3(.3,.91,.256)))-.408;
    vec4 cloud=texture2D(field,p*.499);
    float n=noise(p+cloud.gb*.151);
    float v=abs(edge+.117*(cloud.x-.5)+.044*(n-.5));
    float path=exp(-6.4*v)*(.124+.876*n);
    vec3 dust=mix(vec3(.13,.23,.51),accent,cloud.r);
    float jewels=stars(d,99.)*1.39+stars(d,209.)*.76;
    return dust*path*(.26+.46*pressure)+mix(vec3(.63,.78,1.),vec3(1.,.83,.65),n)*jewels*(1.+3.1*path);
  }

  // Perspective projected strips seen through the bottom of the aurora.
  vec3 curtain(vec3 d){
    vec2 uv=d.xz/max(.092,d.y);
    float t=seconds*.0042;
    vec2 s=uv*vec2(.089,.061)+mapOrigin;
    float eddy=noise(s+vec2(.04,t));
    float line=s.y+.122*sin(s.x*19.+t)+.067*eddy;
    float flick=noise(vec2(2.3*s.x+.44*line,t));
    float fall=abs(line-mapOrigin.y-.059);
    float body=exp(-26.*fall)*(.26+flick*.88);
    vec3 salvia=mix(accent,vec3(.38,.82,1.),.183+.44*eddy);
    return mix(salvia,vec3(.65,.16,.69),smoothstep(.02,.19,fall))*body*smoothstep(.052,.323,d.y);
  }

  vec3 celestial(vec3 sky,vec3 d){
    vec3 right=normalize(cross(vec3(0.,1.,0.),solar));
    vec3 up=cross(solar,right);
    float size=discSize;
    vec2 uv=vec2(dot(d,right),dot(d,up))/size;
    float r=length(uv);
    float edge=max(.006,fwidth(r)*.65);
    float disc=1.-smoothstep(1.-edge,1.+edge,r);
    float a=max(0.,dot(solar,d));
    float bloom=.63*pow(a,27.)+.31*pow(a,6.)+1.34*pow(a,192.);
    vec3 tone=glowTint;
    if(a<.19)return sky;
    if(body==1||body==2||body==3||body==5||body==6||body==7||body==9){
      float stone=.41*noise(uv*.112)+.35*noise(uv*.414)+.24*noise(uv*1.116);
      vec3 relief=normalize(vec3(uv,sqrt(max(.0,1.-r*r))));
      float shade=.32+.68*max(0.,dot(relief,normalize(vec3(-.41,.38,.76))));
      float mask=1.;
      if(body==2)mask=smoothstep(.97-edge,.97+edge,length(uv-vec2(.319,.207)));
      if(body==6){
        float stripe=uv.y*.83+.397*uv.x;
        stone=noise(vec2(stripe+.067*stone,.032*uv.x));
        shade=.02+.93*max(0.,dot(relief,normalize(vec3(.69,.26,.41))));
      }
      vec3 moon=tone*(1.11+1.39*stone)*shade;
      float phase=body==2?1.-smoothstep(.11,.64,1.-dark):1.;
      vec3 plate=mix(tone*8.,moon*mask+sky*(1.-mask),phase);
      sky=mix(sky,plate,disc);
      sky+=tone*bloom*mix(.43,.078,dark);
      if(body==6){
        vec2 ring=vec2(dot(uv,vec2(.91,-.42)),dot(uv,vec2(.42,.91)));
        float orbit=length(ring*vec2(1.,4.62));
        float belt=smoothstep(1.21,1.27,orbit)*(1.-smoothstep(1.97,2.14,orbit));
        float bands=.44+.4*noise(vec2(orbit,0.))+.11*sin(orbit*57.);
        sky+=tone*belt*bands*max(1.-disc,1.-step(.0,ring.y));
      }
      if(body==5){
        float peer=length(uv-vec2(-2.46+.31*passage,.53+.92*passage));
        sky+=accent*(.77*exp(-peer*1.9)+3.9*(1.-smoothstep(.401,.438,peer)));
      }
    }else if(body==4){
      float peer=length(uv-vec2(1.36-2.38*passage,.039));
      float occ=1.-smoothstep(1.-edge,1.+edge,peer);
      sky+=tone*(.07*bloom+disc*7.67);
      sky=mix(sky,highSky*.27,occ*max(.77,disc));
      sky+=tone*(exp(-abs(1.-r)*13.)+.31*exp(-abs(1.-r)*2.24));
    }else{
      sky+=tone*(bloom*.37+disc*6.8*shine+.81*exp(-r*1.81));
      if(body==8){
        float band=abs(r-1.53);
        float rays=pow(.5+.5*cos(24.*atan(uv.x,uv.y)+passage*1.6),8.);
        sky+=tone*(.73*exp(-band*46.)+rays*.43*exp(-3.4*abs(r-1.24)));
      }
    }
    return sky;
  }

  // Two decks move at different advection rates. The lower bank samples
  // an offset in the light direction for a bright edge and a deep base.
  vec3 vapour(vec3 d,vec3 sky){
    float h=max(.0,d.y);
    float inv=inversesqrt(d.y*d.y+.0058);
    vec2 p=mapOrigin+cameraPosition.xz*.000098+d.xz*inv*vec2(.133,.112);
    vec2 drift=vec2(.000937*seconds,.000228*seconds);
    vec2 upper=p*vec2(.49,1.36)+drift*.421;
    vec4 curl=texture2D(field,upper);
    float cirrus=noise(upper*2.3+curl.rg*.092);
    float haze=smoothstep(.41,.812,.39*curl.g+.26*curl.r+.35*cirrus);
    float align=clamp(dot(d,solar),0.,1.);
    vec3 silver=glowTint*(.19+.29*pow(align,4.)+1.54*pow(align,34.))*(1.-.76*dark);
    vec3 base=mix(highSky,fogTone,.37)*(.69+.31*dark);
    vec3 froth=mix(vec3(1.,1.04,1.1)*(1.-dark*.97),skyline,.47)+silver;
    sky=mix(sky,froth,haze*(.099+.401*overcast));
    vec2 low=p+drift;
    vec4 frill=texture2D(field,low*3.81);
    vec2 billow=low+(frill.xy-.5)*.039;
    vec4 bank=texture2D(field,billow);
    float change=texture2D(field,billow+solar.xz*.019).r;
    float core=dot(bank,vec4(.58,.17,.061,.019))+.129*frill.r+.041*frill.g;
    if(lightBudget>.5)core+=.109*(noise(billow*7.36+frill.gr*.161)-.5);
    float floor=.67-.37*overcast;
    float cloud=smoothstep(floor-.039,floor+.127,core);
    float shadow=smoothstep(-.31,.19,change-bank.r);
    vec3 rain=mix(base,froth,(1.-shadow)*.591+.21*frill.x);
    rain+=silver*(1.-cloud)*.98;
    return mix(sky,rain,cloud*(.39+.57*overcast)*smoothstep(.02,.125,h));
  }

  void main(){
    vec3 d=normalize(ray);
    float h=max(d.y,0.);
    float fade=exp(-h*4.61);
    vec3 sky=mix(highSky,skyline,fade);
    sky+=.13*skyline*pow(1.-abs(h-.14),16.);
    if(dark>.083||body==7)sky+=galaxy(d)*min(1.,dark+float(body==7)*.78)*smoothstep(.017,.246,h);
    if(body==3)sky+=curtain(d)*(.18+.82*dark);
    sky=celestial(sky,d);
    if(body==9){
      vec3 head=normalize(vec3(-.87+1.63*passage,.63-.49*passage,1.));
      float a=length(head-d);
      float u=max(.0,head.x-d.x);
      float trail=length(d.y-head.y-u*.29+.18*u*u);
      sky+=accent*exp(-128.*a)*4.67+accent*.43*exp(-120.*trail)*exp(-6.4*u)*step(.001,u)*max(.0,d.z);
    }
    if(h>.009)sky=vapour(d,sky);
    sky=mix(fogTone,sky,smoothstep(-.017,.057,d.y)*(1.-cloud));
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const noon=new T.Color(0xfff2d7)
const dim=new T.Color(0x7487b7)
const dusk=new T.Color(0x4c4264)
const clear=new T.Color(0xc9e4ff)

/** Lighting design is specified in three colour keys. The sun target
 * stays at street level to keep the game's moving shadow map centred. */
export function sky(w:World){
  const {site,setting:s}=w
  const L=site.light
  const keys=s.light.map(([t,b,f,g,n,h])=>({
    top:new T.Color(t),edge:new T.Color(b),fog:new T.Color(f),sun:new T.Color(g),dark:n,y:h,
  }))
  const settings=s.changes??[.036,.414,.55,.95]
  const discSize={sun:.047,moon:.072,crescent:.079,aurora:.046,eclipse:.139,binary:.082,
    planet:.179,nebula:.039,corona:.083,comet:.061,storm:.024}[s.sky]
  const body=['sun','moon','crescent','aurora','eclipse','binary','planet','nebula','corona','comet','storm'].indexOf(s.sky)
  const m=new T.ShaderMaterial({
    uniforms:{...w.brush,discSize:{value:s.disc??discSize},body:{value:body},mapOrigin:{value:new T.Vector2(w.rng.next(),w.rng.next())}},
    side:T.BackSide,depthWrite:false,
    vertexShader:/*glsl*/`
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 screen=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=screen.xyww;
      }
    `,
    fragmentShader:dome,
  })
  const roof=new T.Mesh(new T.BoxGeometry(2,2,2),m)
  roof.name='Weather · '+s.sky
  roof.frustumCulled=false
  roof.renderOrder=16
  site.root.add(reflect(roof))
  const ground=new T.Color(s.ground[1])
  w.play(w=>{
    const second=w.p>settings[2]
    const mix=second?w.rise(settings[2],settings[3]):w.rise(settings[0],settings[1])
    const a=second?keys[1]:keys[0],b=second?keys[2]:keys[1]
    const dark=L.dark=site.u.dark.value=lerp(a.dark,b.dark,mix)
    L.zenith.lerpColors(a.top,b.top,mix)
    L.horizon.lerpColors(a.edge,b.edge,mix)
    L.fog.lerpColors(a.fog,b.fog,mix)
    L.glow.lerpColors(a.sun,b.sun,mix)
    const az=(s.bearing??-.61)+.233*(w.p-.49)
    L.direction.set(Math.sin(az),lerp(a.y,b.y,mix),Math.cos(az)).normalize()
    L.sun.copy(L.glow).lerp(noon,.21-.137*dark)
    L.ambient.lerpColors(clear,dim,dark).lerp(L.horizon,.24)
    L.ground.lerpColors(ground,dusk,.39+.31*dark).lerp(L.horizon,.228)
    L.intensity=(3.84-2.59*dark)*(1-.33*w.brush.overcast.value)
    L.fill=1.91-.79*dark
    L.density=(s.haze??3.07)*.001*(.88+.26*w.brush.overcast.value)
    site.u.storm.value=s.wet??.21
  })
}
