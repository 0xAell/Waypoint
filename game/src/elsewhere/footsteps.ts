// Stamped soles in a path cut between the marker poles and the trees.
// Work in metres so a print stays planted as the lens or road changes.
export const footsteps=/*glsl*/`
  float boot(vec2 ground,float stride,float way,float aa,float drift,float ice){
    float count=floor(ground.y/stride);
    float t=(count+.5)*stride;
    float foot=mod(count,2.)*2.-1.;
    float phase=t*.221;
    float path=way+.2*cos(phase)+.09*sin(t*.72);
    float roll=-.0442*sin(phase)+.0648*cos(t*.72)+.117*foot;
    vec2 p=ground-vec2(path+.084*foot,t);
    p=mat2(1.,roll,-roll,1.)*p;
    float toe=length(vec2(p.x/(.067+.006*foot),p.y/.105-.48));
    float heel=length(vec2(p.x/.052,p.y/.061+1.44));
    float distance=min(heel,toe)*.061-.061+.008*(ice-.5);
    float welt=stripe(distance-.007,.006,aa);
    float tread=1.-smoothstep(-aa,.006+aa,distance);
    float notch=stripe(periodic(p.y-abs(p.x)*.36,.029),.005,aa);
    float grooves=(1.-smoothstep(.008,.023,aa))*notch;
    float printDepth=.79+.2*sin(t*1.89);
    return drift*printDepth*(tread*(.72+.23*grooves)-.16*welt);
  }
  float packing(float curb,float z,float grain,float wet,float aa){
    if(curb<1.13||curb>4.29||aa>.12)return .0;
    float f=1.-smoothstep(.028,.12,aa);
    float fresh=boot(vec2(curb,z),.59,1.69,aa,.86+.13*wet,grain);
    float old=boot(vec2(curb,-z),.52,3.62,aa,smoothstep(.34,.81,wet),grain);
    return f*(fresh+old);
  }
`
