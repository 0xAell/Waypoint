import {canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {type as letter,type Pen} from './lettering'
import {figure,graphite,oval} from './profile'
import type {Site} from './site'

const fern=['#377262','#4d9669','#97ac59','#32635a','#b7ba78','#58a786']
const chalk='#fff7dc',brass='#e5ab5e'
const tapestries=[
  ['#534034','#987552','#e4bf88'],
  ['#17323d','#227773','#7bb5a1'],
  ['#512641','#976b6e','#f2875e'],
  ['#19476d','#579ba7','#92c8dd'],
  ['#24413f','#567569','#a7ab79'],
  ['#553835','#b77554','#eaa259'],
]

function backdrop(g:Pen,key:number){
  const [root,trim,lit]=tapestries[key]
  const rng=new Rng(33825+key*951)
  function box(x:number,y:number,w:number,h:number,ink:string|CanvasGradient){
    g.fillStyle=ink
    g.fillRect(x,y,w,h)
  }
  function stroke(x:number,y:number,u:number,v:number,ink:string,w:number){
    g.strokeStyle=ink
    g.lineWidth=w
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
  }
  function garden(x:number,y:number,spread:number,h:number){
    box(x-spread,y-8,spread*2,33,root)
    box(x-spread-4,y-8,spread*2+8,4,brass)
    for(let j=0;j<5;j++){
      const span=rng.range(.72,1.11)*h
      const a=x+spread*(j-2)*.38
      const b=a+rng.range(-.153,.153)*span
      stroke(a,y-8,b,y-span,'#32493c',2.1)
      for(let i=0;i<13;i++){
        const d=i%2===1?1:-1
        const t=rng.range(.09,.97)
        const w=rng.range(.089,.19)*span
        oval(g,a+(b-a)*t+w*d*.5,y-span*t,w,w*.32,rng.pick(fern),-d*(.27+t*.61))
      }
    }
  }
  const wall=g.createLinearGradient(0,14,0,171)
  wall.addColorStop(0,root);wall.addColorStop(.38,lit);wall.addColorStop(1,trim)
  box(0,0,320,192,wall)
  for(let i=0;i<60;i++){
    const p=i*5.43
    box(p,16,2.26,161,'#18253433')
    box(p,16,.76,161,'#fff4bd45')
  }
  if(key===0||key===3){
    box(46,35,225,94,root)
    box(48,37,221,90,brass)
    box(51,40,215,84,'#fcf3d8')
    if(key===3){
      const scale=g.createLinearGradient(52,54,222,109)
      scale.addColorStop(0,trim)
      scale.addColorStop(1,graphite)
      box(51,40,215,84,scale)
      oval(g,144,93,24,23,'#d4faeb')
      oval(g,150,88,19,20,'#5da6b1')
      g.strokeStyle=chalk
      g.lineWidth=1.389
      for(let i=0;i<4;i++){
        g.beginPath()
        g.ellipse(158,81,52,21,-.338+i*.211,0,Math.PI*2)
        g.stroke()
        oval(g,221+i*7,101-i*6,i*.96+1,i*.96+1,brass)
      }
      for(let i=0;i<37;i++)oval(g,rng.range(57,261),rng.range(45,118),.83,.83,chalk)
      letter(g,'SOLAR',84,59,8,44,chalk,'Arial')
    }else oval(g,179,72,20,20,lit)
    for(let j=0;j<3&&key===0;j++){
      g.fillStyle=[trim,root,graphite][j]
      g.beginPath()
      g.moveTo(51,124)
      for(let i=0;i<=54;i++){
        const x=51+i*215/54
        const y=85+j*14+Math.sin(i*.14+j*3)*13+rng.range(-4,4)
        g.lineTo(x,y)
      }
      g.lineTo(266,124);g.closePath();g.fill()
    }
    box(56,139,203,26,root)
    box(54,137,205,12,trim)
    box(58,135,192,2,chalk)
    box(66,123,48,20,graphite)
    box(69,125,42,14,'#67949a')
    g.save()
    g.translate(key===3?193:142,112)
    g.scale(.48,.48)
    figure(g,rng,0,0)
    g.restore()
    box(67,139,203,29,root)
    box(65,137,211,4,chalk)
    for(let i=0;i<19;i++)box(83+i*9,144,2,22,trim)
    garden(28,155,17,58)
    garden(292,155,14,98)
  }else if(key===1||key===4){
    box(94,31,132,141,root)
    box(97,34,126,137,trim)
    box(107,53,106,117,graphite)
    for(let i=0;i<2;i++){
      const x=111+50*i
      const sheen=g.createLinearGradient(x,47,x+47,154)
      sheen.addColorStop(0,lit)
      sheen.addColorStop(.47,trim)
      sheen.addColorStop(.91,root)
      box(x,56,48,114,sheen)
      box(x+3,111,42,3,chalk)
      box(x,64,47,1,brass)
    }
    letter(g,key===1?'GARDENS':'RIVER',160,43,11,94,chalk,'Arial')
    box(222,78,11,24,graphite)
    box(224,81,7,9,chalk)
    box(224,95,3,3,lit)
    box(96,72,2,83,chalk)
    garden(56,152,34,key===1?89:113)
    garden(264,153,37,key===1?117:79)
  }else{
    box(23,27,274,143,root)
    box(27,31,266,135,graphite)
    for(let col=0;col<3;col++){
      const x=34+86*col
      if(col===1){
        box(x,36,77,125,trim)
        for(let k=0;k<15;k++){
          g.beginPath()
          g.strokeStyle=k%2===0?brass:chalk
          g.lineWidth=1.7
          g.moveTo(x+7,126-k*5)
          g.bezierCurveTo(x+35,117-k*3.91,x+36,95-k*3.28,x+70,139-5.41*k)
          g.stroke()
        }
        continue
      }
      for(let shelf=0;shelf<4;shelf++){
        const y=62+shelf*31
        box(x,y,79,4,root)
        box(x,y+3,79,1,chalk)
        for(let i=0;i<10;i++){
          const tint=rng.pick([chalk,lit,trim,root,'#627b97','#cdc0a1'])
          const h=rng.range(11,20)
          box(x+3+7*i,y-h,6.1,h,tint)
          box(x+3+7*i,y-h,6.1,2,brass)
          box(x+4+7*i,y-h+4,4.3,2.1,chalk)
        }
      }
    }
    garden(key===2?240:80,157,18,56)
  }
  box(0,0,320,11,graphite)
  box(0,11,320,3,lit)
  box(0,167,320,25,root)
  box(0,171,320,2,lit)
  for(const x of [52,151,265]){
    const y=(key===1||key===4)&&x===151?22:rng.range(31,48)
    stroke(x,1,x,y,graphite,1.6)
    oval(g,x,y,12,8,brass)
    oval(g,x,y+3.7,11,5.2,chalk)
    const pool=g.createRadialGradient(x,y+7,6,x,y+13,53)
    pool.addColorStop(0,'#fff7bf87');pool.addColorStop(1,'#ffdb9200')
    box(x-58,y-51,116,121,pool)
  }
  const shade=g.createLinearGradient(0,0,320,0)
  shade.addColorStop(0,'#101b28a2')
  shade.addColorStop(.22,'#17203510')
  shade.addColorStop(.84,'#17203520')
  shade.addColorStop(1,'#101b2891')
  box(0,0,320,192,shade)
  box(0,0,4,192,graphite)
  box(4,0,2,192,trim)
}

/** A single sheet for six walk-through lobbies and a separate strip
 * for riders on the moving walkway between the wall and the glass. */
export function foyers(site:Site){
  const map=site.texture(canvasTexture(960,512,g=>{
    for(let i=0;i<6;i++){
      g.save()
      g.translate(i%3*320,Math.floor(i/3)*192)
      g.beginPath();g.rect(0,0,320,192);g.clip()
      backdrop(g,i)
      g.restore()
    }
    for(let i=0;i<12;i++){
      g.save()
      g.translate(i*80,384)
      g.beginPath();g.rect(0,0,80,128);g.clip()
      figure(g,new Rng(i*317+448),40,24)
      g.restore()
    }
  }))
  map.anisotropy=4
  return map
}

// The local wall follows the actual perimeter of the curved podium.
// Intersect the ray with floor / ceiling, then the balustrade, the
// walkway and the background. Wrap the moving slots across the UV seam.
export const concourse=/*glsl*/`
  uniform sampler2D passages;
  varying vec3 passage;
  vec3 throughHall(vec2 look,vec2 uv,float seed,vec2 aa){
    float level=floor(passage.x);
    float span=passage.y;
    float perimeter=passage.z;
    vec2 position=vec2(uv.x*perimeter,fract(passage.x)*span);
    float reach=mix(span-position.y,position.y,step(0.,look.y))/max(abs(look.y),.0001);
    float dist=min(2.634,reach);
    vec2 hit=position-look*dist;
    vec2 course=vec2(floor(perimeter/6.28+.5),1.);
    vec2 back=hit*course/vec2(perimeter,span);
    float frame=mod(floor(back.x),course.x);
    float theme=mod(frame+seed+level*5.,6.);
    vec2 choice=vec2(mod(theme,3.),floor(theme/3.));
    vec2 wall=vec2(fract(back.x),clamp(back.y,0.,1.));
    vec2 pixel=vec2(1.5)+vec2(317.,189.)*wall+vec2(choice.x,1.-choice.y)*vec2(320.,192.);
    pixel.y+=128.;
    vec2 texel=1./vec2(960.,512.);
    vec2 dx=vec2(min(.12,aa.x*1.21),0.);
    vec2 dy=vec2(0.,min(.14,aa.y*1.63));
    vec3 room=textureGrad(passages,pixel*texel,dx*.15,dy*.46).rgb;
    // Low screen at the ceiling and a polished tile floor with a
    // diffused band of light from the back of the lobby.
    if(dist<2.634){
      float t=dist/2.634;
      float joint=step(.94,fract(hit.x*.69))*.142;
      float light=step(.32,fract(hit.x*.523))*step(fract(hit.x*.523),.57);
      light*=step(.16,t)*step(t,.85);
      vec3 ceramic=mix(vec3(.138,.156,.186),room,.33)*(.68+.25*t-joint);
      vec3 roof=vec3(.134,.123,.106)*(.92-joint)+vec3(1.,.86,.66)*light;
      room=mix(ceramic,roof,step(span*.5,hit.y));
    }
    vec2 lane=position-look*1.106;
    float direction=sign(mod(level+seed,2.)-.5);
    float n=floor(perimeter/1.528+.5);
    float travel=seconds*direction*(.647+.299*code(vec2(level,seed)));
    float slot=(lane.x-travel)*n/perimeter;
    float entry=mod(floor(slot),n);
    float face=code(vec2(entry+37.,seed+31.*level));
    float available=step(.482,face);
    float height=1.678+.116*sin(entry*19.+seed)+.012*sin(2.*seconds+36.*face);
    float mirror=sign(fract(297.*face)-.5);
    float offset=(fract(slot)-.5)*perimeter/n+.31*(fract(277.*face)-.5);
    vec2 person=vec2(40.+offset*mirror*100.,104.+100.*(lane.y-height));
    vec2 crop=clamp(person,vec2(1.7),vec2(78.3,126.3));
    vec2 address=crop+vec2(80.*mod(entry*5.+seed+level*7.,12.),0.);
    vec4 rider=textureGrad(passages,address*texel,dx*.39,dy*1.072);
    vec2 visible=1.-step(vec2(.01),abs(person-crop));
    float passenger=visible.x*visible.y*step(1.106,dist)*available;
    float dye=fract(319.*face);
    vec3 coat=mix(rider.rgb,rider.gbr,smoothstep(.22,.97,dye)*step(lane.y,height-.207));
    room=mix(room,coat,rider.a*passenger);
    // Tempered glass balustrade with a low continuous opaque parapet.
    vec2 near=position-look*.71;
    float screen=1.-smoothstep(.719,.755,near.y);
    float bar=1.-smoothstep(.018,.042,abs(near.y-.982));
    float support=1.-smoothstep(.008,.033,abs(fract(near.x*.48)-.5));
    float plate=1.-smoothstep(.975,1.013,near.y);
    vec3 metal=mix(vec3(.054,.109,.143),vec3(.16,.28,.31),.73+.22*sin(near.x*1.89));
    vec3 front=mix(room,room*.81+vec3(.029,.079,.094),plate);
    front=mix(front,metal,max(screen,support*plate));
    front+=vec3(.94,.49,.21)*(bar*.73+.91*step(.683,near.y)*screen);
    room=mix(room,front,step(.709,dist));
    return room*(.443+.229*dark);
  }
`
