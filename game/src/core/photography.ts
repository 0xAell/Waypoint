import * as T from 'three';
import { installStock } from './printStock';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const full = `
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=vec4(position.xy,0.,1.);
}
`;

// Both views have independent projection ranges. Reconstruct camera-space
// metres from the active projection so a seam in a saddle reads differently
// from a chimney at the far end of the street.
const depth = `
uniform highp sampler2D tDepth;
uniform vec2 px;
uniform vec2 slope;
uniform vec2 shift;
uniform vec2 clipRange;
varying vec2 vUv;
float metres(vec2 at){
  float d=texture2D(tDepth,at).r;
  return clipRange.x/(1.-d*clipRange.y);
}
vec3 sampleView(vec2 at){
  float z=metres(at);
  return vec3((at*2.-1.+shift)*slope*z,-z);
}
float noise(vec2 xy){
  return fract(52.9829189 * fract(dot(floor(xy),vec2(0.06711056,0.00583715))));
}
`;

// Screen-space horizon search. Select the smaller depth gradient on each
// axis to keep normal estimates on the same side of a silhouette. G stores
// the reference depth for the joint bilateral upsample in the finishing pass.
const contact =
  depth +
  `
vec3 nearby(vec2 uv,vec2 offset,vec3 p){
  vec3 pos=sampleView(uv+offset)-p,neg=p-sampleView(uv-offset);
  return abs(pos.z)<abs(neg.z)?pos:neg;
}
float slopeAt(vec2 uv,vec3 p, vec3 n, float invR){
  vec3 v=sampleView(uv)-p;
  float l2=max(dot(v,v),.0000001);
  float elev=max(0.,dot(v,n)*inversesqrt(l2)-.094);
  float x=max(0.,1.-l2*invR);
  return elev*x*x;
}
void main(){
  // Pick a real centre texel even for odd-sized framebuffers.
  vec2 uv=(floor(vUv/px)+.5)*px;
  vec3 p=sampleView(uv);
  float z=-p.z;
  if(z>110.) {gl_FragColor=vec4(1.,min(2400.,z),0.,1.);return;}
  vec3 dx=nearby(uv,vec2(px.x,0.),p);
  vec3 dy=nearby(uv,vec2(0.,px.y),p);
  vec3 c=cross(dx,dy);
  vec3 n=c*inversesqrt(max(.000000000000001,dot(c,c)));
  float r=min(2.5,.17+.095*z),invR=1./(r*r);
  float scale=clamp(.48*r/(slope.y*z*px.y),4.,79.);
  float j=noise(gl_FragCoord.xy);
  float phase=.7853981634*j;
  vec2 direction=vec2(cos(phase),sin(phase));
  float occ=0.;
  for(int i=0;i<8;i++){
    vec2 d=direction*px;
    float j2=fract(j+float(i)*.61803399);
    float a=slopeAt(uv+d*(1.21+scale*(.026+.054*j2)),p,n,invR);
    float b=slopeAt(uv+d*(1.75+scale*(.105+.171*j2)),p,n,invR);
    float c1=slopeAt(uv+d*scale*(.355+.374*j2),p,n,invR);
    occ+=max(a,max(b,c1));
    direction=mat2(.70710678,.70710678,-.70710678,.70710678)*direction;
  }
  float factor=exp(-2.7*.125*occ*(1.-smoothstep(38.,110.,z)));
  gl_FragColor=vec4(factor,z,0.,1.);
}
`;

const finish =
  depth +
  `
uniform sampler2D tDiffuse;
uniform sampler2D tOcclusion;
uniform vec2 texel;
uniform vec3 lens;
uniform float contactAmount;

float contactAt(float z){
  vec2 uv0=(floor(vUv/texel)+.5)*texel;
  float limit=.007+z*.011;
  float value=0.,weight=0.;
  for(int y=-1;y<=1;y++){
    for(int x=-1;x<=1;x++){
      vec2 uv=uv0+vec2(float(x),float(y))*texel;
      vec2 data=texture2D(tOcclusion,uv).rg;
      vec2 delta=(uv-vUv)/texel;
      float err=(data.y-z)/limit;
      float w=max(.0,1.-dot(delta,delta)*.303)/(1.+err*err);
      value+=data.x*w;weight+=w;
    }
  }
  return (value+.031)/(weight+.031);
}

// Accentuate the specific subject in a staged close-up. Limit near-field
// blur, and don't pull the background across the edge of the ticket or face.
vec3 printColour(vec3 src,float z){
  float blur=min(2.8,abs(lens.x-z)/max(z,.09)*lens.y);
  if(blur<.29) return src;
  vec2 stepUV=px*(blur*clamp(1./(px.y*840.),.6,1.72));
  float count=1.;
  vec3 total=src;
  vec2 arm=vec2(.79,.24);
  for(int i=0;i<9;i++){
    vec2 uv=vUv+arm*stepUV;
    float k=metres(uv);
    float w=smoothstep(.035,.31,abs(lens.x-k)/max(.12,k)*lens.y);
    if(z<lens.x)w*=1.-smoothstep(.04,.22,(k-z)/z);
    total+=w*texture2D(tDiffuse,uv).rgb;
    count+=w;
    arm=mat2(.766044,.642788,-.642788,.766044)*arm;
    if(i==4)arm*=.55;
  }
  return total/count;
}
void main(){
  vec3 center=texture2D(tDiffuse,vUv).rgb;
  float z=metres(vUv);
  float shade=contactAt(z);
  vec3 c=printColour(center,z);
  vec3 Y=vec3(.2126,.7152,.0722);
  float light=dot(c,Y);
  // Occlusion belongs in recesses. A faint indigo bounce keeps detail
  // in the seams between adjacent dark panels. Protect the brightest lights.
  float k=(1.-smoothstep(.135,2.15,light))*contactAmount;
  c*=mix(vec3(1.),mix(vec3(.236,.225,.292),vec3(1.),shade),k);
  // Aerial perspective is tied to camera distance, never screen height.
  // Keep the windshield, hands, fare text and glass-free skies clear.
  float aerial=smoothstep(13.,168.,z)*(1.-smoothstep(590.,1280.,z));
  vec3 air=vec3(.14,.155,.204)*smoothstep(.016,.74,light);
  c=mix(c,air,.08*aerial*contactAmount);
  vec2 d=vUv-.5;
  c*=1.-dot(d,d)*lens.z;
  // Fine fixed grain leaves UI and the reduced motion setting still.
  float grit=(noise(gl_FragCoord.xy)-.5);
  c+=grit*(.00062+.009*min(.8,light));
  gl_FragColor=vec4(max(c,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function material(fragmentShader: string, values: Record<string, T.IUniform>) {
  return new T.ShaderMaterial({
    vertexShader: full,
    fragmentShader,
    uniforms: values,
    depthTest: false,
    depthWrite: false,
  });
}

/** Last pass of the high-quality path. Everything stays in scene-linear
 * colour until the print. The low-power renderer has no dependency on it. */
export class Photography extends Pass {
  private target = new T.WebGLRenderTarget(2, 2, {
    type: T.HalfFloatType,
    format: T.RGFormat,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthBuffer: false,
  });
  private uniforms = {
    px: { value: new T.Vector2() },
    texel: { value: new T.Vector2() },
    slope: { value: new T.Vector2() },
    shift: { value: new T.Vector2() },
    clipRange: { value: new T.Vector2() },
    lens: { value: new T.Vector3(1, 0, 0.384) },
    tDiffuse: { value: null as T.Texture | null },
    tDepth: { value: null as T.DepthTexture | null },
    tOcclusion: { value: this.target.texture },
    contactAmount: { value: 1 },
  };
  private occlusion = material(contact, this.uniforms);
  private grade = material(finish, this.uniforms);
  private quad = new FullScreenQuad(this.occlusion);
  constructor(paper = false) {
    super();
    if (paper) {
      // WebGLRenderer leaves linear render targets ungraded. Bake the
      // display transform into the print once, before reading its pixels.
      const mapping = installStock() === T.CustomToneMapping ? 'Custom' : 'ACESFilmic';
      this.grade.toneMapped = false;
      this.grade.fragmentShader =
        '#include <tonemapping_pars_fragment>\n' +
        finish
          .replace('#include <tonemapping_fragment>', `gl_FragColor.rgb=${mapping}ToneMapping(gl_FragColor.rgb);`)
          .replace('#include <colorspace_fragment>', 'gl_FragColor=sRGBTransferOETF(gl_FragColor);');
      this.grade.uniforms.toneMappingExposure = { value: 1.07 };
    }
    this.needsSwap = false;
    this.occlusion.toneMapped = false;
  }
  setSize(width: number, height: number) {
    const w = Math.max(1, Math.ceil(width / 2)),
      h = Math.max(1, Math.ceil(height / 2));
    this.target.setSize(w, h);
    this.uniforms.texel.value.set(1 / w, 1 / h);
  }
  frame(camera: T.PerspectiveCamera, focus = 1, aperture = 0, vignette = 0.385, depthWeight = 1) {
    this.uniforms.contactAmount.value = depthWeight;
    const p = camera.projectionMatrix.elements;
    this.uniforms.slope.value.set(1 / p[0], 1 / p[5]);
    this.uniforms.shift.value.set(p[8], p[9]);
    this.uniforms.clipRange.value.set(camera.near, 1 - camera.near / camera.far);
    this.uniforms.lens.value.set(focus, aperture, vignette);
  }
  render(renderer: T.WebGLRenderer, dest: T.WebGLRenderTarget, src: T.WebGLRenderTarget) {
    this.uniforms.px.value.set(1 / src.width, 1 / src.height);
    this.uniforms.tDepth.value = src.depthTexture;
    this.uniforms.tDiffuse.value = src.texture;
    renderer.setRenderTarget(this.target);
    this.quad.material = this.occlusion;
    this.quad.render(renderer);
    renderer.setRenderTarget(this.renderToScreen ? null : dest);
    this.quad.material = this.grade;
    this.quad.render(renderer);
  }
  dispose() {
    this.target.dispose();
    this.occlusion.dispose();
    this.grade.dispose();
    this.quad.dispose();
  }
}
