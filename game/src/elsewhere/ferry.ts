const north=-3117,south=193,radius=65.56,center=-105,speed=7.13
const reach=south-north,bend=Math.PI*radius
export const lakeRun=2*(reach+bend)/speed
export const steamers=[1298,2721,3906,5297,6870]

/** Distance along the same closed passage, including both turning
 * basins. Restoring a duty needs only the road clock to resume service. */
export function positionAt(time:number,offset:number){
  const d=(time*speed+offset)%(lakeRun*speed)
  if(d<reach)return {x:center+radius,z:south-d,dx:0,dz:-1}
  const returning=d>=reach+bend
  if(returning&&d<2*reach+bend)return {x:center-radius,z:north+d-reach-bend,dx:0,dz:1}
  const angle=(d-(returning?2:1)*reach)/radius
  const s=Math.sin(angle),c=Math.cos(angle)
  return {x:center+radius*c,z:(returning?south:north)-radius*s,dx:-s,dz:-c}
}

/** Disturb both the reflection normal and the albedo. The stem throws
 * an opening V, then the screw leaves a widening path of aerated water.
 * The fine noise and the wake train travel at different speeds. */
export const lakeWake=/*glsl*/`
  #ifdef VESPER
    uniform vec4 launches[3];
    float crossing(vec2 p,vec4 a,vec4 b,inout vec2 slope){
      float spray=0.;
      float pixel=length(fwidth(p));
      for(int i=0;i<3;i++){
        vec2 d=p-launches[i].xy;
        if(dot(d,d)>16641.)continue;
        vec2 heading=launches[i].zw;
        vec2 side=vec2(heading.y,-heading.x);
        float x=dot(d,side),z=dot(d,heading);
        float r=abs(x),behind=11.5-z;
        float w=behind*.29+clamp(.49*behind,.0,1.64);
        float tail=smoothstep(-.6,1.3,behind)*(1.-smoothstep(38.,116.,behind));
        float wing=r-w;
        float margin=wing+(.44*a.g+.5*b.r-.47)*1.78;
        float widening=2.17+max(.0,-z)*.036;
        float width=1.-smoothstep(.19,1.49,(r+.9*(b.r-.5)+1.46*(a.y-.5))/widening);
        float froth=width*(1.-smoothstep(-9.7,-4.8,z))*(1.-smoothstep(12.,88.,-z));
        float crest=exp(-abs(margin)*.71)*tail;
        float bow=exp(-.71*abs(margin+.36))*smoothstep(-.42,.55,behind)*(1.-smoothstep(4.,14.,behind));
        float foam=clamp(.66*froth+.72*crest,0.,1.);
        float boil=smoothstep(.28,.89,.47*b.g+.32*a.b+.21*b.r);
        spray+=foam*(.22+.79*boil)+bow*(.36+.64*boil);
        float train=smoothstep(-26.,-6.,wing)*(1.-smoothstep(-3.,1.,wing));
        float wave=sin(wing*2.22+.17*behind+1.29*a.g+.75*b.x-seconds*.81);
        float fade=1.-smoothstep(1.03,3.4,pixel);
        slope+=(side*sign(x)-.33*heading)*wave*train*tail*fade*.069;
        slope+=(b.xy-.5)*.21*foam;
      }
      return spray;
    }
  #endif
`
