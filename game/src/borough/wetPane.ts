// Millimetre highlights share the single glass pass. A moving pane
// carries its own beads and frost, including when seen from inside.
export const film=`
  vec3 grains(vec2 v){
    vec3 p=fract(vec3(v,v.x+1.673*v.y)*vec3(.1031,.1830,.1313));
    p+=dot(p,p.yxz+31.32);
    return fract((p.xxy+p.yzz)*p.zyx);
  }
  float value(vec2 v){
    vec2 i=floor(v),p=fract(v);
    p=p*p*(3.-2.*p);
    return mix(mix(seed(i),seed(i+vec2(1.,0.)),p.x),
      mix(seed(i+vec2(0.,1.)),seed(i+1.),p.x),p.y);
  }

  void frost(vec2 p,float fade,inout vec3 color,inout float alpha){
    vec2 seals=localPane.zw-abs(localPane.xy);
    float edge=min(seals.x,seals.y);
    if(edge>.19)return;
    float sill=1.-smoothstep(.055,.218,localPane.w+localPane.y);
    float fog=value(p*8.1)*.55+value(p*39.)*.28+value(p*92.)*.17;
    float ice=seed(floor(p*319.));
    float radius=(.044+.075*sill)*(.179+1.448*fog);
    float layer=1.-smoothstep(-.021,.052,edge-radius);
    float fern=value(vec2(p.x-p.y,p.x+p.y)*vec2(318.,57.));
    float crystals=smoothstep(.18,.858,layer*1.154+.375*(fern-.5))*(.46+.39*ice+.207*fern);
    float bloom=fade*climate.y*(.32*layer+.59*crystals);
    vec3 blue=mix(vec3(.431,.584,.719),vec3(1.13,1.18,1.26),.59*fog+.41*ice);
    color=mix(color,blue,bloom);
    alpha+=(1.-alpha)*bloom*(.47+.19*sill);
  }

  void rain(vec2 p,float fade,float pixel,inout vec3 color,inout float alpha){
    float wet=fade*(1.-smoothstep(.005,.015,pixel));
    if(wet<=0.)return;
    float time=climate.z;
    float blur=max(.00043,pixel*.514);
    float density=.243+.757*climate.x;
    vec2 address=floor(front.xz*.74)*.057;
    // The little drops remain pinned by surface tension, accumulating
    // at different rates until a passing rivulet sweeps them away.
    vec2 uv=p*29.7+vec2(.173*sin(p.y*56.),.186*cos(p.x*52.));
    vec3 dotSeed=grains(floor(uv)+address);
    vec2 local=(fract(uv)-.5-.596*(dotSeed.xy-.5))/29.7;
    local.y*=1.07-.21*dotSeed.z;
    local.x+=local.y*(.137*dotSeed.x-.0627);
    float slow=fract(dotSeed.x+time*(.043+.047*dotSeed.y));
    float age=smoothstep(.002,.177,slow)*(1.-smoothstep(.937,1.,slow));
    float group=seed(floor(uv*.219)+address);
    float spot=(.00143+.00416*dotSeed.z*dotSeed.z)*(.793+.315*group);
    float speck=age*smoothstep(.012,.412,group)*(1.-smoothstep(spot-blur,spot+blur,length(local)));
    // Larger beads run down individual shallow channels. Eccentricity
    // and the thin wet tail both grow above the moving waterline.
    float lane=floor(p.x*7.92);
    vec3 rhythm=grains(vec2(lane,5.3)+address);
    float travel=p.y+time*(.041+.126*rhythm.x)+.0043*sin(time*(3.+3.*rhythm.y));
    float row=travel*2.34+rhythm.z;
    vec3 sampleDrop=grains(vec2(lane,floor(row))+address);
    float bend=.0026*sin(p.y*63.62+lane)+.00092*cos(128.*p.y);
    vec2 q=vec2((fract(p.x*7.92)-.5-.621*(sampleDrop.x-.5))/7.92+bend,
      (fract(row)-.139)/2.34);
    float rad=.0038+.00453*sampleDrop.y;
    float film=1.-smoothstep(.06,.249,q.y);
    float trail=film*smoothstep(.0,.011,q.y);
    float line=(1.-smoothstep(.00047,.00172+blur,abs(q.x)))*trail;
    float live=smoothstep(sampleDrop.z-.26,sampleDrop.z+.36,density);
    speck*=1.-live*trail*(1.-smoothstep(rad,rad+.006,abs(q.x)));
    q.y*=.809-.281*smoothstep(0.,.014,q.y);
    float run=live*(1.-smoothstep(rad-blur,rad+blur,length(q)));
    if(pixel<.0032){
      vec2 pin=p*61.37;
      vec3 fleck=grains(floor(pin)+address);
      vec2 tiny=(fract(pin)-.5-.547*(fleck.xy-.5))/61.37;
      float r=.00069+.00113*fleck.z;
      float mist=.713*(1.-smoothstep(.0014,.0032,pixel))*smoothstep(.22,.91,group);
      float bead=mist*(1.-smoothstep(r-blur,r+blur,length(tiny)));
      if(bead>speck){spot=r;local=tiny;speck=bead;}
    }
    float mask=wet*max(max(run,speck*density),line*live*.39);
    if(mask<=.001)return;
    vec2 dir=run>.09?q/rad:local/spot;
    float glint=1.-smoothstep(.014,.597,length(dir-vec2(-.371,.413)));
    float lens=smoothstep(.067,.683,-dir.y);
    vec3 shine=vec3(.101,.164,.229)*(.513+.44*line)+vec3(1.14,1.34,1.61)*glint;
    shine+=vec3(.313,.417,.541)*lens;
    color=mix(color,.251*color+shine,mask);
    alpha+=(1.-alpha)*mask*.482;
  }
`
