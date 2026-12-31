import * as T from 'three';
import { elevation } from '../../../manhattan/line';
import { drop } from '../ground';
import type { Pin, World } from '../world';

/**
 * Window light falls through two sash bars, past a pair of boots, onto
 * the swept snow. One draw for the whole avenue. The land follows the
 * surveyed rise of each block, the cabin sills stay level. Moving a
 * lamp with the spectator would make the shadows skate across the snow.
 */
export function kitchen(w: World, houses: Pin[], power: (w: World) => number) {
  const vertices: number[] = [],
    chart: number[] = [],
    order: number[] = [];
  const corner = new T.Vector3();
  const y = 0.17 - drop('snow');
  for (const { matrix } of houses) {
    const i = vertices.length / 3;
    for (const d of [-7.1, 14])
      for (const x of [-9.6, 9.6]) {
        corner.set(x, 0, d).applyMatrix4(matrix);
        vertices.push(corner.x, elevation(corner.z) + y, corner.z);
        chart.push(x, d);
      }
    order.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(chart, 2));
  g.setIndex(order);
  const hearth = { value: 0 };
  w.play(clock => {
    hearth.value = Math.max(0, power(clock));
  });
  const mat = new T.ShaderMaterial({
    uniforms: { ...w.site.u, hearth },
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: /* glsl */ `
      varying vec2 pane;
      varying vec3 ground;
      void main(){
        pane=uv;
        ground=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 pane;
      varying vec3 ground;
      uniform sampler2D field;
      uniform float dark,hearth,fogRate;
      // A band of amber light with two soft bars. Penumbra widens
      // with distance from the glass and with the pixel footprint.
      float beam(float x,float z,float width,float blur){
        float t=max(z,0.);
        float cone=width+t*.16;
        float y=abs(x);
        float penumbra=blur+.052*t;
        float frame=1.-smoothstep(cone-penumbra,cone+penumbra,y);
        float gap=mix(.44,1.,smoothstep(.035,.086+penumbra,y));
        float bar=mix(.54,1.,smoothstep(.045,.137+penumbra,abs(t-2.1)));
        return frame*gap*bar*smoothstep(-.18,.11,z)*(1.-smoothstep(.6,5.19,t));
      }
      void main(){
        float dist=length(cameraPosition-ground);
        vec2 grain=texture2D(field,ground.xz*.63).rg-.5;
        float fine=length(fwidth(pane));
        vec2 card=pane+.13*grain;
        vec2 walls=max(abs(card)-vec2(4.04,3.43),vec2(0.));
        float edge=length(walls);
        float fall=1.-smoothstep(.1,3.12,edge);
        float base=1.-smoothstep(0.,.66,edge);
        float x=abs(card.x);
        float z=card.y-3.44;
        // A footpath narrows into two staggered sets of footprints.
        float path=card.x-.34*sin(z*.71)+.075*max(0.,z);
        float snow=smoothstep(.25,1.25,z)*(1.-smoothstep(6.,10.35,z));
        float trail=1.-smoothstep(.55,.96+.13*grain.x,abs(path));
        float stepY=fract(z*.77)-.5;
        vec2 boot=abs(vec2(path-.155,stepY)) * vec2(7.,5.);
        vec2 back=abs(vec2(path+.155,abs(stepY)-.5)) * vec2(7.,5.);
        float steps=1.-smoothstep(.3,1.2,min(length(boot),length(back)));
        float shade=.55*base+.38*fall+.11*sqrt(fall);
        shade+=snow*(.21*trail+.42*steps*(1.-smoothstep(.13,.49,fine)));
        // Kitchen door, matching pair of front windows and the two
        // casements on either side, all taken from the timber elevations.
        float soft=.11+min(.36,fine*.58);
        float light=beam(x-2.44,z,.68,soft)+.42*beam(card.x,z-.34,.53,soft);
        light+=.62*beam(abs(card.y)-1.79,x-4.04,.57,soft);
        light+=.31*fall*smoothstep(-3.25,3.41,card.y);
        float stepsGlow=length(vec2(card.x,card.y-4.11));
        light+=.65*(1.-smoothstep(.05,2.56,stepsGlow));
        float haze=exp(-fogRate*fogRate*dist*dist)*(1.-smoothstep(64.,144.,dist));
        vec3 lit=vec3(1.,.46,.164)*light*(.41+.32*grain.y)*hearth*(.19+.81*dark);
        // Premultiplied emission and contact in one pass. Snow grain,
        // shade from trees and the original depth buffer all survive.
        gl_FragColor=vec4(lit*haze,min(.87,shade)*haze);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const film = new T.Mesh(g, mat);
  film.name = 'Kitchen light on snow';
  film.renderOrder = -4;
  w.site.root.add(film);
}
