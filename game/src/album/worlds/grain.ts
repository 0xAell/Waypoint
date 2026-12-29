import {Rng} from '../../core/math'
import {Strokes} from './forms'
import {pigment} from './pigment'
import {type Pin,type V,type World} from './world'

/** Fine seed heads at the kerb, all wind-swept in one world-space
 * direction. The stems bend from their roots and retain their height
 * at rest. Distant fields can use the same stalks at lower density. */
export function grain(w:World,pins:Pin[],straw:number,husk:number,wind:(w:World)=>number,
  glow?:(w:World)=>number,dense=71){
  const rnd=new Rng(20143)
  const cloth=pigment(w,'cloth')
  const pressure={value:1}
  w.play(w=>{pressure.value=wind(w)})
  cloth.customProgramCacheKey=()=>'album-grain-1'
  const base=cloth.onBeforeCompile
  cloth.onBeforeCompile=(shader,renderer)=>{
    base.call(cloth,shader,renderer)
    shader.uniforms.sweep=pressure
    shader.vertexShader='uniform float seconds,sweep;\n'+shader.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      vec3 address=(instanceMatrix*vec4(position,1.)).xyz;
      vec2 fieldPos=address.xz*vec2(.251,.193);
      float breeze=sweep*(.093+.171*sin(seconds*1.69+fieldPos.y+sin(fieldPos.x))+.031*cos(2.65*seconds+fieldPos.x));
      float incline=breeze*max(0.,position.y);
      float windmill=instanceMatrix[0].z>0.?1.:-1.;
      transformed.x+=windmill*sin(incline)*max(0.,position.y);
      transformed.y*=cos(incline);
      #include <project_vertex>
    `)
  }
  const warm={value:0}
  if(glow)w.play(w=>{warm.value=glow(w)})
  const compile=cloth.onBeforeCompile
  cloth.onBeforeCompile=(shader,renderer)=>{
    compile.call(cloth,shader,renderer)
    shader.uniforms.warmth=warm
    shader.fragmentShader='uniform float warmth,seconds;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      float running=.5+.5*sin(swatch.x*.411+seconds*1.537+lot.y*.173);
      float lightHead=smoothstep(.713,1.681,swatch.y)*(.239+running*.761);
      outgoingLight+=warmth*lightHead*vec3(.917,.231,.051);
      #include <opaque_fragment>
    `)
  }
  w.piece('Rows of grain',pins,b=>{
    const stems=new Strokes(),awns=new Strokes(),hulls=new Strokes()
    for(let i=0;i<dense;i++){
      const x=rnd.range(-4.91,4.91),z=rnd.range(-1.39,1.39),h=rnd.range(1.11,1.971)
      const dx=rnd.range(-.19,.137),dz=rnd.range(-.127,.137)
      stems.line([x,-.391,z],[x+dx,h,z+dz],.031,.419)
      const point=(v:number):V=>[x+dx*(1+v),h-.39+v*.419,z+dz*(1+v)]
      for(const s of [-1,1]){
        stems.face([x,h*.419,z],[x+dx+.071,h*.417,z+dz],[x+dx+s*.319,h*.73,z+dz+.117])
        for(let j=0;j<4;j++){
          const p=point(.231*j)
          const tip:V=[p[0]+s*.079,p[1]+.171,p[2]+s*.039]
          hulls.line(p,tip,.041,.57)
          awns.face([tip[0]-.017,tip[1],tip[2]],[tip[0]+.017,tip[1],tip[2]],[tip[0]+s*.039,tip[1]+.217,tip[2]])
        }
      }
    }
    stems.merge(b,straw)
    hulls.merge(b,husk,1.431)
    awns.merge(b,husk,1.917)
  },{far:111,cast:false,pigment:cloth})
}
