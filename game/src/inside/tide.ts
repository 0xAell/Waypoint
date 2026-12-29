import * as T from 'three';
import { Rng } from '../core/math';
import { PlanarCapture } from '../world/planarCapture';
import { vec, half, PI, halo, gold } from './art';
import { wakeCentres } from './packet';

function grain() {
  const rng = new Rng(789);
  const dots = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < dots.length; i++) dots[i] = rng.int(0, 255);
  const texture = new T.DataTexture(dots, 128, 128);
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

export class Tide {
  private capture = new PlanarCapture();
  private frustum = new T.Frustum();
  private viewProjection = new T.Matrix4();
  private reflectedView = new T.Matrix4();
  private reflectedAt = -Infinity;
  private channel = new T.Box3(vec(-3.2, -0.409, -54.25), vec(3.2, -0.37, -1.88));
  private grain = grain();
  private normal = vec(0, 1, 0);
  private waterline = vec(0, -0.38, 0);
  private time = { value: 0 };
  private dawn = { value: 0 };
  private uniforms = {
    t: this.time,
    wet: { value: 0 },
    sun: this.dawn,
    fleck: { value: this.grain },
    centre: { value: [] as T.Vector3[] },
    image: { value: this.capture.image },
    reflection: { value: null as T.Texture | null },
  };
  private river = new T.Mesh(
    new T.PlaneGeometry(6.4, 52.4),
    new T.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: `
      varying vec3 vWorld;
      varying vec4 vRef;
      uniform mat4 image;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        vWorld=p.xyz;
        vRef=image*p;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
      fragmentShader: `
      uniform float t;
      uniform float wet, sun;
      uniform sampler2D reflection, fleck;
      uniform vec3 centre[5];
      varying vec3 vWorld;
      varying vec4 vRef;

      void main(){
        vec2 p=vWorld.xz;
        vec3 eye=normalize(cameraPosition-vWorld);
        float grazing=pow(clamp(1.-abs(eye.y),0.,1.),3.);
        float fade=1.-smoothstep(.035,.186,fwidth(p.y));
        // Long cross-waves interrupt each other's reflection. Fade out
        // short crests when one pixel covers most of a ripple.
        vec2 q=vec2(p.x*.59,p.y);
        vec2 fine=texture2D(fleck,vec2(p.x*.032+t*.002,p.y*.162-t*.006)).rg-.5;
        vec2 slow=texture2D(fleck,vec2(p.x*.014-t*.001,p.y*.048+t*.004)).ba-.5;
        float broad=sin(q.y*7.3+q.x*3.7-t*.856+.94*slow.x);
        float crossing=sin(q.y*14.68-q.x*1.56+t*1.3+1.66*slow.y);
        float w=.51*broad+.32*crossing+.64*fine.x*fade;
        float crest=smoothstep(.68,.96,w)*smoothstep(.52,.96,sin(q.x*4.63+q.y*1.93+t*.52));
        int nearest=int(clamp(floor((-p.y-1.)*.098),0.,4.));
        vec2 at=p-centre[nearest].xz;
        float hull=length(at*vec2(2.48,1.12));
        float wave=sin(17.7*hull-t*2.34+.73*broad);
        float wake=(1.-smoothstep(.91,2.2,hull))*smoothstep(.75,1.05,hull);
        w+=wake*wave*.33;
        float wall=max(abs(p.x),max(p.y+5.1,-p.y-51.0));
        float edge=smoothstep(2.21,3.13,wall);
        vec2 distortion=vec2(.0041*(broad+slow.y)+.012*fine.x,.022*w+.015*fine.x+.008*slow.y);
        vec2 coord=clamp(.5+.5*vRef.xy/max(.0001,vRef.w)+distortion,.001,.999);
        vec3 deep=mix(vec3(.004,.051,.079),vec3(.009,.182,.184),edge);
        deep+=vec3(.002,.028,.032)*(slow.y*1.47+w*.27);
        deep=mix(deep,vec3(.092,.328,.34),.58*sun);
        vec3 amber=vec3(1.,.415,.088);
        vec3 mir;
        if(wet>.5) {
          mir=texture2D(reflection,coord).rgb;
        } else {
          // With planar capture disabled, project the eye ray to the
          // height of the lamp line and window sills. Only the closest
          // bay can contribute on either side. No extra scene pass.
          vec2 grain=texture2D(fleck,p*vec2(.093,.269)+t*vec2(.009,-.011)).rg-.5;
          vec2 chop=vec2(.472*w+.83*fine.x+.386*grain.y,2.82*w+.83*fine.y);
          vec2 ray=eye.xz/max(.125,eye.y);
          vec2 lamps=p-3.34*ray+chop;
          float bay=clamp(floor((5.-lamps.y)*.1+.5),0.,6.);
          float offset = (bay == 1. || bay == 5.) ? -1. : (bay == 6. ? .5 : 0.);
          vec2 gap=vec2(abs(lamps.x)-3.7,lamps.y-5.+10.*bay-offset);
          float gold=exp2(-dot(gap*gap,vec2(2.4,.356)));
          vec2 sill=p-2.046*ray+.74*chop;
          float arc=abs(abs(sill.x)-14.);
          float pane=abs(mod(sill.y-.5,6.)-3.);
          float shops=exp2(-.047*arc*arc)*(1.-smoothstep(1.24,2.71,pane));
          float pieces=smoothstep(.04,.481,.85*grain.x+.713*fine.y+.276*w);
          float glint=clamp(.091+.54*grain.y+.41*fine.y+.208*w,0.,1.);
          vec3 sky=mix(vec3(.012,.086,.147),vec3(.047,.301,.318),glint);
          mir=sky+amber*(gold*(.394+3.624*pieces)+shops*(.168+.74*pieces));
          mir+=vec3(.316,.624,.627)*smoothstep(.367,.82,glint)*(.352+pieces);
          mir+=amber*edge*glint*(.239+.48*pieces);
        }
        // Preserve a cool dark core under the warmest reflected bulbs.
        mir=mir/(1.+mir*.117);
        vec3 c=mix(deep,mir,.358+.381*grazing);
        float fire=exp(-3.41*abs(at.x+w*.16)-1.42*abs(at.y));
        c+=amber*fire*(.424+.391*broad+1.3*crest);
        c+=vec3(.33,.87,.78)*((.063+.12*fine.y)*edge+crest*.28*fade);
        c=mix(c,c*.37,smoothstep(3.003,3.131,wall)*.941);
        c*=mix(.53,1.,smoothstep(.68,1.039,hull));
        c+=vec3(.192,.463,.426)*wake*smoothstep(.543,1.,wave)*(.37+.49*slow.x);
        gl_FragColor=vec4(max(c,vec3(.0)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  readonly motes: T.Points;
  constructor(scene: T.Scene) {
    this.uniforms.centre.value = wakeCentres(scene);
    this.river.rotation.x = -half;
    this.river.position.set(0, -0.38, -28.05);
    scene.add(this.river);
    const sky = new T.Mesh(
      new T.SphereGeometry(172, 44, 20),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: { t: this.time, sun: this.dawn, fleck: { value: this.grain } },
        vertexShader: `varying vec3 ray;
        void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 ray; uniform float t; uniform float sun; uniform sampler2D fleck;
        void main(){
          vec3 r=normalize(ray);
          float a=r.y;
          vec3 n=mix(vec3(.006,.026,.096),vec3(.014,.151,.23),exp(-6.*abs(a-.25)));
          n=mix(n,vec3(.26,.163,.215),1.-smoothstep(.03,.278,a));
          vec3 m=mix(vec3(.133,.49,.774),vec3(1.83,.777,.377),exp(-7.*abs(a-.11)));
          vec2 uv=r.xz/(.08+max(.015,a));
          vec3 cloud=texture2D(fleck,uv*vec2(.023,.072)+t*.00023).rgb;
          float threads=texture2D(fleck,uv*vec2(.142,.317)-t*.00034).r;
          float veil=smoothstep(.47,.87,cloud.r*.64+cloud.g*.22+threads*.14);
          float drape=abs(a-.51-.14*sin(r.x*4.67+r.z*3.3+t*.031)-.087*sin(r.z*5.738-t*.024));
          n+=vec3(.006,.11,.092)*exp(-16.*drape)*(.71+.14*sin(56.*r.x-8.*r.z+t*.177));
          vec3 c=mix(n,m,sun);
          c+=mix(vec3(.018,.047,.057),vec3(.372,.222,.103),sun)*veil;

          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      }),
    );
    sky.position.z = -22;
    sky.renderOrder = -3;
    scene.add(sky);
    const rng = new Rng(13);
    const dots = new T.BufferGeometry(),
      xyz = [];
    for (let i = 0; i < 2650; i++) {
      const a = rng.range(0, 2 * PI),
        e = rng.range(0.04, 1.49),
        R = 131;
      xyz.push(R * Math.sin(a) * Math.cos(e), R * Math.sin(e), R * Math.cos(a) * Math.cos(e) - 22);
    }
    dots.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    scene.add(
      new T.Points(
        dots,
        new T.PointsMaterial({
          size: 0.29,
          color: 0xccf5ff,
          transparent: true,
          opacity: 0.95,
          fog: false,
          depthWrite: false,
        }),
      ),
    );
    const moon = new T.Mesh(
      new T.SphereGeometry(4.81, 24, 14),
      new T.ShaderMaterial({
        uniforms: { fleck: { value: this.grain } },
        vertexShader: `varying vec3 face;
          void main(){face=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 face;uniform sampler2D fleck;
          void main(){
            vec3 n=normalize(face);
            vec3 blotch=texture2D(fleck,n.xy*.026).rgb;
            float dust=texture2D(fleck,n.xy*.59).g;
            float light=1.-.086*dust-.137*smoothstep(.38,.85,blotch.r*.39+blotch.g*.61);
            vec3 c=mix(vec3(1.19,.72,.344),vec3(2.51,2.,1.05),.5+.5*n.y);
            gl_FragColor=vec4(c*light,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    moon.position.set(-14.3, 24.4, -88);
    scene.add(moon);
    const ring = halo(scene, [-14.3, 24.4, -86], 37, gold, 0.29);
    ring.material.fog = false;
    const dust = new T.BufferGeometry(),
      stars = [],
      sizes = [];
    for (let i = 0; i < 780; i++) {
      stars.push(rng.range(-13, 13), rng.range(0, 18), rng.range(-61, 6));
      sizes.push(rng.range(0.5, 1.9));
    }
    dust.setAttribute('position', new T.Float32BufferAttribute(stars, 3));
    dust.setAttribute('phase', new T.Float32BufferAttribute(sizes, 1));
    this.motes = new T.Points(
      dust,
      new T.ShaderMaterial({
        uniforms: { t: this.time },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `attribute float phase;uniform float t;varying float intensity;
        void main(){
          vec3 p=position;
          p.x+=.38*sin(phase*t*.54+p.z);
          p.y+=.48*sin(t*.62+p.x*phase);
          intensity=.35+.314*sin(t*phase*1.21+p.z);
          vec4 mv=viewMatrix*vec4(p,1.);
          gl_PointSize=clamp(36.*phase/(-mv.z),1.,6.);
          intensity*=smoothstep(.55,3.14,-mv.z);
          gl_Position=projectionMatrix*mv;
        }`,
        fragmentShader: `varying float intensity;
        void main(){
          vec2 d=gl_PointCoord-.5;
          float v=1.-smoothstep(.03,.26,dot(d,d));
          gl_FragColor=vec4(1.75,1.16,.47,v*intensity);
        }`,
      }),
    );
    scene.add(this.motes);
  }
  update(t: number, sun: number) {
    this.time.value = t;
    this.dawn.value = sun;
  }
  forget() { this.reflectedAt = -Infinity; }

  reflect(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera, enabled: boolean) {
    if (enabled) {
      camera.updateMatrixWorld();
      this.viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      enabled = this.frustum.setFromProjectionMatrix(this.viewProjection).intersectsBox(this.channel);
    }
    // Ripples still respond to time on every frame. Only the underwater
    // camera pass can be reused, for a stationary view and at most 42 ms.
    // A camera cut, pan, FOV change or return from economy mode redraws now.
    if (enabled && this.uniforms.reflection.value) {
      const age = this.time.value - this.reflectedAt;
      if (age >= 0 && age < 1 / 24) {
        const pose = this.viewProjection.elements;
        const prior = this.reflectedView.elements;
        let stable = true;
        for (let i = 0; i < 16; i++) {
          if (Math.abs(pose[i] - prior[i]) > 0.00001) {
            stable = false;
            break;
          }
        }
        if (stable) return;
      }
    }
    const tex = enabled
      ? this.capture.render(renderer, scene, camera, this.normal, this.waterline, 670, this.river)
      : null;
    if (tex) {
      this.reflectedView.copy(this.viewProjection);
      this.reflectedAt = this.time.value;
    }
    this.uniforms.wet.value = tex ? 1 : 0;
    this.uniforms.reflection.value = tex;
  }
}
