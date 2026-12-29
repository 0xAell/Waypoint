import {coast} from './shelf'

// Sample the chart in geographic space. The margin dissipates before
// the edge texels could repeat out to the horizon.
export const littoral=/*glsl*/`
  #ifdef PELAGOS
    uniform sampler2D shelf;
    vec2 chartAt(vec2 p){
      vec2 at=(p-vec2(${coast.left}.,${coast.top}.))/vec2(${coast.width*coast.step}.,${coast.height*coast.step}.);
      vec2 edge=smoothstep(vec2(0.),vec2(.031,.009),min(at,1.-at));
      vec2 q=texture2D(shelf,at).rg;
      q.r=q.r*31.875-4.;
      return mix(vec2(41.,1.),q,edge.x*edge.y);
    }

    // An image of a bent edge may cross several reflected pixels inside
    // one water fragment. Filter on its two screen-space derivatives.
    vec3 roughMirror(vec3 point,vec2 bend,vec3 backup){
      if(hasImage<.5||distance(eye,cameraPosition)>.075)return backup;
      vec4 projected=lens*vec4(point,1.);
      vec2 center=.5+.5*projected.xy/max(.051,projected.w)+bend;
      vec2 dx=clamp(dFdx(center)*.414,vec2(-.022),vec2(.022));
      vec2 dy=clamp(dFdy(center)*.414,vec2(-.039),vec2(.039));
      vec2 bound=smoothstep(vec2(0.),vec2(.09),min(center,1.-center));
      vec2 a=dx*1.34+dy*.73+vec2(.0027,-.0034);
      vec2 b=dy*1.32-dx*.71+vec2(-.00195,.0031);
      vec3 cap=vec3(1.37);
      vec3 col=min(cap,texture2D(image,center).rgb)*.28;
      col+=(min(cap,texture2D(image,center-a).rgb)+min(cap,texture2D(image,center+a).rgb))*.18;
      col+=(min(cap,texture2D(image,center-b).rgb)+min(cap,texture2D(image,center+b).rgb))*.18;
      return mix(backup,col,bound.x*bound.y*step(.05,projected.w));
    }

    vec3 floorLight(vec2 p,vec3 view,vec3 up,float depth,float daylight){
      vec3 under=refract(view,up,.749);
      vec2 ground=p+under.xz*depth/max(.28,-under.y);
      vec4 sand=texture2D(field,ground*.047);
      vec4 stone=texture2D(field,ground*.213+.098*sand.z);
      float bright=.417*sand.x+.301*sand.y+.187*stone.r+.095*stone.a;
      float moss=smoothstep(.417,.641,bright);
      vec3 bottom=mix(vec3(.44,.647,.497),vec3(.027,.21,.194),moss);
      vec2 flow=vec2(.017,-.024)*seconds;
      vec4 a=texture2D(field,ground*.093+flow);
      vec4 b=texture2D(field,ground.yx*.087-flow*.74+(a.yx-.5)*.119);
      vec2 fold=abs(a.xy-.5+.37*(b.yz-.5));
      float width=min(fold.x,.314*fold.x+.736*fold.y);
      float foldGain=1.-smoothstep(.005,.081,width);
      float fine=1.-smoothstep(.073,.84,length(fwidth(ground)));
      float caustic=foldGain*fine*(.37+.71*b.r);
      vec3 absorb=exp(-vec3(.761,.227,.164)*depth);
      bottom*=.607+.297*sand.b+.291*stone.b+caustic*1.73;
      return bottom*absorb*daylight;
    }

    vec3 strait(vec2 p,vec3 look,vec3 n,vec3 mirror,float fresnel,float shore,
      float light,vec3 wind,vec4 sea,vec4 wavelet,float sun,float range){
      float incidence=max(0.,dot(n,solar));
      float daylight=(1.-dark*.912-storm*.251)*(.38+.62*light)*(.73+1.09*incidence);
      float level=shore+(sea.g-.5)*3.7+(sea.x-.5)*2.13;
      float depth=1.073+smoothstep(-1.,28.,level)*9.81+1.33*sea.b+.68*wind.x;
      float shallow=1.-smoothstep(1.,29.,level);
      vec3 under=mix(vec3(.005,.068,.118),vec3(.009,.31,.317),shallow);
      float visible=(1.-smoothstep(4.,11.,depth))*smoothstep(.12,.674,-look.y);
      vec3 refraction=floorLight(p,look,n,depth,daylight);
      vec3 col=under*daylight*(.659+.578*sea.r)+refraction*visible;
      float f=.113+.697*fresnel;
      col=mix(col,mirror*(.749+.251*light),f);
      float shade=.59+.41*light;
      vec4 cells=texture2D(field,p*.187-wind.xy*.025+vec2(.037,-.011)*seconds);
      vec4 air=texture2D(field,p.yx*.44+.104*cells.xy-seconds*.018);
      float thin=.324*cells.x+.238*cells.y+.167*air.x+.13*air.y+.141*air.w;
      float wave=wind.x+.14*(sea.x-.5);
      float white=smoothstep(.281,.496,wave)*smoothstep(.418,.668,thin);
      float edge=max(0.,shore-1.62*wave+1.327*(cells.r-.5));
      float wash=(1.-smoothstep(.19,4.728,edge))*(.241+.526*sea.r);
      float strand=abs(edge-1.543-1.274*wave-.593*wavelet.g);
      float curl=1.-smoothstep(.129,.691,strand);
      float holes=smoothstep(.309,.649,thin);
      float froth=holes*(wash+.237*curl)+white*.431;
      float fire=smoothstep(.611,.818,thin+.124*wavelet.g)*shallow;
      col+=vec3(.016,.559,.373)*fire*(.096+.387*dark);
      vec3 surf=mix(vec3(.694,1.047,1.031)*daylight,vec3(.036,.889,.754),dark*.86);
      col+=surf*froth*shade;
      float flare=.266*pow(sun,168.)+4.327*pow(sun,2341.);
      col+=glowTint*flare*light*(1.-smoothstep(214.,479.,range));
      return col;
    }
  #endif
`
