import * as T from 'three';
import type { Duty } from '../manhattan/duty';
import { clamp } from '../core/math';
import { deck } from '../bus/saloon';
import { elevation } from '../manhattan/line';
import { PlanarCapture } from '../world/planarCapture';
import { silver } from '../elsewhere/film';
import { noiseField } from '../elsewhere/site';
import { Boom } from './boom';
import { crossCut, shore } from './surge';

const common = /*glsl*/ `
  uniform float clock,depth,spd,level,night,weather;
  uniform vec2 bow,steer,wash;
  uniform vec3 lightDir,mist;
  uniform sampler2D ripples;
  varying vec3 pos;
  varying vec2 local;
  varying float coverage,swash,foam;
  #ifndef COACH
    varying float edgeDistance;
  #endif
  float fillet(vec2 p){
    vec2 d=abs(p)-vec2(.91,5.19);
    return length(max(vec2(0.),d))+min(max(d.x,d.y),0.)-.317;
  }
`;
const vertexShader =
  common +
  /*glsl*/ `
  #ifndef COACH
    attribute float curb;
  #endif
  void main(){
    vec3 v=position;
    #ifdef COACH
      local=v.xz;
      float gate=smoothstep(.005,.37,level);
      // A pulse arrives at the rear first. Seat legs and the centre
      // step divide it before it reaches the front vestibule.
      float puddle=level+v.z*.031*(1.-smoothstep(.22,.81,level));
      coverage=smoothstep(.02,.29,puddle);
      float build=mix(.61,1.,smoothstep(.14,.58,puddle));
      float sling=wash.x*v.x+wash.y*v.z;
      vec2 p=local;
      float edge=smoothstep(.93,1.18,abs(v.x));
      float small=.039*sin(p.y*2.38+clock*2.87)+.016*sin(5.05*p.y-2.49*clock)*cos(p.x*7.3);
      foam=clamp(.18+edge*.37+abs(small)*4.+(1.-coverage)*.5,0.,1.);
      swash=small*build+sling+edge*.019;
      v.y+=max(.015,depth+swash*gate);
      pos=(modelMatrix*vec4(v,1.)).xyz;
    #else
      pos=(modelMatrix*vec4(v,1.)).xyz;
      vec2 off=pos.xz-bow;
      local=vec2(dot(off,vec2(steer.y,-steer.x)),dot(off,steer));
      vec2 p=pos.xz;
      float dist=length(off);
      edgeDistance=curb;
      float width=1.-smoothstep(36.,69.,dist);
      coverage=width*smoothstep(.012,.28,level);
      float a=.193*p.x+.281*p.y+1.711*clock;
      float c=.37*p.x-.099*p.y-2.257*clock;
      float wakes=abs(abs(local.x)-1.45-max(0.,local.y+3.6)*.23);
      float running=smoothstep(-6.,-3.75,local.y)*(1.-smoothstep(4.,26.,local.y));
      float wake=running*(1.-smoothstep(.0,.84,wakes))*clamp(spd*.125,0.,1.);
      float beneath=max(0.,fillet(local));
      float push=(1.-smoothstep(.03,1.8,beneath))*clamp(spd*.154,.0,1.);
      swash=(.045*sin(a)+.026*sin(c)+.019*sin(.98*p.y+1.43*p.x+clock*3.46)+
        wake*(.083+.026*sin(local.y*2.2-4.5*clock))+push*.087);
      foam=clamp(.87*wake+push*.43+smoothstep(-.78,-.12,curb)*.64+smoothstep(.38,.98,1.-width)*.87,0.,1.);
      pos.y=mix(pos.y-.018,pos.y+depth+swash*smoothstep(.01,.73,level),width);
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }
`;
const fragmentShader =
  common +
  silver +
  /*glsl*/ `
  void main(){
    if(coverage<.044)discard;
    #ifdef COACH
      vec2 u=local*vec2(.22,.19);
    #else
      if(edgeDistance>.068)discard;
      float dist=fillet(local);
      if(dist<-.032)discard;
      vec2 u=pos.xz*vec2(.068,.12);
    #endif
    vec4 detail=texture2D(ripples,u*.44+clock*vec2(.0113,.0294));
    vec4 surf=texture2D(ripples,vec2(u.y*.61,-u.x*.72)+clock*vec2(-.013,.008)+.009*detail.yx);
    vec2 rough=(detail.xy+surf.xy-1.)*.112+(surf.zw-.5)*.036;
    vec3 view=pos-cameraPosition;
    float len=length(view);
    view/=max(.01,len);
    vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
    n=normalize(vec3(n.x+rough.x,abs(n.y),n.z+rough.y));
    vec3 r=reflect(view,n);
    float fresnel=pow(max(0.,1.-max(0.,-dot(n,view))),3.);
    float flare=clamp(dot(r,lightDir),0.,1.);
    float grooves=detail.x*.21+detail.w*.16+detail.z*.19+surf.x*.25+surf.z*.19;
    float breakup=smoothstep(.39,.65,grooves);
    float colorScale=1.-.72*night;
    #ifdef COACH
      float glint=smoothstep(.37,.82,abs(r.x))*smoothstep(-.08,.39,r.y);
      float bar=1.-smoothstep(.019,.085,abs(abs(local.x+r.x*1.95)-.71)+rough.x*.3);
      vec3 porcelain=vec3(.089,.369,.337);
      vec3 sky=mix(mist,vec3(.62,.74,.72),.39)*(.27+.52*glint);
      vec3 base=mix(vec3(.009,.058,.091),porcelain,.09+.69*detail.r)*(.8+.2*surf.b);
      vec3 tint=mix(base,sky,.17+.55*fresnel+.23*glint);
      tint+=vec3(1.,.75,.48)*bar*.34;
      float froth=foam*.41*breakup*breakup;
      float alpha=coverage*clamp(.22+.28*level+fresnel*.33+bar*.21+froth,.06,.93);
    #else
      vec2 uv=n.xz*vec2(.179,.236)*(1.-smoothstep(27.,85.,len));
      vec3 reflected=reflection(pos,uv,mix(mist,vec3(.24,.665,.814)*colorScale,.38));
      vec3 base=mix(vec3(.008,.1,.153),vec3(.029,.378,.412),.81-.36*coverage+.19*surf.r);
      base*=colorScale*(.72+.53*detail.x);
      vec3 tint=mix(base,reflected,.25+.58*fresnel);
      float froth=foam*breakup;
      float hull=1.-smoothstep(.025,.14+surf.g*.12,dist);
      float ripple=(1.-smoothstep(.017,.12,abs(dist-.38+.095*detail.b)))*.4;
      froth+=breakup*(hull+ripple)*.78;
      float alpha=coverage*clamp(.57+.5*level+froth*.72,.2,1.);
      tint=mix(tint,mist,smoothstep(26.,81.,len)*.47+weather*.57);
    #endif
    tint+=vec3(.73,.97,.93)*froth*(.63+.37*colorScale);
    tint+=vec3(1.,.871,.668)*(.34*pow(flare,77.)+3.53*pow(flare,787.))*colorScale;
    gl_FragColor=vec4(tint,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Re-index the flood plain in six-metre cells. A grid row has one
// survey elevation and shares a cross-street profile, even on a bend.
function grid() {
  const n = 168,
    step = 144 / n;
  const g = new T.PlaneGeometry(144, 144, n, n).rotateX(-Math.PI * 0.5);
  const p = g.attributes.position;
  const edge = new T.BufferAttribute(new Float32Array(p.count), 1);
  g.setAttribute('curb', edge);
  let px = Infinity,
    pz = Infinity;
  function place(x: number, z: number) {
    const sx = Math.round(x / 6) * 6,
      sz = Math.round(z / 6) * 6;
    if (px === sx && pz === sz) return;
    px = sx;
    pz = sz;
    for (let j = 0; j <= n; j++) {
      const zz = sz - 72 + j * step;
      const y = elevation(zz) + 0.031;
      const cut = crossCut(zz);
      for (let i = 0; i <= n; i++) {
        const k = j * (n + 1) + i;
        p.setY(k, y);
        edge.setX(k, shore(sx - 72 + i * step, cut));
      }
    }
    edge.needsUpdate = p.needsUpdate = true;
  }
  return { g, place };
}

export class Backwash {
  private capture = new PlanarCapture();
  private boom: Boom;
  private ripples = noiseField();
  private road = grid();
  private readonly sea;
  private readonly pool;
  private readonly normal = new T.Vector3();
  private readonly surface = new T.Vector3();
  private readonly u = {
    ripples: { value: this.ripples },
    clock: { value: 0 },
    level: { value: 0 },
    depth: { value: 0 },
    bow: { value: new T.Vector2() },
    steer: { value: new T.Vector2() },
    spd: { value: 0 },
    wash: { value: new T.Vector2() },
    lightDir: { value: new T.Vector3() },
    mist: { value: new T.Color() },
    night: { value: 0 },
    weather: { value: 0 },
    hasImage: { value: 0 },
    lens: { value: this.capture.image },
    image: { value: null as T.Texture | null },
    eye: { value: new T.Vector3() },
  };
  private carry = { value: 0 };
  private current = new T.Vector2();
  constructor(private d: Duty) {
    this.boom = new Boom(d.district.scene);
    this.sea = new T.Mesh(
      this.road.g,
      new T.ShaderMaterial({
        uniforms: this.u,
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    this.sea.material.forceSinglePass = true;
    this.sea.name = 'Backwash · street';
    this.sea.renderOrder = 3;
    this.sea.frustumCulled = false;
    d.district.scene.add(this.sea);
    const floor = new T.PlaneGeometry(2.373, 10.759, 29, 122).rotateX(-Math.PI / 2).translate(0, deck, 0.034);
    this.pool = new T.Mesh(
      floor,
      new T.ShaderMaterial({
        defines: { COACH: 1 },
        uniforms: { ...this.u, depth: this.carry },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.pool.name = 'Backwash · saloon';
    this.pool.layers.enable(1);
    this.pool.renderOrder = 3;
    d.model.body.add(this.pool);
  }
  update(dt: number, reduced: boolean) {
    const d = this.d,
      b = d.bus,
      q = d.voyage,
      u = this.u;
    const t = d.roadTime;
    this.sea.visible = this.pool.visible = q.lift > 0.005;
    this.boom.update(b);
    if (!this.sea.visible) return;
    this.road.place(b.x, b.z);
    this.sea.position.set(6 * Math.round(b.x / 6), 0, 6 * Math.round(b.z / 6));
    u.bow.value.set(b.x, b.z);
    u.steer.value.set(Math.sin(b.yaw), Math.cos(b.yaw));
    u.clock.value = reduced ? 0 : t;
    u.spd.value = Math.abs(b.v);
    u.level.value = q.lift;
    u.depth.value = b.keel!.depth;
    this.carry.value = q.water;
    const { fog, sun, night } = d.district.sky;
    u.night.value = night;
    u.weather.value = 1 - q.landscape.visibility;
    u.lightDir.value.subVectors(sun.position, sun.target.position).normalize();
    u.mist.value.copy(fog.color);
    const p = u.wash.value,
      v = this.current;
    // Damped free surface, excited by acceleration, deceleration and roll.
    const roll = clamp(b.gLat * 0.042 - b.roll, -0.12, 0.12),
      pitch = clamp(b.gLong * 0.021 + b.pitch, -0.031, 0.031);
    v.x += ((roll - p.x) * 19 - v.x * 2.8) * dt;
    v.y += ((pitch - p.y) * 8.2 - v.y * 1.79) * dt;
    if (reduced) {
      p.set(0, 0);
      v.set(0, 0);
    } else p.addScaledVector(v, dt);
  }
  render(renderer: T.WebGLRenderer, cam: T.PerspectiveCamera, eco: boolean) {
    const d = this.d,
      b = d.bus,
      u = this.u;
    u.hasImage.value = 0;
    if (eco || u.level.value < 0.2 || !this.sea.visible || renderer.getContext().isContextLost()) return;
    const slope = (elevation(b.z + 6) - elevation(b.z - 6)) / 12;
    this.normal.set(0, 1, -slope).normalize();
    this.surface.set(b.x, elevation(b.z) + 0.029 + b.keel!.depth, b.z);
    const prior = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    try {
      u.image.value = this.capture.render(
        renderer,
        d.district.scene,
        cam,
        this.normal,
        this.surface,
        610,
        this.sea,
        d.roadTime,
      );
    } finally {
      renderer.shadowMap.needsUpdate = prior;
    }
    u.eye.value.copy(cam.position);
    u.hasImage.value = u.image.value ? 1 : 0;
  }
  dispose() {
    for (const mesh of [this.pool, this.sea]) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.boom.dispose();
    this.capture.dispose();
    this.ripples.dispose();
  }
}
