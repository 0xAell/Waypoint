import * as T from 'three'
import {smooth} from '../../../core/math'
import {scatter} from '../../../elsewhere/props'
import {halos} from '../air'
import {apartments,cottages,fence} from '../buildings'
import {banks,belt,conifers,forestEdge} from '../flora'
import {bars,boulder,rod,wire} from '../forms'
import {clearForOffice,station} from '../post/index'
import {boardwalk,besideGarden} from '../winter/boardwalk'
import {iron as railings} from '../winter/iron'
import {pond} from '../winter/pond'
import {rink} from '../winter/rink'
import {winterSky} from '../winter/sparks'
import {Veranda} from '../winter/veranda'
import {WinterPlots} from '../post/lawns'
import {decemberEaves} from '../post/eaves'
import {kitchen} from '../post/kitchen'
import {NightOffice} from '../post/grounds'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type World} from '../world'

const charcoal=0x1c2635,snow=0xf5fbff,iron=0x535965,brass=0xbc8249,red=0xff4027
const frameW=15.92,frameH=6.76,centre=7.12,count=37

// The supplied timing sheet counts from bar zero. Eight dates at bars
// 64–71, then a last white leaf. Only the printing, never a lyric.
export const bar=.20407915*8
export const firstDate=.0832+64*bar
const turns=[
  [0,-2],[6.614,-3],[39.309,-4],[65.389,-5],[78.45,-2],
  ...Array.from({length:8},(_,i)=>[firstDate+i*bar,24+i]),
  [117.634,-3],[131.743,0],
]
export function pageAt(seconds:number){
  for(let i=turns.length-1;i>=0;i--)if(seconds>=turns[i][0])return i
  return 0
}
export const dateAt=(time:number)=>turns[pageAt(time)][1]

/** Three-sided metal prisms with a continuous print divided across
 * their faces. Stagger the pivot, so the sweep runs from left to right. */
function print(w:World,pins:Pin[],office:NightOffice){
  const points:number[]=[],uv:number[]=[],axes:number[]=[],order:number[]=[]
  const pitch=frameW/count
  for(let i=0;i<count;i++)for(let face=0;face<3;face++){
    const centreX=pitch*(i+.5)-frameW*.5
    const index=points.length/3
    for(const x of [-1,1])for(const y of [-1,1]){
      const f=centreX+x*pitch*.479
      points.push(f,centre+y*frameH*.5,.1243)
      axes.push(centreX,(i+.5)/count,face,x)
      uv.push(f/frameW+.5,y*.5+.5)
    }
    order.push(index,index+2,index+1,index+1,index+2,index+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('pivot',new T.Float32BufferAttribute(axes,4))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(order)
  const roll={value:new T.Vector4(-2,-2,1,1)}
  const still={value:0}
  w.play(w=>{
    const i=pageAt(w.seconds)
    const [when,page]=turns[i]
    const old=turns[Math.max(0,i-1)][1]
    const turn=smooth(when,when+.53,w.seconds)
    const desk=office.items
    const light=boardLight(w)
    if(desk&&desk.relay>0){
      // The slats and paper share a shaft. Outside the gate the next
      // face picks up the live cue, even if the record moved on.
      const day=desk.day
      if(desk.flip>0){
        const before=desk.relay<1?page:day
        roll.value.set(before,day===31?24:day+1,smooth(0,1,desk.flip),light)
      }else if(desk.relay<1)roll.value.set(day,page,smooth(0,1,1-desk.relay),light)
      else roll.value.set(day,day,1,light)
    }else roll.value.set(old,page,turn,light)
    still.value=Number(w.reduced)
  })
  const m=new T.ShaderMaterial({
    uniforms:{...w.brush,roll,still},
    vertexShader:/*glsl*/`
      attribute vec4 pivot;
      uniform vec4 roll;
      uniform float still;
      varying vec2 paper;
      varying vec4 model;
      varying float fade;
      uniform float fogRate;
      void main(){
        float u=smoothstep(.0,.66,roll.z-.34*pivot.y);
        float a=2.0943951*(u*(1.-still)-pivot.z);
        float v=sin(a),c=cos(a);
        float x=position.x-pivot.x;
        vec3 p=vec3(pivot.x+x*c+position.z*v,position.y,position.z*c-x*v);
        vec4 world=instanceMatrix*vec4(p,1.);
        vec4 eye=viewMatrix*world;
        gl_Position=projectionMatrix*eye;
        paper=uv;
        model=vec4(c,pivot.z,pivot.w,u);
        fade=exp(-fogRate*fogRate*eye.z*eye.z);
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec2 paper;
      varying vec4 model;
      varying float fade;
      uniform vec4 roll;
      uniform float still;
      uniform sampler2D field;
      uniform vec3 fogTone;
      const vec3 cold=vec3(.019,.027,.051), red=vec3(1.13,.043,.015), ivory=vec3(.977,.902,.771);
      float ink(float d,float r,float px){return 1.-smoothstep(r-px,r+px,d);}
      float segment(vec2 p,vec2 a,vec2 b){
        vec2 d=b-a;
        return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
      }
      float stroke(vec2 p,vec4 ab){return segment(p,ab.xy,ab.zw);}
      float arc(vec2 p,vec2 centre,float r){return abs(length(p-centre)-r);}
      // Crossbars and rounded loops have the same printed stroke.
      float glyph(vec2 p,int k,float px){
        float d=8.;
        if(k==0)d=abs(length(vec2(p.x,max(.0,abs(p.y)-.21)))-.261);
        if(k==1){
          d=stroke(p,vec4(-.211,.31,.02,.486));
          d=min(d,stroke(p,vec4(.02,.486,.02,-.459)));
          d=min(d,stroke(p,vec4(-.213,-.459,.211,-.459)));
        }
        if(k==2){
          d=stroke(p,vec4(.191,.043,-.251,-.458));
          d=min(d,max(.224-p.y,arc(p,vec2(0.,.224),.251)));
          d=min(d,stroke(p,vec4(.251,.224,.191,.043)));
          d=min(d,stroke(p,vec4(-.251,-.458,.256,-.458)));
        }
        if(k==3){
          d=max(-p.x-.083,min(arc(p,vec2(-.018,.238),.233),arc(p,vec2(-.018,-.235),.237)));
          d=min(d,stroke(p,vec4(-.237,.41,-.079,.469)));
          d=min(d,stroke(p,vec4(-.237,-.404,-.079,-.464)));
        }
        if(k==4){
          d=stroke(p,vec4(.142,.472,.142,-.451));
          d=min(d,stroke(p,vec4(.126,.472,-.314,-.147)));
          d=min(d,stroke(p,vec4(-.314,-.147,.263,-.147)));
        }
        if(k==5){
          d=stroke(p,vec4(.232,.462,-.216,.462));
          d=min(d,stroke(p,vec4(-.216,.462,-.218,.004)));
          d=min(d,max(-.186-p.x,arc(p,vec2(-.03,-.216),.263)));
          d=min(d,stroke(p,vec4(-.241,-.398,-.153,-.44)));
        }
        if(k==6||k==9){
          if(k==9)p=-p;
          d=arc(p,vec2(.0,-.212),.252);
          d=min(d,stroke(p,vec4(-.251,-.211,-.227,.126)));
          d=min(d,stroke(p,vec4(-.227,.126,-.068,.391)));
          d=min(d,stroke(p,vec4(-.068,.391,.164,.481)));
        }
        if(k==7){
          d=stroke(p,vec4(-.252,.461,.251,.461));
          d=min(d,stroke(p,vec4(.251,.461,-.133,-.466)));
        }
        if(k==8)d=min(arc(p,vec2(0.,.233),.229),arc(p,vec2(0.,-.224),.241));
        if(k==10){
          d=stroke(p,vec4(-.231,.461,-.231,-.461));
          d=min(d,max(-p.x-.126,abs(length(vec2(p.x+.091,max(0.,abs(p.y)-.126)))-.337)));
        }
        if(k==11){
          d=stroke(p,vec4(-.232,.462,-.232,-.462));
          d=min(d,stroke(p,vec4(-.216,0.,.183,0.)));
          d=min(d,stroke(vec2(p.x,abs(p.y)),vec4(-.231,.462,.231,.462)));
        }
        if(k==12){
          d=max(p.x-.07,abs(length(vec2(p.x,max(.0,abs(p.y)-.206)))-.269));
          d=min(d,stroke(vec2(p.x,abs(p.y)),vec4(.047,.472,.231,.366)));
        }
        return ink(d,.076,px);
      }
      float flake(vec2 p,float aa){
        float angle=atan(p.y,p.x);
        float a=abs(mod(angle+.523599,1.047198)-.523599);
        vec2 branch=length(p)*vec2(cos(a),sin(a));
        float line=stroke(branch,vec4(0.,0.,.46,.0));
        line=min(line,stroke(branch,vec4(.246,.0,.373,.106)));
        line=min(line,stroke(branch,vec4(.136,.0,.194,.073)));
        return ink(line,.018,aa);
      }
      vec3 picture(int n,vec2 uv){
        vec2 p=vec2((uv.x-.5)*2.355,uv.y-.5);
        float aa=max(.0009,length(fwidth(p))*.43);
        if(n==0)return ivory*.51;
        if(n== -5)return mix(cold,red,.29*flake(p*1.39,aa));
        float title=0.;
        for(int i=0;i<3;i++){
          vec2 text=(p-vec2(-.702+float(i-1)*.207,-.159))/.241;
          title=max(title,glyph(text,10+i,aa/.241));
        }
        vec3 page=mix(red*.84,ivory*.991,smoothstep(-.256-aa,-.256+aa,p.x));
        page=mix(page,ivory,max(title,flake((p-vec2(-.701,.152))/.32,aa/.32)));
        if(n>=24){
          float a=glyph((p-vec2(.179,0.))/.687,n/10,aa/.687);
          float b=glyph((p-vec2(.714,.0))/.687,n%10,aa/.687);
          page=mix(page,n==31?red:cold,max(a,b));
        }else{
          vec2 q=vec2(p.x-.462,p.y);
          vec3 ground=n== -4?vec3(.037,.067,.141):cold*.89;
          float snow=texture2D(field,uv*.27).g;
          ground+=snow*vec3(.08,.159,.276);
          float vector=1.-smoothstep(.166-aa,.166+aa,length(q-vec2(.12,.16)));
          if(n== -4)vector*=smoothstep(.149-aa,.149+aa,length(q-vec2(.176,.217)));
          float ridge=.061*cos(q.x*5.+.4)+.037*cos(q.x*12.)-.16;
          float floor=1.-smoothstep(ridge-aa,ridge+aa,q.y);
          vec3 poster=mix(ground,n== -2?red:ivory,vector);
          poster=mix(poster,ivory*.81,floor);
          for(int i=0;i<8;i++){
            float t=float(i);
            vec2 at=q-vec2(-.59+.16*t,-.182-.097*cos(t*.72));
            float h=.17+.079*sin(t*11.);
            float tree=step(.0,at.y)*(1.-smoothstep(-aa,aa,abs(at.x)-.394*(h-at.y)));
            poster=mix(poster,vec3(.043,.089,.124),tree);
          }
          page=mix(page,poster,smoothstep(-.259-aa,-.259+aa,p.x));
        }
        return page;
      }
      void main(){
        int old=int(roll.x),current=int(roll.y);
        vec3 col=picture(model.y<.5?old:current,paper);
        if(still>.5)col=mix(picture(old,paper),picture(current,paper),roll.z);
        float lip=abs(model.z);
        float edge=1.-.23*smoothstep(.81,.99,lip);
        float window=.91+.14*texture2D(field,paper*vec2(.61,.39)).g;
        float spot=.81+.19*cos(paper.x*18.85);
        float fall=1.-.17*abs(.61-paper.y);
        col*=window*edge*max(.21,.96*model.x)*fall*(.061+roll.w*spot);
        gl_FragColor=vec4(mix(fogTone,col,fade),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  scatter(w.site,'December · rotating calendar',g,m,pins,{far:283,cast:false,receive:false,mirror:true})
}

function boardLight(w:World){
  const dark=w.cue(64.69,65.57)*(1-w.cue(78.43,79.52))
  return (.51+.39*w.cue(.4,2.8)+.11*w.strength)*(1-.73*dark)*(1-w.cue(132,135))
}

function steel(w:World,pins:Pin[]){
  const foot=centre-frameH*.5
  w.piece('Billboard gantry',pins,(b,l)=>{
    b.box(frameW+.71,frameH+.69,.41,charcoal,[0,centre,-.47])
    for(const side of [-1,1]){
      const x=side*(frameW*.5+.117)
      b.box(.226,frameH+.39,.48,iron,[x,centre,-.037])
      const socket=centre+side*(frameH*.5+.117)
      b.box(frameW+.51,.244,.61,iron,[0,socket,-.047])
      b.box(.681,11.87,.679,iron,[side*5.36,4.36,-.942])
      b.box(.571,10.67,.13,charcoal,[side*5.36,4.51,-.58])
      b.box(1.71,1.47,1.82,0x686c71,[side*5.36,.136,-.971])
      b.box(1.84,.264,1.943,snow,[side*5.36,.971,-.971])
      bars(b,charcoal,[side*1.44,foot-.44,-.746],[side*5.31,1.436,-.941],.263)
      b.box(.18,.9,.311,brass,[x,foot+.513,.191])
      const rail=side*frameW*.499
      b.box(.082,1.24,.081,iron,[rail,foot+.169,1.19])
      for(let j=0;j<4;j++)b.cyl(.054,.054,.071,brass,[x,foot+.43+j*1.943,.247],[Math.PI/2,0,0],6)
    }
    b.box(frameW+.24,.19,1.63,iron,[0,foot-.41,.474])
    b.box(frameW+.12,.071,1.61,snow,[0,foot-.296,.472])
    b.box(frameW+.83,.224,1.01,snow,[0,centre+frameH*.5+.351,-.19])
    for(let j=0;j<23;j++){
      const h=.21+.41*(.5+.5*Math.cos(j*7.419))
      b.cone(.074,h,0xb7cdd8,[-7.91+j*.721,10.85-h*.5,.279],[Math.PI,0,0],5)
    }
    for(const x of [-5.39,.0,5.39]){
      b.box(.116,.163,1.211,charcoal,[x,10.841,.47])
      b.box(1.81,.264,.421,iron,[x,10.772,1.119],[.279,0,0])
      l.box(1.61,.121,.344,0xffceb2,[x,10.604,1.08],[.279,0,0],1.73)
      b.box(.116,.084,.179,brass,[x,10.921,.331])
    }
    for(const x of [5.89,6.47])b.box(.063,8.41,.076,charcoal,[x,4.89,-.817])
    for(let j=0;j<21;j++)b.box(.641,.051,.066,iron,[6.18,.884+.379*j,-.82])
    wire(b,[-5.27,3.1,-1],[5.17,3.1,-1],.031,0x191a23,.64)
    wire(b,[5.41,1.3,-.74],[7.31,.68,-1.1],.036,0x281b21,.53)
    b.box(1.38,1.28,.969,iron,[7.741,.49,-1.17])
    b.box(1.432,.18,1.11,snow,[7.741,1.19,-1.17])
    l.box(.13,.13,.082,red,[7.409,.71,-.66],undefined,1.82)
    for(const x of [-6.84,6.84]){
      boulder(b,snow,[x,-.21,.71],[2.57,1.26,1.88],18+Math.round(x))
      rod(b,[x-.38,.68,.29],[x+.37,1.19,.26],.061,iron,5)
    }
  },{far:283,pigment:pigment(w,'foil'),emission:w.lens(boardLight)})
  halos(w,w.offset(pins,0,7,1.48),red,25,13,.19,boardLight)
  for(const x of [-5.39,0,5.39])halos(w,w.offset(pins,x,10.594,1.24),0xffddbe,3.4,2.87,.28,boardLight)
}

export const calendarRoad:Place={
  number:117,id:'v-poslednikh-chislakh-dekabrya',name:'Calendar Road',accent:'#ff7962',duration:138.45,
  description:'Red slats count down eight December nights above snowbanks and glowing gables.',
  setting:{
    light:[
      [0x071025,0x304965,0x253856,0x8bc6eb,.941,.236],
      [0x0b1533,0x385174,0x2e4365,0xe2e8ff,.982,.143],
      [0x4a7099,0xf1b7aa,0x9baac3,0xffc88a,.37,.107],
    ],
    ground:['snow',0xabc1db,0xe8edfd],horizon:['city',0x24364e,0x576d89],
    sky:'crescent',air:'snow',lamps:'frost',bearing:-.459,haze:4.66,wet:.59,overcast:.47,
    changes:[.21,.476,.848,.973],
  },
  *build(w){
    const office=w.outing=new NightOffice()
    w.play(w=>{
      const gale=w.cue(58,62)*(1-w.cue(63,66))
      const storm=w.cue(102,117)*(1-w.cue(126,134))
      w.brush.breeze.value=.84+.41*gale+.25*storm
      w.brush.sparks.value=.76+.46*gale+.59*storm
      w.site.light.density+=.00094*gale+.00167*storm
    })
    const estate=new WinterPlots()
    const boards=w.row((p,r)=>{
      if(p.i!==95&&p.i!==78&&p.group%3!==1)return
      const yaw=(p.outer?1:-1)*r.range(.42,.81)
      const offset=p.i===95||p.i===78?19.67:r.range(-12,14)
      return estate.board(p,p.at(r.range(16.27,21.18),offset*p.sign,r.range(.81,1.09),-.08,yaw))
    })
    print(w,boards,office)
    steel(w,boards)
    yield
    w.piece('Banks of ploughed snow',banks(w,4).filter(clearForOffice).filter(besideGarden),b=>{
      for(let i=0;i<4;i++)boulder(b,snow,[i*2.43-3.53,-.44,Math.cos(i*1.43)*.391],[2.41,1.08+.47*Math.sin(i),1.72],511*i+4)
    },{far:139,pigment:pigment(w,'snow'),cast:false})
    const fenceLine=w.row(p=>p.at(7.21,-14.41,1,-.021))
    fence(w,fenceLine.filter(besideGarden),0x65362b,true,14.21)
    yield
    const cottagesHere=w.row((p,r)=>estate.home(p,p.at(r.range(28.91,35),r.range(-12.3,-4.69),r.range(.84,1.24),0,r.range(-.31,.27))))
    const winterLights=(clock:World)=>.69+.58*clock.cue(38,42)-.71*clock.cue(128,137)
    cottages(w,cottagesHere,{face:0x90382b,roof:0x342f39,trim:0xe3cab6,snow:true,smoke:true,power:winterLights})
    kitchen(w,cottagesHere,winterLights)
    decemberEaves(w,cottagesHere,winterLights)
    const tall=w.row((p,r)=>p.group%2===1&&estate.home(p,p.at(p.outer?65:46,r.range(4,11),r.range(.79,1.56)),true))
    apartments(w,tall,{wall:0x69717f,band:0x4f525d,pane:0xffb776,floors:4,bays:4,snow:true,balconies:true})
    yield
    const pine=[0x314842,0x375960,0x22394b]
    conifers(w,estate.plant(belt(w,3,26,5.31,.51,1.17),3),pine,snow,11.71)
    forestEdge(w,pine,19.52,snow,93)
    yield
    office.veranda=new Veranda()
    boardwalk(w)
    const blades=pond(w)
    railings(w)
    yield
    winterSky(w)
    yield* rink(w,blades)
    yield
    yield* station(w,office)
    mist(w,0xb1c4e9,.39,w=>.41+w.cue(62,74))
    // A leaf of paper tumbles around the foot of the frame.
    w.piece('Page in the wind',w.offset(boards,-5.39,3.21,1.47),(b,l)=>{
      b.box(.83,1.24,.027,0xf2e4ca,[0,0,0])
      l.box(.729,.156,.031,red,[0,.413,0])
      for(let i=0;i<4;i++)b.box(.53,.038,.032,iron,[0,.091-i*.14,0])
    },{far:123,cast:false,motion:(w,o,f)=>{
      const t=(w.t*.104+f/tau)%1
      o.position.set(t*11,-2.74*t+.33*Math.sin(t*tau),.56*Math.cos(f+w.t*.71))
      o.rotation.set(w.t*1.19+f,.56*Math.sin(f+w.t*1.71),.39*Math.sin(w.t+f))
      o.scale.setScalar(.849*Math.sin(Math.PI*t))
    }})
  },
}
