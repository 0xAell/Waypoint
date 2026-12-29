import * as T from 'three'
import type {Builder} from '../core/builder'
import {scatter,type Pin} from './props'
import type {Site} from './site'

export const cladding=0x906042,granite=0x8d8076,frost=0xe8f2fa
const grades=[cladding,granite,frost].map(v=>new T.Color(v))

/** Preserve the trim colours while the boards take the particular
 * house's paint. Courses and grain turn the corner with the wall. */
export function siding(site:Site,body:Builder,pins:Pin[]){
  const g=body.geometry()
  const colors=g.attributes.color
  const category=new Float32Array(colors.count)
  const tint=new T.Color()
  for(let i=0;i<colors.count;i++){
    tint.fromBufferAttribute(colors as T.BufferAttribute,i)
    for(const [k,c] of grades.entries()){
      if(Math.abs(tint.r-c.r)+Math.abs(tint.g-c.g)+Math.abs(tint.b-c.b)<.00003){
        category[i]=k+1
        break
      }
    }
  }
  g.setAttribute('grade',new T.BufferAttribute(category,1))
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  mat.customProgramCacheKey=()=>'rough-sawn'
  mat.onBeforeCompile=s=>{
    s.uniforms.field=site.u.field
    const varying='varying vec4 cabinWood;\n'
    s.vertexShader=varying+'attribute float grade;\n'+s.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      cabinWood=vec4(position,grade);
      vColor.rgb=abs(grade-1.)<.1?instanceColor:color;
    `)
    s.fragmentShader=varying+'uniform sampler2D field;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=cabinWood.xyz;
      vec2 uv=vec2(p.x+p.z,p.y);
      vec4 annual=texture2D(field,uv*vec2(.073,.477));
      vec4 rough=texture2D(field,uv*vec2(.24,.312));
      float grain=.42*annual.g+.29*annual.b+.17*rough.r+.12*rough.a;
      float aa=max(.005,length(fwidth(uv)));
      if(cabinWood.w>2.5){
        vec4 flakes=texture2D(field,p.xz*.14);
        diffuseColor.rgb*=.845+.174*flakes.r+.111*flakes.b;
      }else if(cabinWood.w>1.5){
        vec2 block=uv/vec2(.736,.295);
        block.x+=.5*mod(floor(block.y),2.);
        vec2 edge=(.5-abs(fract(block)-.5))*vec2(.736,.295);
        float seen=1.-smoothstep(.058,.314,aa);
        float cut=1.-smoothstep(.007,.012+.58*aa,min(edge.x,edge.y));
        float stony=.73+.44*grain+.19*fract(dot(floor(block),vec2(.46,.78)));
        diffuseColor.rgb*=stony*(1.-.46*cut*seen);
      }else{
        float course=fract((uv.y-1.24+.003*(annual.b-.5))/.28);
        float clearance=1.-smoothstep(.065,.236,aa);
        float bevel=1.-smoothstep(.03,.044+aa*1.58,min(course,1.-course));
        float plank=.79+.42*grain+.076*sin(uv.y*17.)+.09*sin(floor(uv.y/.28)*3.2);
        plank*=1.-clearance*bevel*.46;
        diffuseColor.rgb*=mix(.93+.22*grain,plank,step(.5,cabinWood.w));
      }
      diffuseColor.rgb*=.64+.36*smoothstep(.0,.47,p.y);
    `)
  }
  scatter(site,'Houses above Lake Vesper',g,mat,pins,{far:332,cast:true})
}

const windowHeader=/*glsl*/`
  uniform sampler2D field;
  uniform vec3 skyline;
  uniform float dark;
  float strip(float t,float width,float aa){
    return 1.-smoothstep(width-aa,width+aa,abs(t));
  }
  float cutout(vec2 p,vec2 extent,float aa){
    return strip(p.x,extent.x,aa)*strip(p.y,extent.y,aa);
  }
`
const interior=/*glsl*/`
  vec2 p=glassUV-.5;
  float f=max(.003,.49*length(fwidth(p)));
  float detailed=1.-smoothstep(.05,.22,f);
  vec3 eye=normalize(cameraPosition-atGlass);
  float face=max(.14,dot(eye,facing));
  float angle=dot(eye,cross(vec3(0.,1.,0.),facing));
  vec2 slope=vec2(angle,eye.y)/face;
  vec2 back=p-.376*slope;
  vec2 drape=p-.058*slope;
  vec4 nap=texture2D(field,drape*vec2(.184,.055));
  float switched=step(.71-.57*dark,choice.x);
  vec3 oak=vec3(.31,.13,.059);
  vec3 lit=mix(vec3(.996,.76,.493),vec3(1.,.423,.147),choice.z);
  float sconces=exp(-6.2*length(back-vec2(choice.z-.5,.23)));
  float ceiling=smoothstep(.42,.53,back.y);
  float picture=cutout(back-vec2(choice.y-.572,.11),vec2(.204,.157),f);
  float cupboard=smoothstep(.39,.46,max(-back.y,abs(back.x)*.74));
  float room=.48+.22*p.y+.17*ceiling+.59*sconces-.18*picture-.29*cupboard;
  float vase=cutout(drape-vec2(.136,-.45),vec2(.071,.089),f)*step(.58,choice.z);
  float curtainGap=.153+.301*choice.y-.114*drape.y*drape.y;
  float curtain=smoothstep(curtainGap-f,curtainGap+f+.011,abs(drape.x));
  float ripple=.58+.22*nap.x+.167*sin(drape.x*112.)*detailed;
  float valance=smoothstep(.29,.36,drape.y-.043*choice.y)*step(.51,choice.x);
  float threads=max(curtain,valance)*ripple;
  float glow=room*(1.-vase)*(1.-.61*threads);
  vec3 cold=vec3(.039,.053,.071)*(1.-.71*dark);
  vec3 reflected=reflect(-eye,facing);
  float ice=smoothstep(.047,.16,.47-reflected.y+.19*sin(reflected.x*13.+reflected.z*9.));
  vec3 outdoors=mix(skyline,vec3(.49,.63,.84)*(1.-.97*dark),ice);
  float shine=(.11+.43*pow(1.-face,4.))*(1.-.66*switched);
  vec3 pane=mix(cold,lit*.57,switched)*(.53+.56*room);
  pane=mix(pane,oak*.83+threads*.24,threads);
  float mullion=max(strip(p.x,.026,f),strip(p.y-.114,.027,f));
  float border=1.-cutout(p,vec2(.446,.46),f);
  float frame=max(mullion*detailed,border);
  diffuseColor.rgb=mix(pane,vec3(.135,.068,.039),frame);
  totalEmissiveRadiance+=(outdoors*shine+lit*glow*switched*(.53+1.197*dark))*(1.-frame);
`

/** Windows have local reference planes. One batch per house shape
 * provides the same moving depth at the front and both gables. */
export class Rooms {
  private points:number[]=[]
  private uv:number[]=[]
  private normals:number[]=[]
  private marks:number[]=[]
  private indices:number[]=[]

  add(x:number,y:number,z:number,w:number,h:number,nx=0){
    const nz=nx?0:1,index=this.points.length/3
    for(const j of [-1,1])for(const i of [-1,1]){
      this.points.push(x+nz*i*w*.5,y+j*h*.5,z-nx*i*w*.5)
      this.uv.push(.5+.5*i,.5+.5*j)
      this.normals.push(nx,0,nz)
      this.marks.push(index*.25)
    }
    this.indices.push(index,index+1,index+2,index+1,index+3,index+2)
  }

  fit(site:Site,pins:Pin[]){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.setAttribute('room',new T.Float32BufferAttribute(this.marks,1))
    geo.setIndex(this.indices)
    const mat=new T.MeshLambertMaterial()
    mat.customProgramCacheKey=()=>'vesper-rooms'
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,site.u)
      const varying='varying vec2 glassUV; varying vec3 atGlass, facing, choice;\n'
      s.vertexShader=varying+'attribute float room;\n'+s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        glassUV=uv;
        atGlass=(instanceMatrix*vec4(position,1.)).xyz;
        facing=normalize(mat3(instanceMatrix)*normal);
        vec3 seed=vec3(room,instanceMatrix[3].xz);
        choice=fract(.81+sin(seed.zxy*.19+seed.yzx+room*97.23)*4139.317);
      `)
      s.fragmentShader=varying+windowHeader+s.fragmentShader.replace('#include <color_fragment>',interior)
    }
    scatter(site,'Lit rooms above the lake',geo,mat,pins,{far:219})
  }
}
