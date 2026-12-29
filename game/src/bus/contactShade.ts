import * as T from 'three';

// The front of a button is one triangle fan, and the switch panel itself
// is just two triangles. Compute the soft falloff per fragment so that a
// fingertip can travel across either without snapping between vertices.
// Receivers share one point in station space, including during handover.
export class ContactShade {
  readonly point = new T.Vector3(0, 0, 5);
  private readonly finishes = new Map<T.Material, T.Material>();
  constructor(private readonly station: T.Matrix4) {}

  follow(local: T.Vector3, tip: T.Group) {
    this.point.copy(local).applyQuaternion(tip.quaternion).add(tip.position);
  }
  clear() {
    this.point.set(0, 0, 5);
  }

  receive<M extends T.Material>(original: M): M {
    const cached = this.finishes.get(original);
    if (cached) return cached as M;
    const surface = original.clone();
    surface.onBeforeCompile = (shader, renderer) => {
      original.onBeforeCompile(shader, renderer);
      shader.uniforms.fingerPad = { value: this.point };
      shader.uniforms.stationWorld = { value: this.station };
      shader.vertexShader =
        `
        uniform vec3 fingerPad;
        uniform mat4 stationWorld;
        varying vec3 fromGlove;
      ` +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        fromGlove = (modelMatrix * vec4(transformed,1.0) -
                     stationWorld * vec4(fingerPad,1.0)).xyz;
      `,
        );
      shader.fragmentShader =
        'varying vec3 fromGlove;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        float padDist2 = dot(fromGlove, fromGlove);
        float pad = 1.0 - smoothstep(.00004,.00066,padDist2);
        float soft = 1.0 - smoothstep(.00008,.0035,padDist2);
        diffuseColor.rgb *= 1.0 - vec3(.47,.49,.50) * pad - .21 * soft;
      `,
        );
    };
    surface.customProgramCacheKey = () => 'cab-contact-1-' + original.customProgramCacheKey();
    this.finishes.set(original, surface);
    return surface;
  }
}
