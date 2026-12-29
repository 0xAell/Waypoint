import * as T from 'three'
import {atmosphere} from './horizon'
import {scatter,type Pin} from './props'
import type {Site} from './site'

export const lip=.624
export const outlet=.582
const header=/*glsl*/`
  varying vec3 spray;
  varying vec2 flow;
  varying float duration;
  float pulse(float d){
    return .5+.5*sin(6.28*d);
  }
`

/** Time since leaving the spillway is sqrt(2h/g). Sampling the texture
 * by age keeps thick streams together and stretches streaks as they fall. */
export function waterfall(site:Site,positions:Pin[]){
  const sheet=new T.PlaneGeometry(1,1,28,12)
  const {uv,position}=sheet.attributes
  for(let i=0;i<position.count;i++){
    const angle=(uv.getX(i)-.5)*2.58
    const radius=outlet+(1-uv.getY(i))*.079
    position.setXYZ(i,Math.cos(angle)*radius,uv.getY(i)*lip,Math.sin(angle)*radius)
  }
  const curtain=new T.ShaderMaterial({
    uniforms:site.u,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:atmosphere+header+/*glsl*/`
      void main(){
        float width=length(instanceMatrix[0].xyz);
        float height=length(instanceMatrix[1].xyz);
        float angle=(uv.x-.5)*2.58;
        float t=1.-uv.y;
        spray=(instanceMatrix*vec4(position,1.)).xyz;
        float flight=sqrt(2.*t*${lip}*height/9.81);
        float phase=instanceMatrix[3].z*.318;
        vec2 breeze=vec2(sin(seconds*1.41+phase+angle*2.),cos(seconds+angle+flight));
        spray.xz+=(vec2(.49,.26)+breeze*.21)*t*flight;
        flow=vec2(width*angle+phase,flight);
        duration=t;
        gl_Position=projectionMatrix*viewMatrix*vec4(spray,1.);
      }
    `,
    fragmentShader:atmosphere+header+/*glsl*/`
      void main(){
        vec4 fall=texture2D(field,flow*vec2(.073,.447)-vec2(0.,seconds*.447));
        vec4 cloudlet=texture2D(field,flow*vec2(.136,.91)-vec2(0.,seconds*.91));
        vec4 jet=texture2D(field,vec2(.031*flow.x,.31));
        float pour=smoothstep(.346,.638,jet.r*.66+jet.g*.29+.12*jet.b);
        float grain=dot(fall,vec4(.39,.31,.19,.11));
        float air=dot(cloudlet,vec4(.45,.41,.09,.05));
        float lower=smoothstep(.78,.989,duration);
        float edge=(.5+.48*pulse(flow.x*.943+cloudlet.x*.283));
        float veil=smoothstep(.13,.78,grain*.61+air*.24+edge*.12+.12*lower);
        float opacity=clamp(.73*veil+.27*lower,0.,.95)*(.131+.85*pour);
        float glitter=smoothstep(.67,.89,.76*grain+.24*air);
        float side=max(0.,dot(normalize(spray-cameraPosition),solar));
        vec3 white=mix(vec3(.439,.641,.727),vec3(.882,.957,.947),air);
        white*=.87+.81*pow(side,2.)+glitter*2.11;
        vec3 color=mix(white,vec3(.114,.689,.938)*(.49+.53*veil+lower*.73),dark*.93);
        float d=length(spray-cameraPosition);
        float haze=1.-exp(-fogRate*fogRate*d*d);
        color=mix(color,fogTone,max(cloud,haze));
        gl_FragColor=vec4(color,opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  curtain.forceSinglePass=true
  scatter(site,'Irrigation curtain',sheet,curtain,positions,{far:521,receive:false,mirror:true})
  const foam=new T.ShaderMaterial({
    uniforms:site.u,transparent:true,depthWrite:false,
    vertexShader:atmosphere+header+/*glsl*/`
      void main(){
        flow=position.xz;
        spray=(instanceMatrix*vec4(position,1.)).xyz;
        spray.y+=.045;
        duration=length(instanceMatrix[0].xyz);
        gl_Position=projectionMatrix*viewMatrix*vec4(spray,1.);
      }
    `,
    fragmentShader:atmosphere+header+/*glsl*/`
      void main(){
        float angle=abs(atan(flow.y,flow.x));
        float gate=1.-smoothstep(1.14,1.49,angle);
        float d=abs(length(flow)-.688)*duration;
        vec4 a=texture2D(field,spray.xz*.21+seconds*.041);
        vec4 b=texture2D(field,spray.xz*.47-seconds*.106);
        float fine=.38*a.x+.21*a.z+.23*b.y+.18*b.x;
        float edge=pulse(d*.62-fine-seconds*1.43);
        float body=smoothstep(.156,.84,fine+.39-.219*d+edge*.12);
        float line=smoothstep(.76,.993,edge)*.18*(1.-smoothstep(1.4,5.,d));
        vec3 col=mix(vec3(.779,.939,.99),vec3(.027,.568,.711),dark);
        float distanceToEye=length(spray-cameraPosition);
        float air=1.-exp(-fogRate*fogRate*distanceToEye*distanceToEye);
        gl_FragColor=vec4(mix(col,fogTone,max(cloud,air)),gate*(body+line));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const landing=new T.PlaneGeometry(1.21,2.2).rotateX(-Math.PI*.5).translate(.457,0,0)
  const wake=scatter(site,'Orchard spray',landing,foam,positions,{far:319,receive:false})
  wake.renderOrder=1
}
