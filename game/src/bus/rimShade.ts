import * as T from 'three';
import { streetLit } from './passingLamps';
import { ContactShade } from './contactShade';
import { enamel } from '../core/builder';

// Both hands live in seat space, not in a rotating wheel. Convert just
// two centres per frame. The dimming follows the actual grip, even while
// the driver feeds a turning rim back through one hand. A lifted hand
// loses contact automatically, with no additional depth or geometry pass.
export class RimShade {
  readonly material = enamel.clone();
  readonly contact: ContactShade;
  readonly left = new T.Vector3(0, 0, 5);
  readonly right = new T.Vector3(0, 0, 5);
  private toWheel = new T.Matrix4();
  private tilt: T.Matrix4;
  constructor(helm: { height: number; z: number; axis: number }, station = new T.Matrix4()) {
    this.contact = new ContactShade(station);
    this.tilt = new T.Matrix4().makeRotationX(helm.axis).setPosition(0, helm.height, helm.z).invert();
    this.material.onBeforeCompile = (shader, renderer) => {
      enamel.onBeforeCompile(shader, renderer);
      shader.uniforms.palmL = { value: this.left };
      shader.uniforms.palmR = { value: this.right };
      shader.vertexShader =
        `
        uniform vec3 palmL;
        uniform vec3 palmR;
      ` +
        shader.vertexShader.replace(
          '#include <color_vertex>',
          `
        #include <color_vertex>
        vec3 L = position - palmL, R = position - palmR;
        float reach = min(dot(L,L), dot(R,R));
        float wrap = 1.0 - smoothstep(0.00052,0.00545,reach);
        vColor.rgb *= 1.0 - vec3(.57,.60,.61) * wrap;
      `,
        );
    };
    this.material.customProgramCacheKey = () => 'worn-wheel-v1';
    streetLit(this.material, 'wheel');
  }
  update(turn: number, left: T.Vector3, right: T.Vector3) {
    this.toWheel.makeRotationZ(-turn).multiply(this.tilt);
    this.left.copy(left).applyMatrix4(this.toWheel);
    this.right.copy(right).applyMatrix4(this.toWheel);
  }
}
