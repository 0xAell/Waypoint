import {Vector4} from 'three'

export const capacity=10
export const range=147
export const lifetime=4.23
export function impacts(){
  return {
    breaks:{value:0},crowns:{value:Array.from({length:capacity},()=>new Vector4())},
    launch:{value:new Vector4(0,0,0,0)},basket:{value:new Vector4()},
    track:{value:Array.from({length:7},()=>new Vector4())},
  }
}

/** Displace each reflected ray, then whiten the break. The horizontal
 * scale is in metres. Every ring is spent before the nearest pile. */
export const washes=/*glsl*/`
  #ifdef PELAGOS
    uniform vec4 crowns[${capacity}];
    uniform int breaks;
    uniform vec4 launch,basket,track[7];
    float wash(vec2 p,vec4 detail,inout vec2 slope){
      vec2 local=p-launch.xy;
      if(dot(launch.zw,launch.zw)<.5||dot(local,local)>539.)return 0.;
      vec2 across=vec2(launch.w,-launch.z);
      float x=dot(local,across),z=dot(local,launch.zw);
      // Two stems part the sea. Find the closest point on the last
      // seconds of the actual stern track as the skiff turns.
      float bow=3.18-z;
      float side=abs(x)-.71-.243*bow;
      float edge=abs(side+.367*(detail.x-.5));
      float v=smoothstep(-.17,.43,bow)*(1.-smoothstep(2.13,8.03,bow));
      float trail=v*track[0].z*(1.-smoothstep(.023,.39,edge));
      float tail=.0;
      for(int j=0;j<6;j++){
        vec4 a=track[j],b=track[j+1];
        vec2 segment=b.xy-a.xy;
        float t=clamp(dot(p-a.xy,segment)/max(.00001,dot(segment,segment)),0.,1.);
        vec4 hit=mix(a,b,t);
        float distanceToLine=length(hit.xy-p)+.394*(detail.y-.5);
        float width=.77+.693*hit.w;
        float foam=1.-smoothstep(.166,width,distanceToLine);
        tail=max(tail,foam*(1.-hit.w)*hit.z);
      }
      float ripple=1.-smoothstep(.251,.941,distance(p,basket.xy));
      ripple*=1.-smoothstep(.041,.59,abs(basket.z));
      float turbulence=.481*trail+.76*tail+.539*ripple;
      vec4 mist=texture2D(field,vec2(.31,.216)*p+seconds*.109);
      slope+=across*sign(x)*.101*trail+(mist.rg-.5)*.293*turbulence;
      return turbulence*smoothstep(.189,.811,.44*mist.r+.32*mist.b+.24*detail.x);
    }
    float turbulence(vec2 p,vec4 detail,inout vec2 slope){
      float total=wash(p,detail,slope);
      for(int i=0;i<${capacity};i++){
        if(i>=breaks)break;
        vec2 delta=p-crowns[i].xy;
        float d2=dot(delta,delta);
        if(d2>50.)continue;
        float t=crowns[i].z;
        float scale=crowns[i].w;
        float fade=1.-smoothstep(.51,${lifetime},t);
        float d=sqrt(d2);
        float reach=(.423+6.037*(1.-exp(-.811*t)))*scale;
        vec4 air=texture2D(field,p*.463+.097*t+.063*detail.xy);
        float s=d-reach+.732*(detail.r-.5)+.263*(detail.b-.5)+.153*(air.r-.5);
        s+=.163*delta.x*delta.y/max(.01,d);
        float shoulder=1.-smoothstep(.023,.461,abs(s));
        float second=1.-smoothstep(.03,.29,abs(s+.964));
        float core=(1.-smoothstep(.0,reach,d))*exp(-.731*t);
        float wall=shoulder+.363*second;
        float fall=fade*smoothstep(.0,.114,t);
        float tilt=sin(9.78*s)*.24*wall+(detail.a-.5)*.91*core;
        slope+=delta*(tilt*fall/max(.08,d));
        float holes=smoothstep(.323,.707,detail.g*.361+air.x*.33+air.z*.309);
        total+=fall*(wall*(.046+.589*holes)+core*(.091+.79*air.y));
      }
      return total;
    }
  #endif
`
