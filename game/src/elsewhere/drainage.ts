// Service covers sit flush with both wheel tracks. Their lips, bolt
// holes and opposing herringbone teeth share a footprint in metres.
export const drainage=/*glsl*/`
  float inset(vec2 p,vec2 size,float f){
    vec2 q=abs(p)-size;
    return 1.-smoothstep(-.52*f,.52*f,max(q.x,q.y));
  }
  vec3 iron(float wear){
    #if defined(PAST)
      return mix(vec3(.051,.035,.028),vec3(.216,.149,.116),wear);
    #elif defined(EMBER)
      return mix(vec3(.061,.046,.048),vec3(.326,.196,.091),wear);
    #elif defined(TIDE)
      return mix(vec3(.035,.077,.081),vec3(.162,.247,.228),wear);
    #else
      return mix(vec3(.049,.063,.082),vec3(.223,.247,.252),wear);
    #endif
  }
  void drains(vec2 p,float edge,float span,float aa,float wear,
              inout vec3 tone,inout float spec,inout float spill){
    if(aa>.23)return;
    float f=1.-smoothstep(.055,.23,aa);
    vec2 slot=vec2(edge-.28,min(p.y,span-p.y)-5.98);
    vec2 cap=p-vec2(2.76,span*.5);
    if(abs(slot.x)<.46&&abs(slot.y)<.59){
      float body=inset(slot,vec2(.244,.386),aa);
      float frame=inset(slot,vec2(.219,.359),aa);
      float open=inset(slot,vec2(.177,.325),aa);
      float bars=stripe(periodic(slot.y,.054),.016,aa);
      float lip=stripe(periodic(slot.y+.013,.054),.004,aa);
      float rail=stripe(abs(slot.x)-.086,.012,aa);
      float eyelet=length(abs(slot)-vec2(.194,.332));
      float bolt=1.-smoothstep(.01-aa*.51,.014+aa*.51,eyelet);
      float ribs=(.072+.984*max(bars,rail)+.68*lip);
      vec3 metal=iron(wear)*(.17+.89*frame-.92*bolt);
      float panel=frame-.3*open;
      metal*=mix(1.,ribs,open)+.18*panel;
      tone=mix(tone,metal,body*f);
      spec=mix(spec,.38,body*f);
      spill*=1.-body*f;
    }
    if(dot(cap,cap)<.28){
      float r=length(cap);
      float body=1.-smoothstep(.386-aa*.57,.386+aa*.57,r);
      float rim=stripe(r-.35,.013,aa);
      float bead=stripe(r-.323,.008,aa)+stripe(r-.132,.009,aa);
      float screw=stripe(length(abs(cap)-vec2(.199,.15)),.017,aa);
      float inside=1.-smoothstep(.276-aa*.5,.282+aa*.5,r);
      vec2 teeth=mat2(.7071,.7071,-.7071,.7071)*cap;
      float hatch=stripe(periodic(teeth.x,.061),.009,aa)+stripe(periodic(teeth.y,.061),.009,aa);
      float blank=stripe(r,.111,aa);
      float bar=inset(cap,vec2(.085,.023),aa);
      vec3 metal=iron(wear)*(.78+.61*bead+.38*inside*hatch*(1.-blank)+.58*bar);
      metal*=1.-.89*max(screw,rim);
      tone=mix(tone,metal,body*f);
      spec=mix(spec,.41,body*f);
    }
  }
`
