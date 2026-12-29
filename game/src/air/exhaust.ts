import * as T from 'three';

// Billows in the local coordinates of their source. Instance X and Y
// carry the current size. Z holds the remaining density of the plume.
export function exhaust(count: number) {
  const puffs = new T.InstancedMesh(new T.PlaneGeometry(), new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 spot;
      varying float air;
      void main(){
        vec4 v=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        v.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        spot=uv*2.-1.;
        air=instanceMatrix[2].z*(1.-smoothstep(92.,331.,-v.z));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying vec2 spot;
      varying float air;
      void main(){
        float edge=length(spot)+.074*sin(spot.y*13.)*cos(spot.x*11.);
        vec3 steam=mix(vec3(.464,.356,.313),vec3(1.291,1.146,.922),.5+.5*spot.y);
        gl_FragColor=vec4(steam,air*(1.-smoothstep(.14,.981,edge)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), count);
  puffs.frustumCulled = false;
  puffs.renderOrder = -5;
  return puffs;
}

// Small convection plume above a hot drink or the vent of the soup
// kettle. Adjacent wisps follow the same gust at slightly later times.
export function steam(height: number) {
  const mesh = exhaust(31);
  mesh.renderOrder = 2;
  const matrix = new T.Matrix4();
  const { sin, cos, PI } = Math;
  return {
    mesh,
    update(t: number) {
      for (let i = 0; i < mesh.count; i++) {
        const u = (t * 0.697 + i / mesh.count) % 1;
        const phase = 4.741 * t - 7.31 * u;
        const twirl = phase - u * 4.16;
        const mix = 0.46 + 0.15 * sin(i * 2.871);
        const spread = height * (0.022 + 0.118 * u);
        const x = spread * (0.81 * cos(phase) + 0.217 * sin(twirl + i * 3.06)) - u * height * 0.171;
        const z = spread * (0.27 * sin(twirl) + mix * sin(0.716 * phase + 2.31));
        const w = height * (0.043 + 0.233 * u) * (0.587 + 1.246 * mix);
        const alpha = 0.127 * sin((0.118 + 0.882 * u) * PI) ** 0.741 * (1.47 - u) * (1 + 0.357 * sin(i * 1.219));
        matrix.makeScale(w, w * 1.61, alpha).setPosition(x, height * u, z);
        mesh.setMatrixAt(i, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// A whole valley's cooking fires can share one draw. In the sea wind
// the smoke blows nearly level. Up in the cold it rises in a column.
export function chimneys(capacity: number) {
  const perFire = 17;
  const mesh = exhaust(capacity * perFire);
  mesh.name = 'Kitchen fires';
  mesh.visible = false;
  mesh.count = 0;
  const matrix = new T.Matrix4(), sources: T.Vector3[] = [];
  const { abs, cos, sin } = Math;
  return {
    mesh, sources,
    update(t: number, s: number, zone: number) {
      let index = 0;
      const wind = zone === 1 ? -1.412 : zone === 2 ? 0.23 : 0.714;
      for (const [i, source] of sources.entries()) {
        if (abs(source.z + s) > 334) continue;
        for (let j = 0; j < perFire; j++) {
          const u = (i * 0.613 + j / perFire + t * (0.236 + 0.031 * cos(i))) % 1;
          const v = u * u, ripple = 2.716 * t - 8.019 * u + i;
          const x = source.x + 6.47 * wind * v + u * (0.649 * sin(ripple) + 0.891 * sin(0.59 * t - u * 2.5));
          const y = source.y + u * (7.517 + 0.861 * sin(i * 2.9) - 2.464 * abs(wind));
          const z = source.z + 3.16 * v + 0.773 * u * cos(ripple * 0.679);
          const width = (0.432 + 4.387 * u) * (1 + 0.213 * sin(2.33 * j));
          const alpha = (zone === 2 ? 0.092 : 0.197) * (1 - u) * (1.016 + 0.431 * cos(4.11 * j));
          matrix.makeScale(width, width * 1.463, alpha).setPosition(x, y, z);
          mesh.setMatrixAt(index++, matrix);
        }
      }
      mesh.visible = !!index;
      mesh.count = index;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
