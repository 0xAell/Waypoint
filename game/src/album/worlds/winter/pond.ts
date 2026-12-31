import * as T from 'three';
import { silver } from '../../../elsewhere/film';
import { smooth } from '../../../core/math';
import type { World } from '../world';
import { centre, origin, radius, reach, surfaceY } from './veranda';

/** The last blade on each boot supplies a contact shadow even if a small
 * display or low power mode has turned off the regular road reflection. */
export function pond(w: World) {
  const getDir = new T.Vector3();
  const mix = { value: 0 };
  const feet = Array.from({ length: 4 }, () => new T.Vector3(100, 100, 100));
  const glass = w.film;
  if (glass)
    glass.local = (normal, p, camera) => {
      const z = camera.position.z - origin.z;
      const d = centre + origin.x - camera.position.x;
      const facing = -camera.getWorldDirection(getDir).x;
      // Blend out at oblique angles so a stroll along the side of Fifth
      // never changes the mirror height under the coach.
      mix.value =
        smooth(0.2, 4.24, d) * smooth(21, 12, d) * smooth(18, 10, Math.abs(z)) * smooth(-0.21, 0.48, facing);
      if (mix.value < 0.001) return false;
      normal.set(0, 1, 0);
      p.set(origin.x, surfaceY, origin.z);
      return true;
    };
  const material = new T.ShaderMaterial({
    uniforms: {
      ...w.brush,
      ...glass?.lens,
      winterView: mix,
      boot: { value: feet },
      rim: { value: new T.Vector2(reach, radius) },
    },
    vertexShader: /* glsl */ `
      varying vec2 skate;
      varying vec3 land;
      void main(){
        skate=position.xy;
        vec4 p=modelMatrix*vec4(position,1.);
        land=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader:
      silver +
      /* glsl */ `
      uniform vec3 skyline,highSky,solar,glowTint,fogTone;
      uniform vec2 rim;
      uniform sampler2D field;
      uniform float dark,fogRate,winterView;
      uniform vec3 boot[4];
      varying vec2 skate;
      varying vec3 land;
      // Broken, curved blade cuts at several radii. Separate the icy
      // powder in the grooves from the white flecks frozen underneath.
      float cut(float d,float aa){
        float a=max(.011,aa*.6);
        return .012/a*(1.-smoothstep(.001,a+.011,abs(d)));
      }
      float scratch(vec2 q,float aa){
        float arc=length(vec2(max(abs(q.x)-4.12,0.),q.y));
        float a=cut(arc-3.026,aa)+cut(arc-3.184,aa);
        float b=cut(arc-4.08,aa)+cut(arc-4.291,aa);
        float c=cut(length(q+vec2(.65,.63))-3.27,aa);
        float d=cut(length(q-vec2(4.,-1.44))-2.92,aa);
        return a+b+c+d;
      }
      void main(){
        vec3 eyeRay=normalize(land-cameraPosition);
        float dist=length(land-cameraPosition);
        vec2 q=skate;
        vec2 edge=rim-abs(q);
        float wall=min(edge.x,edge.y);
        vec3 broad=texture2D(field,q*.043+vec2(.7,.3)).rgb;
        vec3 grain=texture2D(field,q*.38+broad.rg*.19).rgb;
        vec3 thin=texture2D(field,q*2.8).rgb;
        float aa=length(fwidth(q));
        float swirl=scratch(q+(grain.rg-.5)*.045,aa)*(.04+.71*grain.r*grain.r);
        // Low snow by the kickboards catches a little light. Reflected
        // faces survive a soft transverse blur across the rougher edge.
        float powder=1.-smoothstep(.03,1.04,wall+.47*(broad.r-.5)+.33*(grain.g-.5));
        vec3 frost=mix(vec3(.062,.114,.151),vec3(.355,.496,.667),.65*broad.r+.35*grain.g);
        frost*=.86+.19*thin.r+.05*grain.b;
        frost=mix(frost,vec3(.6,.77,.91),.66*powder);
        frost+=vec3(.33,.36,.39)*swirl;
        vec2 ripple=(grain.rg-.5)*vec2(.009,.004)+(thin.br-.5)*.0027;
        vec3 n=normalize(vec3(ripple.x,1.,ripple.y));
        vec3 r=reflect(eyeRay,n);
        float fresnel=pow(1.-clamp(-eyeRay.y,0.,1.),3.);
        vec3 sky=mix(skyline,highSky,smoothstep(.06,.87,r.y));
        sky+=.64*glowTint*pow(max(0.,dot(r,solar)),73.);
        vec3 sheen=sky;
        if(hasImage>.5&&winterView>.001){
          vec2 blur=vec2(.0017,.0043)*(.67+.69*grain.g);
          vec3 face=.52*reflection(land,ripple,sky)+
            .24*reflection(land,ripple+blur,sky)+.24*reflection(land,ripple-blur,sky);
          sheen=mix(sky,face,winterView);
        }
        vec3 light=vec3(1.);
        float shade=0.;
        for(int i=0;i<4;i++){
          vec2 v=q-boot[i].xy;
          float d=dot(v,v),h=boot[i].z;
          shade+=max(0.,1.-h*2.7)*(.4*exp(-5.*d)+.6*exp(-74.*d));
        }
        light*=1.-.77*min(.91,shade);
        light*=mix(.54,1.,smoothstep(.0,.37,wall));
        // Soft amber pools beneath the lamps, past the ends of the rail.
        vec2 off=vec2(min(abs(abs(q.x)-9.93),abs(abs(q.x)-3.31)),min(abs(q.y-5.84),abs(q.y+5.84)));
        vec3 lamp=vec3(.234,.093,.025)*exp(-.269*dot(off,off));
        vec3 total=frost*mix(vec3(.94,.86,.76),vec3(.263,.317,.453),dark)+lamp;
        total*=light;
        total+=sheen*(.228+.41*fresnel)*(1.-.68*powder);
        float haze=1.-exp(-dist*dist*fogRate*fogRate);
        gl_FragColor=vec4(mix(total,fogTone,haze),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  // Local plane coordinates run along the long side and away from
  // the street. The artist can compare blade coordinates directly.
  const floor = new T.Mesh(new T.PlaneGeometry(reach * 2, radius * 2), material);
  floor.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ');
  floor.position.set(origin.x, surfaceY, origin.z);
  floor.name = 'Old ice';
  w.site.root.add(floor);
  w.site.move.push(() => {
    floor.visible = w.site.focus.distanceToSquared(floor.position) < 138 * 138;
  });
  return feet;
}
