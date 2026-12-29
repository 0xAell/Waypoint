// Ray through a kilometre-high bank. Work in fixed world coordinates
// so the apparent wind and self-shadow agree in mirrors and on water.
export const clouds=/*glsl*/`
  #if !defined(ORISON) && !defined(PELAGOS)
    uniform vec2 cloudOrigin;
    uniform float lightBudget;

    float mass(vec2 cell,float up,float level){
      vec2 shear=vec2(-.011,.018)*up;
      vec4 a=textureLod(field,cell+shear,level);
      mat2 turn=mat2(1.43,1.85,-1.85,1.43);
      vec2 shift=(a.rg-.5)*.051+vec2(.081,.031)*up;
      vec4 b=textureLod(field,turn*cell+shift,level+.75);
      float core=dot(a,vec4(.53,.134,.029,.017));
      float billow=dot(b,vec4(.164,.083,.034,.009));
      float fall=.181*smoothstep(.49,1.04,up);
      float floorLine=.088*(1.-smoothstep(.01,.297,up));
      return core+billow-fall-floorLine;
    }

    vec3 cumulus(vec3 d,vec3 upper){
      // A curved horizon closes the slab towards grazing angles.
      float inv=inversesqrt(d.y*d.y+.0031);
      vec2 course=d.xz*inv;
      float base=max(381.,1720.-cameraPosition.y);
      vec2 skyPos=cameraPosition.xz*.000094+cloudOrigin;
      skyPos+=vec2(.00046,.000183)*seconds;
      vec2 track=course*.000094;
      // At grazing incidence the lowest cloud deck already accounts
      // for most of the optical depth. Resolve that part of the slab and
      // integrate a texture footprint as wide as a march step.
      float girth=654.*(.44+.56*smoothstep(.12,.71,d.y));
      float footprint=max(length(track)*girth*.106,length(fwidth(track))*(base+270.));
      float level=clamp(log2(.67+footprint*193.),.0,4.18);
      vec4 bend=textureLod(field,skyPos+track*base,level);
      base+=96.*(bend.r-.5)+42.*(bend.g-.5);
      // Smaller billows ride on the facing edge of the bank. Evaluate
      // these once on a continuous surface, avoiding stripes at the
      // discrete integration depths along a low sight line.
      vec2 face=skyPos+track*(base+girth*.221);
      vec4 curl=texture2D(field,face*3.91+vec2(seconds*.00021,.113));
      vec4 foam=texture2D(field,face*9.73+curl.gb*.108);
      float fray=dot(curl,vec4(.273,.163,.079,.025));
      fray+=dot(foam,vec4(.26,.121,.061,.018))-.5;
      float visible=smoothstep(.029,.171,d.y);
      if(visible<.001)return upper;
      float alignment=max(.0,dot(d,solar));
      vec3 rim=glowTint*(.11+.32*pow(alignment,6.)+1.67*pow(alignment,56.));
      vec3 underside=mix(highSky,fogTone,.352)*(.77-.27*storm);
      vec3 milk=vec3(1.04,1.08,1.1)*(1.-dark*.956);
      vec3 silver=mix(milk,skyline,.36)+rim;
      float limit=.492-.084*storm;
      vec2 lightGap=solar.xz*.0158;
      float cling=.627*sqrt(inv);
      float through=1.;
      vec3 scattered=vec3(0.);
      for(int i=0;i<8;i++){
        float up=(float(i)+.5)*.125;
        vec2 at=skyPos+track*(base+girth*up);
        float body=mass(at,up,level)+.183*fray;
        float sunward=mass(at+lightGap,up+.16,level+.29)-.077*fray;
        float middle=smoothstep(limit-.031,limit+.146,body);
        float shadow=smoothstep(limit-.026,limit+.12,sunward);
        float fringe=smoothstep(-.035,.091,body-sunward);
        float light=.109+.287*up+.39*fringe+.297*(1.-shadow);
        vec3 tone=mix(underside,silver,min(1.,light));
        tone+=rim*(1.-middle)*(.79+.51*fringe);
        float haze=1.-exp(-middle*cling);
        scattered+=tone*through*haze;
        through*=1.-haze;
      }
      vec3 bank=scattered*(1.+.214*fray)+through*upper;
      return mix(upper,bank,visible*.981);
    }
  #endif
`
