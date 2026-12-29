import * as T from 'three'
import {halos} from '../air'
import {flock} from '../flight'
import {banks,belt,conifers,forestEdge,scree} from '../flora'
import {boulder,leaf,loft,stem,Strokes,surface,twig} from '../forms'
import {brilliant} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const navy=0x193350,glass=0x5c9fc3,ice=0x98edf1,white=0xe2f7ff,green=0x6bba5b,turquoise=0x33d2aa
const full=.073+.239+.689,spread=.531+.461
const growth=(w:World)=>.073+.239*w.cue(24.19,43.79)+.689*w.cue(51.61,71.83)
const open=(w:World)=>.531*w.cue(62.81,74.31)+.461*w.cue(117.39,133.11)
const frost=(w:World)=>w.cue(99.81,107.79)
const light=(w:World)=>.27+.517*growth(w)+.371*frost(w)+.17*w.strength

/** Lead-blue facets thaw from within. Each fracture belongs to its
 * stone, so its highlight follows the view past the window. */
function glacier(w:World){
  const material=pigment(w,'foil'),compile=material.onBeforeCompile
  const thaw={value:0}
  w.play(w=>{thaw.value=frost(w)})
  material.customProgramCacheKey=()=>'album-glacier'
  material.onBeforeCompile=(s,r)=>{
    compile.call(material,s,r)
    Object.assign(s.uniforms,{thaw})
    s.fragmentShader='uniform float thaw;\n'+s.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      float faceIce=abs(dot(normal,eye));
      float depthIce=pow(max(0.,1.-faceIce),2.);
      vec2 vein=grain*vec2(.037,.183);
      float cut=texture2D(field,vein+.033*rock.rg).b;
      float seam=1.-smoothstep(.004,.023+.117*fwidth(cut),abs(cut-.531));
      vec3 crystal=mix(vec3(.031,.191,.263),vec3(.171,.793,.911),depthIce);
      vec3 lead=vec3(.031,.041,.079)*(.57+.73*faceIce);
      outgoingLight=outgoingLight*.731+mix(lead,crystal*(.51+.49*grainFine.r),thaw);
      outgoingLight+=vec3(.217,.71,1.)*seam*(.13+.217*thaw);
      #include <opaque_fragment>
    `)
  }
  return material
}
function hands(w:World,pins:Pin[]){
  w.piece('Two glacial palms',pins,(b,l)=>{
    for(const s of [-1,1]){
      // Heel and metacarpals fan out of the ice. Cut each fingertip
      // separately, and put the thumb on the inside of the palm.
      brilliant(b,navy,[s*7.11,1.13,-1.19],[4.71,3.371,6.31],9)
      brilliant(b,glass,[s*5.23,4.131,.173],[5.71,2.719,5.31],9)
      for(let j=0;j<4;j++){
        const z=(j-1.5)*2.019,length=[5.671,7.131,6.39,4.931][j]
        const a:V=[s*(5.87+.41*Math.cos(j)),4.73,z]
        const k:V=[s*(6.733+.371*length),5.171+.217*length,z*1.137]
        const d:V=[s*(7.93+.317*length),5.137+.619*length,z*1.391]
        const u:V=[s*(8.13+.119*length),5.737+.921*length,z*1.471]
        twig(b,glass,a,k,1.271,1.019,6)
        twig(b,j%2?ice:glass,k,d,1.079,.893,6)
        twig(b,ice,d,u,.973,.779,6)
        brilliant(b,ice,u,[.93,1.19,.913],6)
        stem(l,ice,t=>[s*(5.93+2.919*t),4.917+(.73*length)*t,z*(1+.37*t)],.069,13,4)
      }
      const a:V=[s*3.19,4.13,3.571],c:V=[s*2.37,6.13,5.631],d:V=[s*1.13,7.319,5.39]
      twig(b,glass,a,c,1.317,1.093,6)
      twig(b,ice,c,d,1.193,.931,6)
      brilliant(b,ice,d,[1.03,1.137,1.031],6)
      for(let j=0;j<9;j++){
        const a=tau*j/9
        brilliant(b,j%2?glass:ice,[s*8.031+3.09*Math.cos(a),1.271,4.91*Math.sin(a)],
          [1.317,2.91+.713*Math.sin(3*a),1.319],5)
      }
    }
    boulder(b,white,[0,5.31,0],[6.719,1.691,5.717],7819,9)
  },{far:183,pigment:glacier(w),emission:w.lens(light)})
}

const tip:V=[3.739,11.17,.73],lip:V=[0,-6.31,.571]
const wetPetal=5,release=148.55
function fold(angle:number,j:number){
  return -.117-angle*(j%2?.661:.371)
}
function orient(e:T.Euler,w:World,f:number,j:number){
  // The weighted petal steadies just before the drop breaks away.
  const sway=j===wetPetal?1-w.cue(146.79,147.83)*(1-w.cue(148.71,150.29)):1
  e.set(fold(open(w),j)+.03*sway*Math.cos(.91*w.t+f+j),tau*j/6,.073,'YXZ')
}

function flower(w:World,pins:Pin[]){
  const base=w.offset(pins,0,6.391,0)
  // Shape a new blade around the point directly beneath the unfurled tip.
  const calyx=new T.Vector3(...tip)
  const contact=new T.Vector3(...lip).applyEuler(new T.Euler(fold(spread,wetPetal),tau*wetPetal/6,.073,'YXZ')).add(calyx)
  const trough=2.59
  const blade=(u:number,t:number):V=>{
    const width=(u*2-1)*Math.sin(Math.PI*t)**.73
    const q=t*1.5
    const y=q<1?trough*q*(2-q):trough+3.319*(q-1)**2
    return [contact.x*q+1.31*width,y+.69*width*width,contact.z*q]
  }
  const stalk=(t:number):V=>{
    const u=t<.63?t/.63:(t-.63)/.37,v=1-u
    const cubic=(a:number,b:number,c:number,d:number)=>v**3*a+3*v*v*u*b+3*v*u*u*c+u**3*d
    const x=t<.63?cubic(-.13,-.39,-6.071,-1.319):cubic(-1.319,1.473,3.897,tip[0])
    const y=t<.63?cubic(0,4.19,14.19,14.19):cubic(14.19,14.19,13.913,tip[1])
    return [x,y,t*tip[2]]
  }
  w.piece('Snowdrop through the crust',base,(b,l)=>{
    stem(b,green,stalk,t=>.339-.157*t,49,9)
    stem(l,turquoise,t=>{const [x,y,z]=stalk(t);return [x,y,z+.31-.157*t]},.057,37)
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const p:V=[s*(5.19+j*.839),4.31+j*1.391,(j-1)*1.39]
      leaf(b,j%2?green:0x337150,[0,-.217,0],p,.771,1.417,.317,13)
    }
    surface(b,0x257a63,10,18,blade)
    for(const u of [.17,.83])stem(b,green,t=>blade(u,t),.051,18,5)
    stem(b,0x88c79b,t=>blade(.5,t),.031,18,4)
    const a=stalk(.57)
    leaf(b,green,a,[1.13,15.31,.271],.73,.691,.291)
    b.ball(.791,green,tip,[.971,1.319,.93],13)
  },{far:169,emission:w.lens(light),motion:(w,o)=>{o.scale.setScalar(growth(w))}})
  const petals=base.flatMap(p=>Array.from({length:6},()=>p))
  w.piece('White tepals',petals,(b,l)=>{
    const cut=(u:number,t:number):V=>{
      const edge=(u*2-1)*Math.sin(t*Math.PI)**.619
      return [edge*1.473,lip[1]*t+.391*edge*edge,1.13*Math.sin(t*Math.PI)+lip[2]*t-.671*edge*edge]
    }
    surface(b,white,14,21,cut,.913)
    // Cool creases lead into the two green markings of a snowdrop.
    for(const s of [-1,1]){
      stem(b,0x7bb5c9,t=>cut(.5+.473*s,t),t=>.021+.029*Math.sin(Math.PI*t),21,5)
      stem(b,0x40986a,t=>cut(.5+s*.259*(1-t),.749+.173*t),t=>.123-.061*t,11,6)
      stem(l,0x7fbaa8,t=>cut(.5+s*.217,.11+.619*t),.036,17,5)
    }
    stem(l,ice,t=>cut(.5,t),.039,21,5)
  },{far:169,emission:w.lens(w=>.413*light(w)),motion:(w,o,f,i)=>{
    const j=i%6,k=growth(w)
    o.position.set(tip[0]*k,tip[1]*k,tip[2]*k)
    orient(o.rotation,w,f,j)
    o.scale.setScalar(k*(j%2?1:.67))
  }})

  const length=.931
  const hit=release+Math.sqrt(2*((contact.y-trough)*full-length)/9.81)
  w.piece('Thaw bead',base,(b,l)=>{
    // Origin at the attachment, keel at -length. A narrow white reflection
    // keeps the contour readable across both the pale sky and the blue ice.
    loft(b,0x2c78a9,[[-length,.003],[-.851,.231],[-.671,.329],[-.471,.313],[-.191,.119],[0,.019]],17)
    stem(l,ice,t=>[-.193-.083*Math.sin(t*Math.PI),-.451-.271*t,.193],.039,13,6)
    l.ball(.079,white,[.127,-.671,.293],1,9)
  },{far:169,cast:false,pigment:pigment(w,'foil'),emission:w.lens(w=>.81+.39*frost(w)),motion:(w,o,f)=>{
    const bead=w.cue(121.31,128.71)*(.451+.549*w.cue(141.73,148.47))
    if(w.reduced||!bead||w.seconds>hit+.471){o.scale.setScalar(0);return}
    if(w.seconds<release){
      orient(o.rotation,w,f,wetPetal)
      o.position.set(...lip).applyQuaternion(o.quaternion).add(calyx).multiplyScalar(growth(w))
      o.rotation.set(0,0,0)
      o.scale.setScalar(bead)
    }else if(w.seconds<hit){
      o.position.copy(contact).multiplyScalar(full)
      o.position.y-=.5*9.81*(w.seconds-release)**2
    }else{
      const press=w.cue(hit,hit+.471)
      const depth=(1-press)**3
      o.position.set(contact.x*full,trough*full+length*depth,contact.z*full)
      const radius=(1+press)*(1-w.cue(hit+.16,hit+.471))
      o.scale.set(radius,depth,radius)
    }
  }})
  w.piece('Forty rays of frost',base,(_,l)=>{
    const rays=new Strokes()
    for(let j=0;j<40;j++){
      const a=j*tau/40,r=9.91+3.19*Math.sin(j*2.739),x=Math.sin(a),y=Math.cos(a)
      rays.line([6.731*x,6.731*y,0],[r*x,r*y,0],.043,1.19)
      l.ball(.123,white,[r*x,r*y,0],1,6,1.79)
    }
    rays.merge(l,ice,1.311)
  },{far:157,cast:false,emission:w.lens(light),motion:(w,o)=>{
    o.position.set(0,6.137,-4.31)
    o.scale.setScalar(open(w))
    o.rotation.z=.027*w.t
  }})
  halos(w,w.offset(base,3.73,8.37,1.419),ice,17.71,15.39,.133,open)
  w.glow(w.offset(base,3.39,9.17,7.311),ice,16.17,w=>.931*light(w))
}

export const crystalThaw:Place={
  number:78,id:'les',name:'Crystal Thaw',accent:'#96edff',duration:206.854,
  description:'A single snowdrop opens above two leaden palms that slowly turn to ice.',
  setting:{
    light:[[0x1a2657,0x7b648d,0x5f5a83,0xb4c7ee,.89,.147],[0x162046,0x385c81,0x3b5679,0x67c6ff,.937,.311],
      [0x195179,0xb3d5db,0x7da7bd,0xcff5fd,.617,.171]],ground:['snow',0x92afc1,0xdbeef7],horizon:['forest',0x1d3556,0x668ba1],
    sky:'aurora',air:'snow',lamps:'frost',haze:3.47,bearing:1.117,overcast:.217,wet:.391,changes:[.171,.397,.571,.817],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(29.91,p.sign*11.13,1,-.211,p.outer?.119:-.119))
    w.assembly(sites,169)
    hands(w,sites)
    flower(w,sites)
    yield
    flock(w,w.offset(sites,0,21.31,-4.17),{body:white,wing:white,tip:navy,size:1.317,count:4,speed:.193,show:w=>w.arc(.091,.143,.271,.319)})
    const trees=[0x173249,0x28536a,0x437088]
    conifers(w,belt(w,3,51.17,6.31,.91,1.61),trees,white,23.71)
    forestEdge(w,trees,27.71,white)
    scree(w,banks(w,3),[glass,navy,ice],true)
    mist(w,0xabddff,.31,w=>.63-.371*frost(w))
  },
}
