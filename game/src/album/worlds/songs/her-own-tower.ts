import {halos} from '../air'
import {banks} from '../flora'
import {hoop,rod,stem,triangle,twig} from '../forms'
import {clusters} from '../garden'
import {pigment} from '../pigment'
import {tau,up,type Pin,type Place,type V,type World} from '../world'

const lead=0x241d3c,stone=0x5d5272,bronze=0xba7e54,ice=0x51cffa,ruby=0xf72459,gold=0xffce73,iris=0x7b72ff
const turn=(w:World)=>w.cue(131.17,150.39)
const broken=(w:World)=>.57*w.cue(60.31,65.41)*(1-w.cue(77.13,89.41))+
  w.cue(109.31,113.67)*(1-w.cue(127.39,138.73))+.47*w.cue(151.11,155.17)*(1-w.cue(179.19,191.31))
const power=(w:World)=>.81+.517*turn(w)+.317*w.strength
const halo=(w:World)=>.31+.53*broken(w)+.417*turn(w)
const n=12

function glass(w:World){
  const mat=w.lens(power),dawn={value:0}
  w.play(w=>{dawn.value=turn(w)})
  mat.customProgramCacheKey=()=>'album-window-glass'
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,w.brush,{dawn})
    const declarations='varying vec3 shape,eye;varying vec2 home;\n'
    s.vertexShader=declarations+s.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      #include <project_vertex>
      shape=position;
      eye=normalize(normalMatrix*mat3(instanceMatrix)*normal);
      home=instanceMatrix[3].xz;
    `)
    s.fragmentShader=declarations+'uniform sampler2D field;uniform float dawn;\n'+
      s.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
        vec2 place=shape.xy+home*.217;
        vec3 swirls=texture2D(field,place*.231).rgb;
        vec3 flecks=texture2D(field,place*1.37+.031*swirls.rg).rgb;
        float glaze=.391+.937*swirls.g+.437*flecks.b;
        float edge=pow(clamp(1.-abs(eye.z),0.,1.),3.);
        outgoingLight=mix(outgoingLight,.81*outgoingLight.gbr+vec3(.073,.091,.117),dawn);
        outgoingLight=outgoingLight*glaze+vec3(.119,.079,.191)*edge;
        #include <opaque_fragment>
      `)
  }
  return mat
}

function windowRose(w:World,origins:Pin[]){
  const segments=origins.flatMap(p=>Array.from({length:n},()=>p))
  const mat=glass(w),edges=[1.69,4.713,7.171,9.939]
  const palette=[gold,ruby,ice,iris]
  for(let row=0;row<3;row++){
    const r0=edges[row],r1=edges[row+1],centre=(r0+r1)/2
    const point=(r:number,k:number,z=0):V=>[r*Math.sin(tau*k/n),r*Math.cos(tau*k/n)-centre,z]
    w.piece('Rose row '+row,segments,(b,l)=>{
      const a=point(r0,-.5),c=point(r0,.5),d=point(r1,.5),e=point(r1,-.5)
      const middle=point(centre,0,.273),corners=[a,c,d,e]
      for(let j=0;j<4;j++){
        const u=corners[j],v=corners[(j+1)%4],shade=palette[(row+j)%4]
        triangle(l,shade,u,v,middle)
        rod(b,u,v,.071,lead,5)
        rod(b,u,middle,.049,lead,5)
      }
      const w0=(r1-r0)*.31,h=centre*.157
      for(let j=0;j<4;j++){
        const k=j*tau/4,q=k+tau/4
        const u:V=[h*Math.cos(k),w0*Math.sin(k),.31],v:V=[h*Math.cos(q),w0*Math.sin(q),.31]
        triangle(l,j%2?palette[(row+1)%4]:palette[(row+2)%4],u,v,[0,0,.61])
        rod(b,u,v,.051,lead,5)
      }
      b.ball(.089,bronze,[0,0,.637],1,6)
    },{far:193,emission:mat,motion:(w,o,f,i)=>{
      const j=i%n,q=broken(w),phase=2.39996*(j+13*row)
      const a=tau*j/n+(row===1?1:-1)*turn(w)*tau/n+q*.13*Math.cos(phase)
      const r=centre+q*(1.917+row*1.21+.671*Math.cos(phase))
      const z=.137+q*(6.79+1.971*Math.sin(phase)+.913*Math.sin(.967*w.t+f+j))
      o.position.set(r*Math.sin(a),r*Math.cos(a)+q*1.173*(1-Math.cos(a)),z)
      o.rotation.set(q*.671*Math.sin(phase),q*.91*Math.cos(.617*w.t+j),-a+q*.437*Math.cos(phase),'ZXY')
    }})
  }
  w.piece('Morning jewel',origins,(b,l)=>{
    b.cyl(1.691,1.691,.73,lead,[0,0,0],up,17)
    for(let j=0;j<12;j++){
      const a=tau*j/12,u=a+tau/12
      triangle(l,j%2?gold:ice,[0,0,1.37],[1.531*Math.cos(a),1.531*Math.sin(a),.41],
        [1.531*Math.cos(u),1.531*Math.sin(u),.41])
    }
  },{far:193,emission:mat,motion:(w,o)=>{o.rotation.z=.11*w.t}})
  halos(w,w.offset(origins,0,0,1.31),ice,29.91,28.31,.317,halo)
}

function tracery(w:World,pins:Pin[]){
  w.piece('The unoccupied tower',pins,(b,l)=>{
    for(const s of [-1,1]){
      const x=12.71*s
      b.cyl(2.291,3.17,23.31,stone,[x,10.717,0],undefined,8)
      b.cyl(.137,2.731,7.91,lead,[x,25.917,0],undefined,8)
      l.ball(.271,gold,[x,29.917,0],1,7,2.39)
      for(let j=0;j<4;j++){
        const y=3.17+j*5.531
        b.cyl(3.339-.21*j,3.37-.21*j,.517,lead,[x,y,0],undefined,8)
        l.box(.519,2.137,.517,j%2?iris:ruby,[x,y+2.317,2.717-j*.139])
        twig(b,bronze,[x+s*.831,y+.93,2.297],[x,y+3.71,2.471],.073,.107,6)
      }
      for(const z of [-.91,.91])stem(b,stone,t=>[x*(1-t*t),16.17+14.191*t,z],.371,19,7)
      b.box(8.73,5.71,5.91,stone,[s*6.171,2.211,0])
      for(let j=0;j<5;j++)b.box(.51,1.21,.73,lead,[s*(2.79+j*1.67),5.719,2.637])
      b.box(1.719,4.73,.71,lead,[s*.871,2.19,.09])
      l.box(.131,3.17,.391,gold,[s*.691,2.11,.331])
      for(let j=0;j<6;j++){
        const x1=s*(1.77+j*1.671)
        twig(b,stone,[x1,4.73,.17],[x1,13.391-Math.sqrt(111-x1*x1),.17],.237,.137,7)
      }
    }
    for(const r of [10.17,10.671,11.091])hoop(b,r===10.671?bronze:lead,0,14.391,0,r,r,.217,0,tau,1,59)
    for(let j=0;j<36;j++){
      const a=tau*j/36,x=10.637*Math.cos(a),y=14.391+10.637*Math.sin(a)
      l.ball(.131,j%2?gold:ice,[x,y,.231],1,6,1.739)
    }
  },{far:193,pigment:pigment(w,'stone'),emission:w.lens(power)})
  w.piece('Cast-off coronet',pins,(b,l)=>{
    b.cyl(2.137,1.813,1.37,bronze,[0,.39,0],undefined,17)
    for(let j=0;j<9;j++){
      const a=tau*j/9,x=Math.sin(a),z=Math.cos(a)
      twig(b,bronze,[2.11*x,.719,2.11*z],[2.413*x,2.939,2.413*z],.617,.039,7)
      l.ball(.239,j%2?ruby:gold,[2.413*x,2.939,2.413*z],1,7,2.119)
    }
  },{far:193,margin:29,pigment:pigment(w,'foil'),motion:(w,o)=>{
    const f=w.cue(130.31,135.71)
    o.position.set(6.79*f,25.91-23.771*f,1.37+6.93*f)
    o.rotation.set(.31*f,2.19*f,4.97*f)
  }})
}

export const ownTower:Place={
  number:77,id:'ne-tvoya-printsessa',name:'Her Own Tower',accent:'#fb658f',duration:205.055,
  description:'Thirty-six stained panels part above a locked door, turning into a new pattern as the crown falls away.',
  setting:{
    light:[[0x242354,0x995593,0x664371,0xfd9cca,.821,.189],[0x12112c,0x7b3053,0x472140,0xee5c7f,.937,.131],
      [0x3470a3,0xf7b69a,0xa385a1,0xffdbc3,.437,.293]],ground:['river',0x222458,0x5d407e],horizon:['spires',0x211739,0x5f346a],
    sky:'moon',air:'rain',lamps:'gas',haze:3.313,wet:.93,bearing:1.117,overcast:.319,changes:[.371,.569,.737,.939],
  },
  *build(w){
    const pins=w.row(p=>p.feature()&&p.at(40.73,p.sign*10.39,1,-.17,p.outer?.093:-.093))
    w.assembly(pins,193)
    tracery(w,pins)
    windowRose(w,w.offset(pins,0,14.391,0))
    yield
    w.piece('Outlying turrets',w.row((p,r)=>!p.feature()&&p.at(33.41,p.sign*7.73,r.range(.613,1.139),-.391)),(b,l)=>{
      for(const s of [-1,1]){
        const h=s<0?21.13:13.31
        b.cyl(3.91,5.97,h,stone,[s*5.937,h*.5-.831,0],undefined,9)
        b.cyl(.13,4.91,10.71,lead,[s*5.937,h+4.71,0],undefined,9)
        for(let j=0;j<3;j++)l.box(.531,1.97,.771,iris,[s*5.91,h-3.37-j*3.37,3.971+j*.37])
      }
    },{far:211,emission:w.lens(halo)})
    clusters(w,banks(w,2),[ruby,iris,gold])
    w.play(w=>{w.brush.sparks.value=.291+.93*broken(w)-.21*turn(w)})
  },
}
