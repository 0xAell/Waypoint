// Pressed snow on both sides of the edge of the pavement. Both shaders
// address the furrows in metres so they continue across the texture seam.
export const snowLane = /*glsl*/ `
  uniform vec4 winterStop;
  vec3 rakePath(vec3 snow,vec2 p,vec2 fleck){
    if(winterStop.w<=.0)return snow;
    vec2 g=winterStop.xy-p;
    if(abs(g.y)>9.3||g.x<1.2||g.x>33.4)return snow;
    float d=g.x,along=g.y-winterStop.z;
    float side=abs(g.y);
    float ridge=abs(along+.11*sin(.57*d)+.053*(fleck.y-.5));
    float street=smoothstep(2.2,4.9,d)*(1.-smoothstep(12.7,13.7,d));
    float width=1.25+.57*(1.-smoothstep(3.1,10.3,d));
    float clearing=(1.-smoothstep(width-.23,width+.07,ridge))*street;
    float pile=(1.-smoothstep(.03,.39,abs(ridge-width-.1)))*street;
    float score=(.57+.43*fleck.x)*sin(6.71*along+sin(.58*d))*.093;
    vec3 blue=vec3(.73,.76,.83)+score;
    snow*=mix(vec3(1.),blue,clearing);
    snow+=vec3(.089,.099,.13)*pile;
    // Wind shelter at the foot of the pickets, verandah and stone base.
    vec2 office=max(abs(g.yx-vec2(0.,22.61))-vec2(5.,3.16),0.);
    vec2 deck=max(abs(g.yx-vec2(0.,17.79))-vec2(5.94,1.76),0.);
    vec2 ramp=max(abs(vec2(along,d-14.41))-vec2(1.52,1.73),0.);
    float fence=min(abs(side-winterStop.w),abs(d-30.94));
    float within=smoothstep(2.99,4.,d)*(1.-smoothstep(7.65,8.57,side))*(1.-smoothstep(31.,31.67,d));
    float post=length(vec2(abs(along)-2.12,d-5.18));
    float pier=min(length(ramp),min(length(office),length(deck)));
    float shade=1.-smoothstep(.0,.48,post);
    shade=max(shade,within*(1.-smoothstep(.02,.79+.14*fleck.r,fence))*.77);
    shade=max(shade,.32*(1.-smoothstep(.0,1.86,pier))+.63*(1.-smoothstep(.0,.42,pier)));
    return snow*(1.-vec3(.77,.73,.61)*shade);
  }
`;
