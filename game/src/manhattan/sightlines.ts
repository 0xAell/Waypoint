import * as T from 'three';

/** Avoid looking through a signal head when following from outside.
 * The signal, timetable and roof share batches, so clip only near
 * fragments for the eye being used. Rear lenses and reflections see the
 * complete street, and all six lamp states still update normally. */
export class Sightlines {
  private readonly eye = { value: new T.Vector4(0, 0, 0, 0) };
  private readonly original = new Map<T.Mesh, T.Material>();
  private readonly copies = new Map<T.Material, T.Material>();
  disposed = false;
  get range() {
    return this.eye.value.w;
  }
  constructor(root: T.Group) {
    root.traverse((mesh) => {
      if (!(mesh instanceof T.Mesh) || Array.isArray(mesh.material)) return;
      const base = mesh.material;
      this.original.set(mesh, base);
      let copy = this.copies.get(base);
      if (!copy) {
        copy = base.clone() as T.Material;
        const originalKey = base.customProgramCacheKey();
        copy.customProgramCacheKey = () => 'waypoint-approach-2-' + originalKey;
        copy.onBeforeCompile = (program, renderer) => {
          base.onBeforeCompile(program, renderer);
          program.uniforms.viewEye = this.eye;
          program.fragmentShader =
            'uniform vec4 viewEye;\n' +
            program.fragmentShader.replace(
              '#include <clipping_planes_fragment>',
              /*glsl*/ `
            #include <clipping_planes_fragment>
            if(viewEye.w>0. && distance(cameraPosition,viewEye.xyz) < .005) {
               float zEye=1./max(gl_FragCoord.w, .000001);
               float pass=smoothstep(viewEye.w-.84, viewEye.w+.73, zEye);
               float cell=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
               if (pass<=cell) discard;
            }
          `,
            );
        };
        this.copies.set(base, copy);
      }
      mesh.material = copy;
    });
  }
  view(cam: T.Camera, range: number) {
    const { x, y, z } = cam.position;
    this.eye.value.set(x, y, z, range);
  }
  dispose() {
    for (const [mesh, material] of this.original) mesh.material = material;
    for (const copy of this.copies.values()) copy.dispose();
    this.original.clear();
    this.copies.clear();
    this.disposed = true;
  }
}
