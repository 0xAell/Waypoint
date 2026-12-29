import * as T from 'three'
import {canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {type as letter,type Pen} from './lettering'
import {atmosphere} from './horizon'
import type {Site} from './site'

const palette=[
  ['#552c28','#e48042','#fff0c7'],['#123e36','#51a676','#cbe69e'],
  ['#313456','#e47e5e','#f2e5bf'],['#164269','#3ca5b8','#d0fff8'],
  ['#392347','#ee7e83','#fee7bf'],['#154052','#46a6be','#d6f8fa'],
  ['#502d19','#b47648','#ffe8cc'],['#093948','#f28f74','#ffe9aa'],
  ['#183054','#9181ba','#ffecbf'],['#243b40','#eb6e37','#b9ebfb'],
  ['#363059','#d67b68','#fff6c8'],['#164947','#be9a55','#fef5ce'],
]

function room(g:Pen,id:number,shopfront:boolean){
  const [dark,accent,ivory]=palette[id],rng=new Rng(5783+237*id)
  const box=(x:number,y:number,w:number,h:number,col:string)=>{
    g.fillStyle=col;g.fillRect(x,y,w,h)
  }
  function oval(x:number,y:number,rx:number,ry:number,color:string,rot=0){
    g.fillStyle=color
    g.beginPath();g.ellipse(x,y,rx,ry,rot,0,Math.PI*2);g.fill()
  }
  function stroke(x:number,y:number,u:number,v:number,c:string,w:number){
    g.lineWidth=w;g.strokeStyle=c
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
  }
  const books=(x:number,y:number,n:number)=>{
    for(let i=0;i<n;i++){
      const width=rng.range(3.7,6.38),h=rng.range(13,25)
      const col=rng.pick([ivory,accent,'#865943','#547d6f','#a04136','#9da99e'])
      box(x,y-h,width-.57,h,col)
      box(x+.7,y-h+2,width-1.51,1.13,'#ffebc780')
      x+=width
    }
  }
  const plant=(x:number,y:number,h:number)=>{
    stroke(x,y,x,y-h*.76,'#3a6340',1.96)
    for(let j=0;j<12;j++){
      const r=rng.range(.064,.141)*h
      const sign=j%2?1:-1
      const col=rng.pick(['#256746','#2e8254','#83a245','#96b361','#6c934d'])
      oval(x+sign*r*.51,y-h*(.2+j*.06),r*.57,r*1.34,col,sign*.795)
    }
    box(x-.108*h,y-.181*h,.216*h,.204*h,ivory)
    box(x-.125*h,y-.196*h,.25*h,.0414*h,accent)
    box(x,y-.152*h,.091*h,.161*h,'#7b553c4f')
  }
  const pots=(x:number,y:number,n:number)=>{
    for(let j=0;j<n;j++){
      const w=rng.range(5,10),h=rng.range(7,13),c=rng.pick([ivory,accent,'#528996'])
      oval(x,y-h,w,h,c)
      box(x-w*.44,y-h*2,w*.88,h,c)
      oval(x,y-h*2,w*.44,h*.16,dark)
      oval(x-w*.43,y-h*1.23,w*.22,h*.3,'#fff5e383')
      x+=28
    }
  }
  const cabinet=id===2||id===8||id===11
  const leaf=id===1||id===5
  const cafe=id===0||id===10
  if(!shopfront){
    const shade=g.createLinearGradient(0,0,0,192)
    shade.addColorStop(0,'#151e29')
    shade.addColorStop(.29,dark)
    shade.addColorStop(.86,accent)
    shade.addColorStop(1,'#372e29')
    g.fillStyle=shade;g.fillRect(0,0,320,192)
    for(let i=0;i<28;i++)box(i*12,16,1.6,156,'#e6d2a32e')
    box(0,172,320,20,dark)
    box(0,173,320,2,ivory)
    box(0,7,320,8,accent)
    box(21,16,278,3,ivory)
    if(cabinet||cafe||leaf||id===6){
      for(const x of [13,176]){
        box(x,33,131,124,dark)
        box(x+5,39,121,114,'#131b2790')
        for(const y of [66,96,126,156]){
          box(x,y,131,4,accent)
          box(x,y+4,131,1.3,ivory)
          if(cabinet)books(x+2,y,25)
          else if(leaf){
            for(let k=0;k<6;k++)plant(x+11+21*k,y,rng.range(21,29))
          }else if(cafe){
            for(let k=0;k<9;k++){
              const r=x+6+13.3*k
              box(r,y-16,10,16,k%3?accent:'#809c76')
              box(r+1,y-11,8,6,ivory)
              box(r,y-17,10,2,'#d3ad63')
            }
          }else pots(x+10,y,5)
        }
      }
      for(const x of [22,145,296])box(x,24,4,146,'#aba99b')
    }else{
      box(27,32,266,117,'#14202a')
      box(32,37,256,107,ivory)
      oval(109,77,32,32,accent)
      for(let i=0;i<22;i++){
        const x=39+i*11
        const h=19+19*(1+Math.sin(i*.61))+13*rng.next()
        box(x,142-h,9.73,h,i%2?dark:'#407787')
      }
      for(let j=0;j<18;j++)stroke(208,62+j*1.37,257,47+j*1.64,accent,.93)
      box(141,150,38,8,ivory)
      box(146,154,26,1,dark)
      if(id===3||id===9){
        box(102,57,127,49,dark)
        letter(g,id===9?'VELOCITY':'ORBIT LAB',165,78,14,109,ivory,'Arial')
      }
    }
    for(let i=0;i<3;i++){
      const x=51+104*i
      const y=24+8*((id+i)%3)
      stroke(x,2,x,y,'#c19a63',1.43)
      oval(x,y,12,7,accent)
      oval(x,y+4,11,3,ivory)
      const beam=g.createRadialGradient(x,y+4,1,x,y+31,49)
      beam.addColorStop(0,'#fff2bc64');beam.addColorStop(1,'#ffdf9b00')
      g.fillStyle=beam;g.fillRect(x-59,y,118,87)
    }
    return
  }
  if(id===9){
    for(const dx of [0,171]){
      g.lineWidth=5;g.strokeStyle='#132537'
      for(const x of [34,112]){
        g.beginPath();g.arc(x+dx,146,28,0,6.29);g.stroke()
        for(let k=0;k<7;k++)stroke(x+dx,146,x+dx+26*Math.cos(k*.89),146+26*Math.sin(k*.89),'#92a39d',.9)
      }
      stroke(dx+34,146,dx+68,145,accent,5)
      stroke(dx+34,146,dx+57,112,accent,4)
      stroke(dx+49,98,dx+68,145,accent,5)
      stroke(dx+68,145,dx+99,109,accent,4)
      stroke(dx+98,109,dx+56,114,accent,5)
      stroke(dx+112,146,dx+95,93,ivory,4)
      stroke(dx+94,93,dx+82,93,dark,4)
      stroke(dx+39,98,dx+59,98,dark,6)
    }
    box(0,175,320,17,dark)
    box(0,175,320,2,ivory)
    return
  }
  if(leaf){
    for(let j=0;j<29;j++)plant(8+rng.range(0,304),rng.range(159,199),rng.range(61,141))
    return
  }
  for(const x of [7,181]){
    box(x,129,130,63,dark)
    box(x+4,135,121,53,accent)
    for(let i=0;i<14;i++)box(x+8+i*8.2,136,3.46,46,'#292d4161')
    box(x-4,126,137,8,ivory)
    box(x,133,129,4,'#36291aa3')
    if(cabinet)books(x+8,126,21)
    else if(cafe||id===6)pots(x+8,126,5)
    else{
      const color=id===7?'#fda587':ivory
      oval(x+67,99,24,30,color)
      oval(x+67,96,18,20,accent)
      if(id===3){
        box(x+48,72,38,19,'#15263d')
        for(let j=0;j<4;j++)box(x+55+j*7,78,3,6,'#8eece4')
      }
      box(x+58,112,18,11,dark)
      box(x+53,121,28,5,accent)
    }
  }
  plant(149,186,106)
}

export function interiors(site:Site,page:number){
  const rooms=site.texture(canvasTexture(1280,384,g=>{
    for(let i=0;i<8;i++){
      g.save()
      g.translate((i%4)*320,Math.floor(i/4)*192)
      g.beginPath();g.rect(0,0,320,192);g.clip()
      room(g,page*4+i%4,i>=4)
      g.restore()
    }
  }))
  rooms.anisotropy=4
  const material=new T.ShaderMaterial({
    uniforms:{...site.u,rooms:{value:rooms}},
    vertexShader:/*glsl*/`
      varying vec2 local,span;
      varying vec3 place,sight;
      varying float id;
      void main(){
        place=(instanceMatrix*vec4(position,1.)).xyz;
        local=uv;
        span=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
        vec3 eye=cameraPosition-place;
        sight=vec3(dot(eye,instanceMatrix[0].xyz)/span.x,eye.y,dot(eye,instanceMatrix[2].xyz));
        id=instanceColor.x;
        gl_Position=projectionMatrix*viewMatrix*vec4(place,1.);
      }
    `,
    fragmentShader:atmosphere+/*glsl*/`
      uniform sampler2D rooms;
      varying vec2 local,span;
      varying vec3 place,sight;
      varying float id;
      vec4 item(vec2 at,float layer){
        vec2 index=vec2(mod(id,4.),1.-layer);
        vec2 q=clamp(at,vec2(.008),vec2(.992));
        return texture2D(rooms,(q+index)/vec2(4.,2.));
      }
      float profile(vec2 p,vec2 axis){
        return 1.-smoothstep(.83,1.09,length(p/axis));
      }
      // A distant figure is visible above the counter. Work in metres
      // to preserve scale across the different widths of shop windows.
      vec3 clerk(vec3 room,vec2 p){
        float t=seconds*.61+id*.87;
        float lean=.047*sin(t*2.+.96);
        p.y-=sin(id*1.74)*.061;
        p.x-=.237*span.x*sign(cos(id*2.72))+.21*sin(t);
        float shoulder=profile(p-vec2(0.,1.419),vec2(.251,.153));
        float jacket=profile(p-vec2(0.,1.113),vec2(.217,.487));
        float neck=profile(p-vec2(.54*lean,1.542),vec2(.066,.134));
        float head=profile(p-vec2(lean,1.679),vec2(.113,.156));
        float hair=profile(p-vec2(lean-.012,1.743),vec2(.123,.114));
        float apron=step(.67,p.y)*step(p.y,1.31)*step(abs(p.x),.137);
        vec3 coat=mix(vec3(.026,.082,.113),vec3(.223,.117,.066),apron);
        vec3 face=mix(vec3(.291,.154,.074),vec3(.057,.043,.041),hair);
        room=mix(room,coat,max(shoulder,jacket));
        return mix(room,face,max(max(head,hair),neck));
      }
      void main(){
        vec2 slope=-sight.xy/max(.01,sight.z)/span;
        float depth=2.64;
        vec2 ends=mix(local,1.-local,step(vec2(0.),slope))/max(abs(slope),vec2(.0001));
        float reach=min(depth,min(ends.x,ends.y));
        vec2 hit=local+slope*reach;
        float bays=max(1.,floor(span.x/5.6+.46));
        vec2 bay=vec2(fract(hit.x*bays),hit.y);
        vec3 back=item(bay,0.).rgb;
        back*=1.-.43*step(.974,bay.x);
        float curtain=(1.-smoothstep(.14,.18,abs(hit.x-.5)))*smoothstep(.87,.9,hit.y);
        if(reach<depth){
          float edge=1.-reach/depth;
          if(ends.y<ends.x){
            float rows=fract(hit.x*9.);
            float light=step(.34,rows)*step(rows,.53)*step(.21,edge)*step(edge,.81);
            vec3 floor=mix(vec3(.082,.156,.188),back,.26)*(.46+.39*edge);
            vec3 ceiling=vec3(.081,.092,.109)+vec3(1.,.869,.631)*light;
            back=mix(floor,ceiling,step(.5,hit.y));
          }else{
            vec2 q=vec2(reach/depth,hit.y);
            back=mix(vec3(.27,.157,.09),item(q,0.).rgb,.688)*(.39+.52*edge);
            back*=1.-.37*step(.86,fract(q.x*6.));
          }
        }
        vec2 p=(local+slope*1.781-vec2(.5,0.))*span;
        if(reach>1.782)back=clerk(back,p);
        vec2 show=local+slope*.731;
        float along=(show.x-.5)*span.x;
        show.x=(abs(along)-1.28)/max(.1,span.x*.5-1.28);
        vec4 wares=item(show,1.);
        back=mix(back,wares.rgb,wares.a*step(.733,reach)*step(0.,show.x));
        float side=clamp(sight.z/max(.01,length(sight)),0.,1.);
        float sheen=.11+.46*pow(1.-side,3.);
        float horizon=smoothstep(.39,.69,local.y-.11*slope.y+.07*local.x);
        vec3 weather=mix(vec3(.11,.157,.213)*(1.-dark),skyline,horizon);
        float streak=smoothstep(.91,.996,cos(.72*place.x+.61*place.z+2.11*slope.x));
        vec3 col=mix(back*(.537+.391*dark),weather,sheen);
        col+=vec3(.021,.037,.052)*streak;
        col+=vec3(.273,.195,.103)*curtain;
        float frosted=1.-smoothstep(.016,.022,abs(local.y-.361));
        col+=vec3(.281,.291,.291)*frosted;
        float d=length(cameraPosition-place);
        float mist=1.-exp(-d*d*fogRate*fogRate);
        gl_FragColor=vec4(mix(col,fogTone,max(cloud,mist)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  return material
}
