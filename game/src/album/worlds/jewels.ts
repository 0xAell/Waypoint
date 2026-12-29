import type {Builder} from '../../core/builder'
import {Strokes,type Color} from './forms'
import {tau,type V,type World} from './world'

/** Each facet really has a separate normal. The table runs in XY so
 * the cut faces the street. A groove or seam can follow its girdle. */
export function brilliant(b:Builder,colour:Color,centre:V,scale:V,faces=10,turn=0){
  const [x,y,z]=centre,[rx,ry,rz]=scale
  const point=(i:number,r:number,h:number,twist=0):V=>{
    const a=(i+twist)*tau/faces+turn
    return [x+rx*r*Math.sin(a),y+ry*r*Math.cos(a),z+rz*h]
  }
  const parts=new Strokes()
  for(let i=0;i<faces;i++){
    const a=point(i,.58,.73,.5),at=point(i+1,.58,.73,.5)
    const edge=point(i,1,.16),next=point(i+1,1,.16)
    const back=point(i,.99,0),bt=point(i+1,.99,0)
    parts.face(edge,a,next)
    parts.face(a,at,next)
    parts.face(point(0,0,.73),at,a)
    parts.face(edge,next,back)
    parts.face(back,next,bt)
    parts.face(back,bt,point(0,0,-1.09))
  }
  parts.merge(b,colour)
}

/** A cut stone reflects the moving sky in its crown and pavilion.
 * Reflected light picks up the stone's tint on the second bounce. */
export function enamel(w:World,brightness:(w:World)=>number){
  const m=w.lens(brightness)
  m.customProgramCacheKey=()=>'night-album-enamel-1'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,w.brush)
    const v='varying vec3 pos,axis;\n'
    s.vertexShader=v+s.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      #include <project_vertex>
      pos=(instanceMatrix*vec4(position,1.)).xyz;
      axis=normalize(mat3(instanceMatrix)*normal);
    `)
    s.fragmentShader=v+/*glsl*/`
      uniform vec3 skyline,highSky,glowTint,solar,accent;
      uniform float dark,seconds;
    `+s.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      vec3 eye=normalize(pos-cameraPosition);
      vec3 edge=normalize(axis);
      vec3 ray=reflect(eye,edge);
      float level=smoothstep(-.41,.53,ray.y);
      vec3 sky=mix(skyline,highSky,level);
      float flash=pow(max(.0,dot(ray,solar)),12.);
      float rim=pow(clamp(1.-abs(dot(eye,edge)),.0,1.),3.);
      float glint=pow(.5+.5*cos(11.13*ray.z-4.917*ray.x+3.41*ray.y),19.);
      float bounce=sin(7.3*ray.y+4.3*ray.z-2.1*ray.x);
      vec3 fire=vec3(.23+.21*bounce+.37*level)+.43*sky+.37*glowTint*flash;
      outgoingLight*=fire+rim*.43;
      outgoingLight+=sqrt(max(outgoingLight,vec3(.0)))*(.17+glint*.71);
      outgoingLight+=sky*.26*rim+glowTint*(.71*flash+.11*glint);
      #include <opaque_fragment>
    `)
  }
  return m
}
