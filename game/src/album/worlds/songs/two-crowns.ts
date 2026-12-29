import {halos} from '../air'
import {apartments,fence} from '../buildings'
import {banks} from '../flora'
import {hoop,rod,Strokes,twig} from '../forms'
import {cane,clusters} from '../garden'
import {brilliant,enamel} from '../jewels'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type World} from '../world'

const gold=0xe3a356,ruby=0xff1744,sapphire=0x3474ff,blush=0xffb796,velvet=0x611837
const close=(w:World)=>w.arc(.115,.201,.291,.37)+w.arc(.392,.439,.567,.66)+w.arc(.736,.846,.881,.986)
const longing=(w:World)=>w.rise(.616,.694)

function rings(w:World,jewellers:Pin[]){
  for(const side of [-1,1]){
    const paint=side===1?ruby:sapphire
    const stone=enamel(w,w=>1.36+.73*close(w)+.39*w.strength)
    w.piece(side===1?'Ruby consort':'Sapphire consort',jewellers,(b,l)=>{
      hoop(b,gold,0,0,0,4.61,4.61,.271,0,tau,1,49)
      hoop(l,paint,0,0,0,4.71,4.71,.141,0,tau,1.16,49)
      hoop(b,gold,0,0,.491,4.43,4.43,.103,0,tau,1,49)
      for(let k=0;k<23;k++){
        const a=tau*k/23
        b.ball(.153,gold,[4.37*Math.sin(a),4.37*Math.cos(a),.417],1,5)
      }
      for(let i=0;i<5;i++){
        const a=(i-2)*.331
        const x=Math.sin(a),y=Math.cos(a)
        const h=i===2?7.061:i%2?5.926:5.361
        twig(b,gold,[4.413*x,4.413*y,.319],[h*x,h*y,.357],.51,.061,6)
        brilliant(l,paint,[h*x,h*y,.449],[.46,.561,.321],6)
      }
      brilliant(l,paint,[0,0,.237],[2.781,3.519,2.411],9,side*.41)
      for(const s of [-1,1]){
        rod(b,[0,4.61*s,0],[0,3.249*s,.211],.076,gold)
        b.ball(.274,gold,[0,3.49*s,.211],1,7)
      }
    },{pigment:pigment(w,'foil'),emission:stone,far:247,motion:(w,o)=>{
      const k=close(w)
      o.position.set(side*(5.53-3.33*k),8.26+1.27*Math.cos(.247*w.t+.34*side),side*(.41+2.37*k))
      o.rotation.set(.113*Math.cos(w.t*.27),side*(-.44+.34*Math.sin(w.t*.231)),side*(-.18+.51*k))
    }})
    w.glow(w.offset(jewellers,side*4.71,8.47,0),paint,15.71,w=>1.19+1.71*close(w))
    halos(w,w.offset(jewellers,side*4.71,8.37,2.271),paint,17,17,.43,w=>.589+.471*close(w))
  }
}

function cinema(w:World,at:Pin[]){
  w.piece('Double feature · velvet arcade',at,(b,l)=>{
    b.box(25.31,12.81,5.44,velvet,[0,6.19,-8.77])
    b.box(17.81,3.17,5.73,velvet,[0,13.61,-8.77])
    b.box(11.13,1.83,5.97,velvet,[0,15.74,-8.77])
    const bars=new Strokes()
    for(let i=0;i<53;i++){
      const x=-12.01+i*.462
      const h=Math.abs(x)<5.31?16.71:Math.abs(x)<8.191?15.31:12.83
      bars.band([x,3.81,-5.741],[x,h,-5.741],[.054,0,0])
    }
    bars.merge(b,gold)
    for(const side of [-1,1]){
      b.cyl(.573,.67,13.17,gold,[11.76*side,6.34,-5.17],undefined,11)
      l.cyl(.197,.319,12.57,side===1?ruby:sapphire,[11.76*side,6.84,-4.61],undefined,9,1.61)
      for(let i=0;i<4;i++){
        const x=(1.24+i*2.73)*side
        b.box(2.331,3.31,.319,gold,[x,1.43,-5.833])
        l.box(1.91,2.17,.321,blush,[x,1.71,-5.671],undefined,.83)
        b.box(.107,3.11,.51,velvet,[x,1.47,-5.53])
      }
      for(const y of [3.12,3.73])l.box(11.81,.097,.131,blush,[5.78*side,y,-2.711])
    }
    b.box(24.44,.871,3.61,velvet,[0,3.43,-4.54])
    for(let i=0;i<33;i++)l.ball(.083,blush,[-11.53+i*.721,3.43,-2.671],1,5,2.03)
  },{far:236,emission:w.lens(w=>1.31-.981*longing(w)+.73*close(w))})
}

export const twoCrowns:Place={
  number:2,id:'roi-did-i-tell-u',name:'Two Crowns Arcade',accent:'#ff5276',duration:379.368,
  description:'Two jewelled crowns cross above the velvet cinema while scarlet roses spill over the pavement.',
  setting:{
    light:[[0x16244c,0xee5678,0x723953,0xff8494,.751,.126],[0x161031,0x6e3987,0x413a6a,0x96e4ff,.97,.193],
      [0x392753,0xee905e,0xa95562,0xff9c65,.631,.134]],
    ground:['paving',0x2d1b34,0x703551],horizon:['city',0x201936,0x66376a],
    sky:'binary',air:'petals',lamps:'copper',wet:.84,bearing:-.461,haze:3.26,
  },
  *build(w){
    const marquees=w.row(p=>p.feature()&&p.at(26.34,13.71*p.sign,1,-.21,p.outer?.261:-.261))
    w.assembly(marquees,241)
    rings(w,marquees)
    yield
    cinema(w,marquees)
    const petals=banks(w,3,.39)
    clusters(w,petals,[0xd91c48,0xee5356,0xbf1547,0xff98a6])
    fence(w,w.row(p=>p.at(6.71,-p.sign*14.17)),gold,false,16.37)
    w.piece('The bouquet on the rail',w.row(p=>p.at(10.4,-p.sign*12.41,1,-.14)),b=>{
      b.box(4.17,.839,2.61,velvet,[0,.213,0])
      b.box(4.29,.169,2.71,gold,[0,.57,0])
      cane(b,0,.391,-.631,3.13,1.17,0x1c6147,ruby)
      cane(b,1.41,.39,.16,1.9,.87,0x286c4e,0xff9583)
      cane(b,-1.33,.36,.5,2.04,.981,0x267043,0xbb163c)
    },{far:124,cast:false,motion:(w,o,f)=>{o.rotation.z=.043*Math.sin(f+w.t*1.71);o.scale.y=1+.231*close(w)}})
    yield
    apartments(w,w.row((p,r)=>p.at(p.outer?54:48,r.range(-7,7),[1.39,r.range(.71,1.36),1.13],-.26)),{
      wall:0x74455b,band:0xb3756e,bays:9,floors:6,pane:0xffb788,balconies:true,bright:.64,
      power:w=>.73+.46*close(w)-.49*longing(w),
    })
    w.play(w=>{w.brush.sparks.value=.37+.83*close(w)+.48*longing(w)})
  },
}
