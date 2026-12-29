// All angles are seen from the ground. A planet is a unit sphere at its
// apparent range. The same solar vector lights its day side, the rings,
// the mountains, the puddles and the people standing at the stop.
export const orbit=/*glsl*/`
  #if defined(ORISON) || defined(PELAGOS)
  float terrainNoise(vec2 p){
    vec4 a=texture2D(field,p*.23);
    vec4 b=texture2D(field,p*.551+a.xy*.012);
    return dot(a,vec4(.38,.171,.08,.021))+dot(b,vec4(.216,.084,.039,.01));
  }

  vec3 galaxy(vec3 sky,vec3 d){
    vec3 plane=normalize(vec3(.39,.54,-.67));
    float band=dot(plane,d);
    vec2 p=vec2(d.z+.41*d.x,d.y+.53*d.z-.46*d.x);
    float drift=terrainNoise(p*2.84);
    float dust=terrainNoise(p*7.3+drift*.21);
    float bright=exp(-5.7*abs(band+drift*.44-.21));
    float coal=1.-.67*smoothstep(.47,.72,dust);
    vec3 nebula=mix(vec3(.24,.048,.102),vec3(.052,.15,.316),drift)*coal;
    return sky+nebula*bright*max(0.,drift*1.93-.31)*(.45+dark);
  }

  float cavity(vec2 p,vec2 sun){
    vec2 cell=floor(p),a=fract(p);
    float height=0.;
    for(int i=-1;i<=1;i++){
      for(int j=-1;j<=1;j++){
        vec2 b=vec2(float(i),float(j));
        vec3 r=texture2D(field,(cell+b+.5)/256.).zww;
        vec2 q=a-b-.14-r.xy*.72;
        float radius=.068+.287*r.z;
        float u=length(q)/radius;
        float rim=exp(-abs(u-1.)*9.);
        float shade=dot(sun,q)/radius;
        height+=rim*(.19+max(0.,shade)*.56)-.34*(1.-smoothstep(.71,.94,u))*(1.+shade);
      }
    }
    return height;
  }

  vec3 rocky(vec3 sky,vec3 d,vec3 c,vec3 base,vec3 rim,float molten){
    float z=dot(c,d);
    if(z<.0)return sky;
    vec3 offset=d*z-c;
    float k=1.-dot(offset,offset);
    float width=max(.002,fwidth(k)*.65);
    vec3 glow=rim*exp(-max(0.,-k)*4.87)*.14;
    if(k< -width)return sky+glow;
    vec3 n=normalize(offset-d*sqrt(max(.0,k)));
    float latitude=dot(n,vec3(.27,.87,-.41));
    vec2 uv=n.xy+vec2(.23*n.z,.14*n.x);
    float grit=terrainNoise(uv*2.63+latitude*.064);
    float basin=terrainNoise(uv*1.27+.15*grit);
    float pits=cavity(uv*5.3,solar.xy)+.45*cavity(uv*13.8+vec2(2.36,4.81),solar.xy);
    float layer=smoothstep(.38,.53,basin+.22*(grit-.5));
    vec3 rock=base*(.61+.64*layer)*(.48+grit+.77*pits);
    float light=dot(n,solar)+.11*pits;
    float branch=1.-smoothstep(.003,.033,abs(grit-.34));
    float vein=branch*(1.-smoothstep(.35,.52,basin));
    float side=1.-max(0.,-dot(n,d));
    float day=smoothstep(-.12,.5,light);
    vec3 col=rock*(.057+day*(.37+.74*max(0.,light)));
    col+=vec3(1.,.163,.03)*vein*(1.-day*.61)*molten;
    col+=rim*(.61*pow(side,3.)+.54*pow(side,12.))*(.37+.63*day);
    col+=glow*.28;
    return mix(sky+glow,col,smoothstep(-width,width,k));
  }
  #endif

  #ifdef ORISON
  float ringDensity(float r){
    float wide=smoothstep(1.28,1.61,r)*(1.-smoothstep(2.22,2.49,r));
    float dust=smoothstep(1.13,1.22,r)*(1.-smoothstep(2.68,2.71,r))*.11;
    float gap=smoothstep(.017,.031,abs(r-1.931))*smoothstep(.005,.013,abs(r-2.24));
    float band=.48+.11*sin(r*41.)+.079*sin(r*119.)+.033*sin(r*298.)+.13*texture2D(field,vec2(r*.67,.07)).g;
    return clamp(dust+wide*gap*band*1.15,.0,.96);
  }

  vec3 giant(vec3 sky,vec3 d){
    vec3 c=normalize(vec3(-.207,.19,1.))*7.16;
    float t=dot(c,d);
    if(t<3.)return sky;
    vec3 axis=normalize(vec3(.216,.95,.09));
    vec3 transverse=normalize(cross(axis,vec3(0.,0.,1.)));
    vec3 meridian=cross(axis,transverse);
    float den=dot(d,axis);
    float tr=dot(c,axis)/max(.001,den);
    vec3 ring=d*tr-c;
    float radius=length(ring);
    vec3 disk=d*t-c;
    float k=1.-dot(disk,disk);
    float width=max(.003,fwidth(k)*.6);
    vec3 haze=vec3(.217,.741,1.31)*exp(-max(0.,-k)*11.);
    vec3 col=sky+haze*.227;
    float front=t-sqrt(max(0.,k));
    if(k> -width){
      vec3 n=normalize(d*front-c);
      float phi=dot(n,axis);
      float hour=atan(dot(n,meridian),dot(n,transverse))*.15915494;
      vec2 wind=vec2(hour+seconds*.00038,phi)*vec2(.72,1.39);
      vec2 gyre=vec2(dot(n,transverse)-.516,phi+.191)*vec2(4.92,11.);
      float lens=exp(-dot(gyre,gyre));
      float twist=atan(gyre.y,gyre.x);
      float wisp=terrainNoise(wind*vec2(2.3,.52));
      float stormRing=sin(9.*length(gyre)+twist*1.8+2.72*wisp)*lens;
      float jet=phi+.086*(wisp-.45)+.071*lens+.049*stormRing;
      vec4 folds=texture2D(field,vec2(wind.x*.25,jet*1.68)+wisp*.037);
      float clouds=dot(folds,vec4(.42,.33,.17,.08));
      float belts=.45*sin(13.*jet+.34)+.33*sin(32.*jet-.67)+.20*cos(79.*jet);
      float band=smoothstep(-.61,.54,belts+.67*(clouds-.5));
      vec3 deep=vec3(.026,.141,.236);
      vec3 blue=mix(deep,vec3(.216,.552,.687),clouds);
      vec3 pearl=mix(vec3(.361,.226,.188),vec3(1.12,.87,.53),clouds);
      vec3 albedo=mix(blue,pearl,band);
      albedo=mix(albedo,vec3(.54,.197,.102),clamp(.64*lens+.55*stormRing,.0,1.));
      float noon=dot(n,solar);
      float pass=-dot(n,axis)/dot(solar,axis);
      float shade=pass>0.?1.-.74*ringDensity(length(n+solar*pass)):1.;
      float sun=smoothstep(-.08,.27,noon)*(.22+.89*max(0.,noon))*shade;
      float edge=pow(1.-max(0.,-dot(n,d)),3.);
      vec3 planet=albedo*(.086+sun*1.27)+haze*(.056+.64*edge);
      col=mix(col,planet,smoothstep(-width,width,k));
    }
    if(tr<front||k<.0){
      float alpha=ringDensity(radius);
      float closest=dot(-ring,solar);
      float eclipse=closest>0.?smoothstep(.944,1.034,length(ring+closest*solar)):1.;
      vec3 tint=mix(vec3(.64,.564,.431),vec3(1.03,.86,.741),alpha);
      tint*=.235+.91*eclipse;
      col=mix(col,tint,alpha);
    }
    return col;
  }

  vec3 celestial(vec3 sky,vec3 d){
    vec3 col=giant(sky,d);
    col=rocky(col,d,normalize(vec3(.243,.207,-1.))*6.95,vec3(.373,.487,.648),vec3(.263,.622,.82),.86);
    col=rocky(col,d,normalize(vec3(.085,.182,-1.))*18.2,vec3(.91,.71,.56),vec3(.91,.501,.189),.05);
    col=rocky(col,d,normalize(vec3(.474,.155,.85))*33.,vec3(.56,.498,.43),vec3(.8,.67,.53),.21);
    return col;
  }
  #endif

  #ifdef PELAGOS
  vec3 aurora(vec3 d){
    float az=atan(d.x,d.z);
    float roll=.23+.18*sin(az*3.+.15*sin(seconds*.216))+.084*cos(5.*az+seconds*.012);
    float n=texture2D(field,d.xz*.45+seconds*.00084).g;
    float lift=d.y-roll-.068*n;
    vec4 rip=texture2D(field,d.xz*vec2(1.77,.18)+vec2(d.y*.085,seconds*.0021));
    float fold=dot(rip,vec4(.32,.37,.167,.143));
    float sheet=smoothstep(-.068,.038,lift)*exp(-max(0.,lift)*6.14);
    float glint=exp(-abs(lift+.012)*34.);
    vec3 tint=mix(vec3(.042,.768,.697),vec3(.481,.181,.846),smoothstep(-.02,.18,lift));
    return tint*(.51*sheet+.22*glint)*fold*(.38+.62*dark)*smoothstep(.011,.21,d.y);
  }

  vec3 celestial(vec3 sky,vec3 d){
    vec3 rose=vec3(.911,.48,.31),ivory=vec3(1.,.716,.542);
    vec3 col=rocky(sky,d,normalize(vec3(-.185,.215,1.))*8.14,rose,ivory,0.);
    col=rocky(col,d,normalize(vec3(-.062,.148,1.))*13.11,vec3(.051,.15,.24),vec3(.08,.93,1.17),0.);
    col=rocky(col,d,normalize(vec3(.051,.197,-1.))*8.4,vec3(.54,.481,.82),vec3(.77,.59,1.23),0.);
    col=rocky(col,d,normalize(vec3(.323,.298,-1.))*13.89,rose,ivory,.045);
    return col+aurora(d);
  }
  #endif
`
