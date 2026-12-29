import * as T from 'three';
import { film, silver } from '../elsewhere/film';
import type { Site } from '../elsewhere/site';
import type { Sky } from '../world/sky';
import { bodies, type Body } from './chart';

function sheet(b: Body) {
  // Each separate ring has its own absolute level, UVs remain in metres.
  const ring = b.points.map(([x, z]) => new T.Vector2(x, z));
  const tris = T.ShapeUtils.triangulateShape(ring, []);
  const g = new T.BufferGeometry().setFromPoints(b.points.map(([x, z]) => new T.Vector3(x, b.level, z)));
  g.setIndex(tris.flat());
  return g;
}

export function lookingGlass(root: T.Group, sky: Sky) {
  let body: Body | undefined;
  const site: Pick<Site, 'root' | 'time' | 'small' | 'prepare' | 'cleanup'> = {
    root,
    small: false,
    time: 0,
    prepare: [],
    cleanup: [],
  };
  const image = film(site, (n, c) => {
    n.set(0, 1, 0);
    c.set(0, body?.level ?? 0, 0);
    return !!body;
  });
  const reach = { value: 60 };
  const current = { value: -99 },
    time = { value: 0 },
    night = { value: 0 },
    sun = { value: new T.Vector3() };
  const sheets = bodies.map((b) => {
    const mat = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: {
        ...image,
        reach,
        current,
        time,
        night,
        sun,
        level: { value: b.level },
        mist: { value: sky.fog.color },
      },
      vertexShader: `
       varying vec3 p;
       void main(){
         p=position;
         gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       }`,
      fragmentShader: `
       uniform float current,reach,time,night,level;
       uniform vec3 mist,sun;
       varying vec3 p;
       ${silver}
       vec2 wind(vec2 k,float rate){
         return k*0.022*cos(dot(p.xz,k)+rate*time)/max(1.,length(k)*.59);
       }
       void main(){
         vec3 v=cameraPosition-p;
         float d=length(v);
         v/=max(d,.01);
         vec2 waves=wind(vec2(1.4,.9),1.3)+wind(vec2(5.1,1.15),1.88)+wind(vec2(-1.4,7.),2.44);
         waves+=wind(vec2(12.,5.),3.97)*(1.-smoothstep(16.,79.,d));
         waves+=wind(vec2(22.,-5.),6.63)*.57*(1.-smoothstep(6.,38.,d));
         vec3 n=normalize(vec3(waves.x,1.,waves.y));
         vec3 r=reflect(-v,n);
         float glint=max(dot(r,sun),0.);
         float f=clamp(dot(v,n),0.,1.);
         vec3 body=mix(vec3(.026,.083,.074),vec3(.013,.052,.061),smoothstep(0.,36.,d))*(1.-night*.78);
         vec3 reflected=mix(mist,vec3(.091,.185,.32)*(1.-night*.91),.14+.8*clamp(r.y,0.,1.));
         if(abs(current-level)<.01)
           reflected=mix(reflected,reflection(p,waves*vec2(.049,.112),reflected),1.-smoothstep(36.,57.,reach));
         vec3 rgb=mix(body,reflected,.176+.724*pow(1.-f,3.3));
         rgb+=vec3(1.24,.98,.52)*(pow(glint,65.)*.37+pow(glint,570.)*2.8)*(1.-night*.93);
         gl_FragColor=vec4(mix(rgb,mist,1.-exp(-d*d*.000014)),1.);
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
       }`,
    });
    const m = new T.Mesh(sheet(b), mat);
    m.name = b.name + ' · water';
    root.add(m);
    return m;
  });
  const f = new T.Frustum(),
    vp = new T.Matrix4();
  const bounds = bodies.map(
    (b) => new T.Box3(new T.Vector3(b.west, b.level, b.north), new T.Vector3(b.east, b.level, b.south)),
  );
  return {
    update(z: number, t: number, small: boolean, reduced: boolean) {
      site.small = small;
      site.time = t;
      time.value = reduced ? 0 : t;
      night.value = sky.night;
      sun.value.subVectors(sky.sun.position, sky.sun.target.position).normalize();
      for (const [i, b] of bodies.entries()) sheets[i].visible = z >= b.north - 422 && z <= b.south + 422;
    },
    render(renderer: T.WebGLRenderer, cam: T.PerspectiveCamera, eco: boolean) {
      f.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const i = bounds.findIndex(
        (b, i) => sheets[i].visible && b.distanceToPoint(cam.position) < 57 && f.intersectsBox(b),
      );
      reach.value = i >= 0 ? bounds[i].distanceToPoint(cam.position) : 60;
      body = bodies[i];
      current.value = body?.level ?? -99;
      for (const render of site.prepare) render(renderer, cam, eco);
    },
  };
}
