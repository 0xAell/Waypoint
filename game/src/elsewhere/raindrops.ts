// Expanding capillary waves at fixed points in the paving. Return the
// radial slope for both the lit normal and the mirror, plus the sparkle
// of the impact itself. Distant rings fade at their sampling limit.
export const raindrops=/*glsl*/`
  #ifdef ROAD_FILM
    uniform float lightBudget;
    vec3 strike(vec2 p,float size,float px,float t){
      vec2 cell=p/size;
      vec2 ix=floor(cell);
      vec3 seed=fract(vec3(ix.xyx)*vec3(.1031,.1137,.1039));
      seed+=dot(seed,seed.zxy+19.17);
      vec3 rnd=fract((seed.xxy+seed.yxx)*seed.zyx);
      float epoch=floor(rnd.x+t);
      float age=fract(rnd.x+t);
      vec2 center=.5+(fract(rnd.yz+epoch*vec2(.685,.416))-.5)*.40;
      vec2 to=(fract(cell)-center)*size;
      float d=length(to);
      float radius=(.216+.067*rnd.y)*size*sqrt(age);
      float w=max(.0032,px*.53);
      float wave=d-radius;
      float a=1.-smoothstep(.004,w+.009,abs(wave));
      float b=1.-smoothstep(.002,w+.006,abs(wave+.021));
      float flash=(1.-smoothstep(.008,w+.012,d))*(1.-smoothstep(.0,.17,age));
      float attenuation=(.47+.53*rnd.z)*(1.-smoothstep(.0,1.,age));
      vec2 slope=to/max(.005,d)*(.132*a-.086*b)*attenuation;
      return vec3(slope,.31*flash+(.096*a-.025*b)*attenuation);
    }
    vec3 raindrop(vec2 p,float wet){
      float px=length(fwidth(p));
      float visible=1.-smoothstep(.014,.075,px);
      if(lightBudget<.5||storm<.5||seconds<=.0||visible<=.0)return vec3(0.);
      vec3 broad=strike(p,.54,px,seconds*1.718);
      mat2 wind=mat2(.8,.6,-.6,.8);
      vec3 fine=strike(wind*p+vec2(124.7,.613),.379,px,seconds*2.163);
      fine.xy=transpose(wind)*fine.xy;
      return (broad+.69*fine)*visible*(.34+.66*wet);
    }
  #endif
`
