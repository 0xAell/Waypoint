import { CustomToneMapping, ACESFilmicToneMapping, ShaderChunk } from 'three';

/** A neutral white point keeps route numbers, paper and brake lamps legible.
 * Match the direct mobile renderer, the layered camera and the print camera
 * at their last conversion from linear light. No extra framebuffer or LUT. */
export const printStock = /* glsl */ `
vec3 CustomToneMapping( vec3 light ) {
  const vec3 response = vec3(.2126, .7152, .0722);
  light = max(light, vec3(0.));
  float incident = dot(response,light);
  float toe = 1. - smoothstep(.015, .22, incident);
  float lit = smoothstep(.08, .63, incident);
  float peak = smoothstep(.92, 3.8, incident);
  // Early blue hour on slate. Bounce from stone and brown timber warms
  // the lit planes, while specular highlights approach clear window light.
  light *= mix(vec3(1.012,.965,.996), vec3(1.087,.994,.886), lit*(1.-peak));
  light *= 1. + toe*vec3(-.08,-.023,.145);
  // Deep enamels, brown lakes, dull olive and smoke. Rotate the overly
  // electric greens towards yellow in daylight, retaining signal separation.
  float green = max(0., light.g-max(light.r, light.b));
  float sea = max(0., min(light.g,light.b)-light.r);
  light += green*vec3(.156,-.047,.016) + sea*vec3(.037,-.094,.076);
  vec3 plated = ACESFilmicToneMapping(max(light,vec3(0.)));
  float value = dot(response,plated);
  float deep = 1. - smoothstep(.014,.16,value);
  float dye = mix(.855, .783, lit) + .087*peak;
  // The final colour is balanced after exposure to preserve dark fabrics.
  vec3 c = mix(vec3(value),plated,dye);
  float silver = value*(1.-value);
  c += silver*(value-.37)*.154;
  c += deep*vec3(.00225,.00219,.0039);
  return clamp(c,vec3(0.),vec3(1.));
}
`;

const original = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
/** Three supplies this hook as a no-op. Only install in its designated slot.
 * A different Three revision or a second renderer may own the hook already. */
export function installStock() {
  const shader = ShaderChunk.tonemapping_pars_fragment;
  if (shader.includes(printStock)) return CustomToneMapping;
  if (!shader.includes(original)) return ACESFilmicToneMapping;
  ShaderChunk.tonemapping_pars_fragment = shader.replace(original, printStock);
  return CustomToneMapping;
}
