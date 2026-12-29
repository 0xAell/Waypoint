import type {Builder} from '../../core/builder'
import {rod,triangle,wire} from './forms'
import {tilt,up,type Pin,type World} from './world'

const red=0xb42226,seal=0xad281d,brass=0xd8a24a,paper=0xf8d7a1,ink=0x482534

export function envelope(b:Builder,wax=seal,card=paper){
  b.box(1.16,.748,.137,card,[0,0,0])
  triangle(b,0xe6ab7c,[-.58,.371,.077],[.58,.371,.077],[0,-.194,.077])
  triangle(b,card,[-.51,.371,.081],[.51,.371,.081],[0,-.146,.081])
  for(const s of [-1,1])rod(b,[s*.579,-.371,.071],[s*.111,-.069,.071],.014,0xb27858,4)
  b.cyl(.139,.137,.083,wax,[0,-.081,.079],up,9)
  b.cyl(.091,.091,.093,0xff7141,[0,-.081,.089],up,8)
  for(let i=0;i<6;i++)b.box(.063,.096,.041,i%2?red:0x2a5471,[-.41+i*.163,.317,-.091],tilt(-.351))
}

export function pillarBoxes(w:World,pins:Pin[],paint=red){
  w.piece('Post boxes',pins,b=>{
    b.cyl(.381,.39,.43,ink,[0,.129,0],undefined,13)
    b.cyl(.349,.39,1.27,paint,[0,.934,0],undefined,15)
    b.cyl(.324,.473,.119,ink,[0,1.6,0],undefined,17)
    b.ball(.329,paint,[0,1.65,0],[1,.347,1],11)
    b.box(.431,.19,.179,brass,[0,1.271,.311])
    b.box(.36,.119,.136,ink,[0,1.274,.356])
    b.box(.379,.411,.061,paper,[0,.776,.34])
    for(let i=0;i<4;i++)b.box(.216,.026,.031,ink,[0,.671+i*.061,.379])
    b.cyl(.373,.376,.041,brass,[0,.417,0],undefined,11)
  },{far:107})
}

export function lines(w:World,pins:Pin[],length=27.6,h=6.71,brown=0x75463b){
  w.piece('Overhead telephone lines',pins,b=>{
    for(const end of [-1,1]){
      const x=end*length*.5
      b.cyl(.116,.247,h+.71,brown,[x,h*.5-.116,0],undefined,8)
      b.box(.167,.129,2.291,brown,[x,h-.31,0])
      for(const z of [-.89,-.361,.44,.881])b.cyl(.079,.081,.249,0xc5b690,[x,h-.127,z],undefined,7)
    }
    for(const z of [-.89,-.361,.44,.881])wire(b,[-length*.5,h-.07,z],[length*.5,h-.07,z],.031,ink,1.31+z*.343,9)
  },{far:173})
}
