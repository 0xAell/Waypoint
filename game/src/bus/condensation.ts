import * as T from 'three';

// Condensate is on the INNER pane. Only heat and air exchange remove
// it. The two heater outlets clear their columns first, so the driver
// sees the corners return last. No screen-space effect in outside views.
export function condensation(side = false) {
  const width = side ? 1.058 : 2.182,
    height = side ? 0.756 : 1.05;
  const film = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.FrontSide,
      uniforms: {
        size: { value: new T.Vector2(width, height) },
        film: { value: 0 },
        heat: { value: 0 },
        light: { value: 0 },
        lateral: { value: side ? 1 : 0 },
      },
      vertexShader: `
   varying vec2 at;
   void main(){
    at=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }
  `,
      fragmentShader: `
   varying vec2 at;
   uniform vec2 size;
   uniform float film,heat,light,lateral;
   float fleck(vec2 q){
     q = fract(q*vec2(.10314,.12729));
     q += dot(q,q.yx+33.33);
     return fract((q.x+q.y)*q.y);
   }
   void main(){
    vec2 p=abs(at-.5)*size;
    float radius=mix(.176,.123,lateral);
    vec2 frame=p-size*.5+radius;
    float edge=min(max(frame.x,frame.y),0.)+length(max(frame,vec2(0.)))-radius;
    if(edge>-.003 || (lateral<.5 && p.x<.035))discard;
    float grain=fleck(floor(at*vec2(680.,438.)));
    float cold=1.-smoothstep(.013,.216,-edge);
    float jet=1.-smoothstep(.045,.255+.158*at.y,abs(p.x-.613));
    jet*=(1.-lateral)*heat*(.99-.54*at.y);
    float haze=clamp(film*(1.+.72*cold+.17*grain)-jet*.73,0.,1.);
    // Even a neglected screen must leave traffic signals readable.
    float a=haze*(.207+.274*cold+.041*grain)*smoothstep(.003,.014,-edge);
    gl_FragColor=vec4(mix(vec3(.796,.845,.87),vec3(.26,.358,.47),light),a);
   }`,
    }),
  );
  film.renderOrder = 7;
  film.userData.glass = true;
  film.name = side ? 'Mist on inner side window' : 'Mist on inner screen';
  film.visible = false;
  if (side) {
    film.position.set(-1.224, 1.678, -4.65);
    film.rotation.y = Math.PI / 2;
  }
  return film;
}
