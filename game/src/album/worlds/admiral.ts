import {loft,ring,rod,stem,twig,wire} from './forms'
import {pigment} from './pigment'
import {tau,up,type Motion,type Pin,type World} from './world'

const hull=0x243452,red=0xb72429,milk=0xe9dfc4,wood=0x9f5837,metal=0x606a84,amber=0xffb957,cyan=0xa0f7ff

/** A short, wide-beamed escort, two funnels raked aft. */
export function escort(w:World,pins:Pin[],passage:Motion,awake:(w:World)=>number){
  w.piece('The admiral’s cutter',pins,(b,l)=>{
    loft(b,red,[[-1.63,7.39,1.71],[-.37,10.941,2.93],[.631,11.39,3.21]],29)
    loft(b,hull,[[.573,11.31,3.21],[2.63,12.73,3.59,.171],[3.019,12.91,3.47,.171]],29)
    ring(b,milk,.171,2.91,0,12.79,3.531,.127,1,41)
    for(let j=0;j<21;j++){
      const z=(j-10)*.331,x=12.93*Math.sqrt(1-(z/3.487)**2)
      b.box(x*2,.147,.33,j%3?wood:0xaa6041,[.171,3.031,z])
    }
    for(const s of [-1,1]){
      for(let j=0;j<15;j++){
        const x=(j-7)*1.39
        const z=s*3.48*Math.sqrt(1-(x/12.369)**2)
        b.cyl(.293,.293,.57,metal,[x,1.71,z-.133*s],up,9)
        l.cyl(.169,.169,.591,amber,[x,1.71,z-.139*s],up,9)
        b.box(.089,.813,.089,milk,[x,3.493,z])
      }
      for(let j=0;j<13;j++){
        const x=(j-6)*1.239
        l.box(.893,.713,.139,amber,[x,4.091,2.39*s])
        b.box(.097,.779,.191,wood,[x,4.091,2.39*s])
      }
      for(let j=0;j<4;j++){
        const x=1.73+j*1.213
        l.box(1.013,1.173,.139,cyan,[x,6.211,2.069*s])
        b.box(.121,1.213,.191,wood,[x,6.211,2.069*s])
      }
      if(s>0)for(let j=0;j<5;j++){
        const z=(j-2)*.737
        l.box(.119,1.179,.631,cyan,[6.033,6.211,z])
      }
    }
    ring(b,milk,.171,3.831,0,12.73,3.431,.063,1,37)
    b.box(15.933,1.731,4.73,milk,[0,3.93,0])
    b.box(16.479,.237,5.31,wood,[0,4.891,0])
    b.box(4.91,2.139,4.117,milk,[3.53,6.079,0])
    b.box(5.637,.19,4.711,hull,[3.53,7.197,0])
    for(let j=0;j<2;j++){
      const x=-1.031-j*3.69
      b.cyl(.869,1.013,5.113,red,[x-.47,7.291,0],[0,0,.191],17)
      b.cyl(.91,.91,.773,hull,[x-.891,9.581,0],[0,0,.191],17)
      b.cyl(.931,.931,.271,milk,[x-.79,9.073,0],[0,0,.191],17)
      b.cyl(.873,.873,.297,metal,[x-.963,10.017,0],[0,0,.191],17)
    }
    for(const x of [-8.63,8.931]){
      twig(b,wood,[x,2.793,0],[x,12.417,0],.191,.071,9)
      rod(b,[x,10.91,-1.931],[x,10.91,1.931],.073,milk)
      for(const s of [-1,1])wire(b,[x,11.791,0],[x*.931,3.73,2.171*s],.037,metal,.191)
      l.ball(.209,amber,[x,12.471,0],1,7,2.33)
    }
    wire(b,[-8.63,12.079,0],[8.931,12.079,0],.047,hull,1.311)
    rod(b,[0,5.11,0],[.19,8.17,0],.13,hull)
    b.box(.71,1.11,.813,red,[8.91,11.537,0])
    // Open steering gear and two copper life rings on either beam.
    for(const s of [-1,1])for(const x of [-5.11,4.419]){
      b.torus(.491,.131,red,[x,4.123,2.619*s])
      for(let j=0;j<4;j++)b.ball(.139,milk,[x+.49*Math.cos(j*tau/4),4.123+.49*Math.sin(j*tau/4),2.623*s],1,6)
    }
    for(const s of [-1,1])for(let j=0;j<5;j++){
      stem(l,j%2?milk:cyan,t=>[11.19-25.79*t,.237+.109*Math.sin(17.71*t+j),
        s*(1.631+4.131*t+.37*j+.211*Math.sin(17*t+j))],t=>.069*Math.sin(t*Math.PI),31,4,.39)
    }
  },{far:233,margin:6,pigment:pigment(w,'wood'),emission:w.lens(awake),motion:passage})
}
