import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture } from '../core/builder';
import { Rng, smooth } from '../core/math';
import { PlanarCapture } from '../world/planarCapture';
import { half, type Paint } from './art';
import { aisleX, doorCenter, frontWall } from './layout';

const center = aisleX(frontWall);
const curb = -1.631,
  path = -0.309,
  asphalt = -0.439;

// B is the chipped mortar and cut-stone relief, RG break up the reflection.
// Shared asphalt and pavement field, aligned at the kerb.
function slate() {
  const map = canvasTexture(
    1024,
    1024,
    (c, w, h) => {
      const random = new Rng(1646);
      c.fillStyle = '#77771f';
      c.fillRect(0, 0, w, h);
      const stone = (x: number, y: number, r: number) => {
        const size = random.int(108, 145);
        c.beginPath();
        c.roundRect(x + 1, y + 1, r - 2, 62, random.int(2, 8));
        c.fillStyle = `rgb(125,127,${size})`;
        c.fill();
        c.strokeStyle = '#807b44';
        c.lineWidth = 1.8;
        c.stroke();
        c.beginPath();
        c.moveTo(x + 6, y + 2);
        c.lineTo(x + r - 6, y + 2);
        c.strokeStyle = '#8381bd';
        c.stroke();
      };
      for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) stone(i * 128 + (j % 2) * 64, j * 64, 128);
      const d = c.getImageData(0, 0, w, h);
      const values = d.data;
      const src = new Uint8Array(w * h);
      for (let i = 0; i < src.length; i++) src[i] = random.next() * 254;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x,
            k = i * 4;
          const previous = src[(i - 1) & 1048575];
          values[k] = src[i] * 0.61 + previous * 0.39;
          values[k + 1] =
            src[(i + w) & 1048575] * 0.37 + src[(i - w) & 1048575] * 0.36 + src[(i + 3) & 1048575] * 0.27;
          values[k + 2] += (src[i] - 125) * 0.17;
        }
      c.putImageData(d, 0, 0);
    },
    false,
  );
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

function drizzle() {
  const geo = new T.BufferGeometry();
  const random = new Rng(178),
    data: number[] = [];
  for (let j = 0; j < 1150; j++) {
    const x = random.range(-2.01, 8.7),
      z = random.range(-10, 14),
      h = random.range(0, 6);
    if (x < 1.53 && z < 1.28) continue;
    data.push(x, h, z, x, h, z);
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(data, 3));
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time;
      varying float brightness;
      void main(){
        vec3 p=position;
        float v=fract(position.x*271.68+position.z*69.83);
        float t=mod(p.y-time*(4.1+v*1.85),6.);
        float lead=mod(float(gl_VertexID),2.);
        p.y=t-.38+lead*(.068+.065*v);
        p.z+=p.y*.143;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        brightness=(.03+.28*v)*smoothstep(0.,.09,t)*(1.-.79*lead)*smoothstep(.55,1.8,-eye.z);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying float brightness;
      void main(){
        gl_FragColor=vec4(.73,.88,1.,brightness);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const drops = new T.LineSegments(geo, mat);
  drops.position.set(center, 0, doorCenter);
  return drops;
}

export class Forecourt {
  private mirror = new PlanarCapture();
  private up = new T.Vector3(0, 1, 0);
  private surface = new T.Vector3(0, path, 0);
  private rain = drizzle();
  private uniforms = {
    paving: { value: slate() },
    image: { value: this.mirror.image },
    reflection: { value: null as T.Texture | null },
    wet: { value: 0.0 },
    rain: { value: 1 },
  };
  private floor: T.Mesh;
  constructor(p: Paint) {
    const stones = new T.PlaneGeometry(5.52, 29).rotateX(-half).translate(curb - 2.76, path, -1);
    const lane = new T.PlaneGeometry(10.81, 29).rotateX(-half).translate(curb + 5.405, asphalt, -1);
    const mesh = mergeGeometries([stones, lane]);
    stones.dispose();
    lane.dispose();
    this.floor = new T.Mesh(
      mesh,
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: `
        varying vec4 reflected;
        varying vec3 pos;
        varying vec3 eye;
        uniform mat4 image;
        void main(){
          vec4 world=modelMatrix*vec4(position,1.);
          reflected=image*world;
          pos=position;
          eye=cameraPosition-world.xyz;
          gl_Position=projectionMatrix*viewMatrix*world;
        }`,
        fragmentShader: `
        uniform sampler2D paving;
        uniform sampler2D reflection;
        uniform float wet;
        uniform float rain;
        varying vec3 eye;
        varying vec3 pos;
        varying vec4 reflected;
        float ellipse(vec2 p,vec2 at,vec2 s){vec2 d=(p-at)/s;return exp(-dot(d,d));}
        void main(){
          vec2 st=pos.xz;
          float road=1.-step(-.4,pos.y);
          vec3 tex=texture2D(paving,(st+vec2(1.837,0.))*.209).rgb;
          vec3 tall=texture2D(paving,st.yx*.12).rgb;
          float chips=mix(tex.b,.26*tex.r+.056,road);
          float stain=.44+tex.y*.57+tall.y*.41;
          vec3 col=mix(vec3(.135,.142,.157),vec3(.055,.061,.084),road)*chips*1.76;
          vec3 moon=vec3(.47,.689,1.09);
          float underBus=(1.-smoothstep(1.21,1.77,abs(pos.x)))*(1.-smoothstep(.78,1.51,pos.z));
          vec3 lamp=vec3(.877,.55,.26)*ellipse(st,vec2(-2.,.05),vec2(1.1,1.55));
          lamp+=vec3(.87,.57,.32)*ellipse(st,vec2(-3.17,3.87),vec2(2.4,1.33));
          lamp+=vec3(.98,.69,.37)*ellipse(st,vec2(1.,7.),vec2(4.,3.4));
          lamp+=vec3(1.5,1.29,.857)*ellipse(st,vec2(-.86,3.3),vec2(.48,1.87));
          col*=moon+lamp*2.7;
          vec2 n=(tex.xy-.5)*vec2(.026,.038)+(tall.yx-.5)*.018;
          float fres=1.-abs(normalize(eye).y);
          vec2 uv=clamp(.5+.5*reflected.xy/max(.001,reflected.w)+n,.002,.998);
          vec2 blur=vec2(.0011,.0041);
          vec3 echo=texture2D(reflection,uv).rgb*.5;
          echo+=(texture2D(reflection,uv+blur).rgb+texture2D(reflection,uv-blur).rgb)*.25;
          echo=min(echo,vec3(3.8));
          float dampness=clamp(.12+.82*rain,0.,1.);
          float gloss=(.14+.39*pow(fres,1.8))*dampness*stain;
          gloss*=mix(smoothstep(.17,.43,tex.b),1.14,road);
          vec3 soft=lamp*(.3+stain*.15)+vec3(.021,.041,.073);
          col=mix(col,mix(soft,echo,wet),clamp(gloss,0.,.8));
          col*=1.-.901*underBus;
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      }),
    );
    this.floor.position.set(center, 0, doorCenter);
    this.floor.name = 'Wet paving';
    p.group.add(this.rain, this.floor);
  }
  prepare(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    eye: T.PerspectiveCamera,
    rain: boolean,
    t: number,
    approach: number,
    full: boolean,
  ) {
    this.rain.visible = rain && eye.position.z > 14.8;
    this.rain.material.uniforms.time.value = t;
    this.uniforms.rain.value = rain ? 1 : 0.04;
    // Past the entrance the kerb vanishes below the sills.
    const strength = full && rain ? 1 - smooth(0.365, 0.47, approach) : 0;
    this.uniforms.wet.value = strength;
    if (!strength) return;
    const before = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    try {
      this.uniforms.reflection.value = this.mirror.render(
        renderer,
        scene,
        eye,
        this.up,
        this.surface,
        780,
        this.floor,
      );
    } finally {
      renderer.shadowMap.needsUpdate = before;
    }
  }
}
