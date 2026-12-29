import * as T from 'three'
import type {Pin,World} from './world'

/** The sphere only bounds the computation. The projected shape follows
 * the view from the actual seat, mirrors and puddles independently.
 *
 * Integrate in units of the critical impact parameter. For a ray in
 * Schwarzschild coordinates, |r × v| = b and r'' = -1.5 Rs b² r / |r|⁵.
 * A bounded leapfrog approximation is enough here. Sample every crossing
 * of a thin tilted disc so the rear rim wraps above and below the shadow.
 * No scene capture, raster backdrop or camera-wide postprocess is needed. */
export function lensing(w:World,pins:Pin[],power:(w:World)=>number,opening:(w:World)=>number){
  const level={value:1},radius={value:4}
  w.play(w=>{level.value=power(w);radius.value=4.11+1.67*opening(w)})
  const mat=w.site.material(new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{...w.brush,level,radius},
    vertexShader:/*glsl*/`
      varying vec3 shell,eye;
      varying vec2 depthPlane;
      void main(){
        mat4 m=modelMatrix*instanceMatrix;
        shell=position;
        eye=transpose(mat3(m))*(cameraPosition-m[3].xyz)/dot(m[0].xyz,m[0].xyz);
        mat4 camera=projectionMatrix*viewMatrix*m;
        gl_Position=camera*vec4(position,1.);
        // Ordinary opaque geometry can fly between the camera and the
        // light. Place the luminous plane inside the numerical shell.
        depthPlane=mix(gl_Position.zw,camera[3].zw,.761);
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec3 shell,eye;
      varying vec2 depthPlane;
      uniform sampler2D field;
      uniform float level,seconds,radius;
      const vec3 axis=vec3(-.236433,.962727,.131959);

      vec3 pull(vec3 p,float k){
        float a=inversesqrt(dot(p,p));
        return -p*(k*a*a*a*a*a);
      }
      void material(inout vec4 sum,vec3 hit,vec3 travel){
        float r=length(hit);
        if(r<1.087||r>3.573)return;
        float a=atan(hit.x,hit.z);
        float w=seconds*.081-r*r*.19;
        vec2 ring=vec2(a/6.283185-w,r+.037*sin(3.*a-w*23.));
        vec3 ch=textureLod(field,ring*vec2(1.,2.31),1.).rgb;
        vec3 streak=textureLod(field,ring*vec2(2.,4.71)+ch.r*.017,2.).rgb;
        float arc=.59+.19*sin(21.*r+2.*a-5.*w+ch.b*3.)+
                     .19*sin(38.*r-3.*a-7.*w+ch.r*4.);
        float fire=(.49+.83*ch.b+.51*streak.g)*arc;
        float k=smoothstep(1.087,1.26,r)*(1.-smoothstep(1.43,3.573,r));
        float blue=smoothstep(1.41,2.89,r+.21*sin(2.*a-w*11.));
        vec3 colour=mix(vec3(1.,.193,.041),vec3(.026,.371,1.),blue);
        float speed=dot(normalize(cross(axis,hit)),-normalize(travel));
        float light=1.23-.52*speed;
        vec3 glow=(colour+.211*fire*fire)*fire*light*light*.93;
        float opacity=clamp(k*(.61+fire*.59),0.,1.)*(1.-sum.a);
        sum+=vec4(glow*level,1.)*opacity;
      }
      void main(){
        float fade=1.-smoothstep(83.,158.,length(eye));
        vec3 v=normalize(shell-eye),p=shell/radius;
        float b=length(cross(p,v));
        if(fade<.001||b>3.91)discard;
        float k=.57735027*b*b;
        vec3 a=pull(p,k);
        vec4 sum=vec4(0.);
        float r=length(p);
        for(int i=0;i<28;i++){
          float h=min(.93,.234*r);
          vec3 q=p+(v+.5*h*a)*h;
          float s=dot(p,axis),t=dot(q,axis);
          if(s*t<=0.)material(sum,mix(p,q,s/(s-t)),v);
          r=length(q);
          if(r<.387){
            sum+=vec4(.001,.0005,.003,1.)*(1.-sum.a);
            break;
          }
          if((r>3.79&&dot(v,q)>0.)||sum.a>.997)break;
          vec3 an=pull(q,k);
          v+=.5*h*(an+a);
          a=an;
          p=q;
        }
        float photon=exp(-abs(b-.983)*109.);
        float halo=.23*exp(-abs(b-.983)*7.39);
        float rim=clamp(photon+halo,0.,1.);
        vec3 light=mix(vec3(.12,.53,1.),vec3(1.,.33,.089),smoothstep(-1.,1.,v.x*2.+shell.x/radius));
        sum.rgb+=light*(2.53*photon+halo)*level;
        sum.a+=rim*(1.-sum.a);
        if(sum.a<.004)discard;
        gl_FragDepth=.5+.5*depthPlane.x/depthPlane.y;
        gl_FragColor=vec4(sum.rgb/sum.a,fade*sum.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  w.piece('Bent light',pins,(_b,l)=>l.ball(24,0xffffff,[0,0,0],1,43),{far:174,emission:mat,cast:false,receive:false})
}
