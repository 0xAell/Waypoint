import * as T from 'three';
import { clamp, lerp, smooth } from '../core/math';
import type { Local } from './footfall';
import { pourAt, spout } from './teaTrolley';

const { PI, abs, sin, cos } = Math;
const up = new T.Vector3(0,1,0);
const axis = new T.Vector3();

/** Place a palm in the space of a moving object. The arms are solved after
 * both hands, so they can share a single parcel, sheet, broom or loaf. */
function grip(hand: T.Bone, prop: T.Bone, x: number, y: number, z: number, pitch = 0, roll = 0) {
  hand.position.set(x,y,z).applyQuaternion(prop.quaternion).add(prop.position);
  hand.rotation.set(pitch,0,roll);
  hand.quaternion.premultiply(prop.quaternion);
}

/** At the green grocer's the same apple drops back into the same hand.
 * Match vertical velocities at release and catch. Units here are metres
 * in the seller's rig. The canopy is low, so this is a short throw. */
function grocer(actor: Local, t: number) {
  const { arms, head, prop, look } = actor;
  const u = (t - actor.seed + 1.14) % 6.71;
  const right = arms[1].hand, left = arms[0].hand;
  const g = 9.81/look.scale, duration = .451, release = 1.873, lift = .143;
  const side = abs(u-release);
  const since = side-duration/2;
  const rise = .25*g*duration*lift;
  const settle = smooth(lift,lift+.79,since);
  const palm = 1.298 + (since < 0 ? rise : since < lift ? rise*(1-since/lift)**2 : .037*settle);
  const display = smooth(.97,1.54,u) * smooth(3.15,2.24,u);
  const x = .275 + .036*sin(t*1.09)*(1-display);
  const z = -.309 - .054*display;
  const flight = .5*g*Math.max(0,(duration/2)**2 - side*side);
  const toss = smooth(1.31,2.411,u);
  right.position.set(x,palm,z);
  right.rotation.set(.063*display,-.114*(1-display),0);
  prop.position.set(x,palm+.085+flight,z);
  prop.rotation.set(.17,.25*sin(t) + 2*PI*toss,-.12);
  const show = smooth(2.67,3.38,u) * smooth(5.88,4.26,u);
  left.position.set(-.207+.33*show,1.216+.133*show,-.348+.074*show);
  left.rotation.set(1.38,.226,.331+.47*show);
  actor.watch(prop.position.x,prop.position.y,prop.position.z,.892*display);
  head.rotation.x -= .228*show;
  head.rotation.y -= .258*show;
}

/** Both ends of the blade stay level with the slab. Only the ash handle
 * pitches about its socket. The worker pauses and checks the gutter. */
function sweep(actor: Local, t: number) {
  const { prop, aux, head, body, arms } = actor;
  const u = t % 8.6;
  const working = smooth(.24,1.41,u)*smooth(7.87,6.82,u);
  const rhythm = 3.33*u;
  const push = cos(rhythm)*working;
  const across = sin(rhythm*.5)*working;
  const z = -.642 - .193*push;
  const x = .146+.162*across;
  aux.position.set(x,0,z);
  aux.rotation.y = .151*across;
  prop.position.set(x,.074,z);
  axis.set(-.142-.074*push - x, 1.308, -.229-.097*push - z).normalize();
  prop.quaternion.setFromUnitVectors(up,axis);
  body.rotation.set(-.164-.089*push, .106-.121*across, .059+.039*push);
  head.rotation.x += -.326*working;
  head.rotation.y += -.19*across + .506*(1-working);
  grip(arms[0].hand,prop,0,1.323,0,.07,-.291);
  grip(arms[1].hand,prop,0,1.034,0,.12,.211);
}

function ledger(actor: Local, t: number) {
  const { prop, aux, head, body, arms } = actor;
  const u = t % 8.16;
  const study = smooth(.49,1.32,u) * smooth(6.71,5.94,u);
  const line = clamp((u-1.36)*.833,0,3.99);
  const row = Math.floor(line), v = line-row;
  const writing = study*smooth(0,.12,v)*smooth(1,.73,v);
  const a = .72-.425*study;
  body.rotation.x -= .019 + study*.046;
  head.rotation.x -= .092+.39*study;
  head.rotation.y += .413*(1-study)+.058*cos(line*2*PI);
  prop.position.set(-.062+.008*sin(t*2.35),1.088+.117*study,-.343-.047*study);
  prop.rotation.set(-a-.468, .071, -.106+.118*study);
  grip(arms[0].hand,prop,-.148,-.056,.002);
  const x = lerp(.086,-.058+.123*smooth(.061,.741,v)+.005*sin(v*68),study);
  const y = lerp(-.094,.084-.051*(row+smooth(.79,1,v))+.006*sin(v*106),study);
  grip(aux,prop,x,y,.018+.039*(1-writing)+.06*(1-study),.047*cos(t*11),.077*sin(t*17));
  grip(arms[1].hand,aux,.057,-.019,.069);
}

export function work(actor: Local, t: number, swing: number, weight: number) {
  const { prop, head, body, arms, task } = actor;
  const left = arms[0].hand, right = arms[1].hand;
  const hip = body.position.y;
  switch (task) {
    case 'brew': {
      const u = t%13.77;
      const lift = smooth(1.81,2.86,u)*smooth(8.19,7.28,u);
      const tilt = smooth(3.06,4.021,u)*smooth(6.93,5.942,u);
      body.rotation.x -= .041+.043*lift;
      actor.watch(...pourAt,.176+.818*lift);
      prop.rotation.set(0,0,.929*tilt);
      const tip=axis.set(...spout).applyQuaternion(prop.quaternion);
      prop.position.set(lerp(.122,pourAt[0]-tip.x,lift),lerp(1.06,pourAt[1]-tip.y,lift),pourAt[2]);
      grip(right,prop,.17,-.003,0,.038,-.061);
      left.position.set(pourAt[0]-.096,1.01,pourAt[2]);
      left.rotation.set(.091,.064,.042);
      const flow = smooth(.543,.72,tilt);
      actor.aux.position.set(...pourAt);
      actor.aux.scale.set(flow,flow,flow);
      break;
    }
    case 'dog':
      right.position.set(.337,hip-.032+.022*swing,-.176+.047*swing);
      right.rotation.set(.672,.12,.041);
      head.rotation.x -= .286*smooth(.45,.96,cos(.714*t));
      head.rotation.y -= .487*smooth(.33,.96,cos(.714*t));
      break;
    case 'apples':
      grocer(actor,t);
      break;
    case 'basket': {
      prop.position.set(-.352,hip-.071,-.064+.059*swing);
      prop.rotation.set(.04*swing,.092*weight,-.037);
      grip(left,prop,0,0,0);
      if (!actor.beat.length) {
        // A look up for the catch, then point to the preferred variety.
        const u = (t-actor.seed+1.14)%6.71;
        const choose = smooth(2.77,3.51,u) * smooth(5.75,4.35,u);
        const watch = smooth(.78,1.77,u)*smooth(2.58,2.05,u);
        right.position.set(.188-.172*choose,hip+.087+.299*choose,-.212-.265*choose);
        right.rotation.set(.94+.616*choose,.21,.187);
        body.rotation.y += .148*choose;
        head.rotation.x += .166*watch-.176*choose;
        head.rotation.y -= .225*watch;
      }
      break;
    }
    case 'bread': {
      const offer = smooth(-.306,.899,sin(1.017*t));
      body.rotation.x -= .094*offer;
      head.rotation.x -= .326*(1-offer);
      head.rotation.y += .206*sin(.71*t);
      prop.position.set(.053*weight,1.305+.084*offer,-.287-.18*offer);
      prop.rotation.set(-.099-.22*offer,.19*weight,.07+.072*sin(t*1.04));
      for (const {hand,side} of arms) grip(hand,prop,side*.143,-.113,.001,.034,side*.047);
      break;
    }
    case 'roses': {
      const admire = smooth(.061,.967,sin(t*.759));
      prop.position.set(.114-.025*admire,hip+.17+.111*admire,-.281-.033*admire);
      prop.rotation.set(-.437,.157*weight,-.54+.246*admire);
      const bloom=axis.set(.014,.327,0).applyQuaternion(prop.quaternion).add(prop.position);
      actor.watch(bloom.x,bloom.y,bloom.z,.811*admire);
      grip(right,prop,.042,-.037,.018,.089,.163);
      grip(left,prop,-.067,.113+.127*admire,-.019,1.037,-.235);
      break;
    }
    case 'ledger':
      ledger(actor,t);
      break;
    case 'parcel': {
      body.rotation.x += .039;
      head.rotation.x -= .055+.079*weight;
      prop.position.set(.029*weight,hip+.167+.011*swing,-.349+.009*swing);
      prop.rotation.set(-.054+.039*weight,.073*swing,.027*swing);
      for(const {hand,side} of arms) grip(hand,prop,side*.227,-.083,.012,1.21,-side*.39);
      break;
    }
    case 'sweep':
      sweep(actor,t);
      break;
    case 'mail': {
      const check = smooth(.026,.912,sin(.826*t));
      head.rotation.x -= check*.417;
      head.rotation.y -= check*.227;
      prop.position.set(.257-.122*check,hip-.037+.344*check,-.176-.169*check+.022*swing);
      prop.rotation.set(.21-.937*check,.106*weight,-.061-.325*check);
      grip(right,prop,.102,-.013,0);
      left.position.set(-.291-.013*swing,hip+.098,-.019);
      left.rotation.set(.518,.33,.432);
      break;
    }
    case 'paper': {
      const read = smooth(-.893,-.132,sin(.827*t));
      head.rotation.x -= read*.356;
      head.rotation.y += .074*sin(t*4.7)*read-.446*(1-read);
      const line=(t%1.489)/1.489;
      actor.pupils.rotation.y+=.028*read*(2*smooth(.035,.843,line)*smooth(1,.888,line)-1);
      body.rotation.x -= .043*read;
      prop.position.set(weight*.047,hip+.131+.169*read,-.383-.019*read);
      prop.rotation.set(-1.171+.613*read,.083*weight,.037-.039*read);
      for (const {hand,side} of arms) grip(hand,prop,side*.209,-.076,.037);
      break;
    }
    case 'porter': {
      const u = t%10.32;
      const salute = smooth(1.01,1.65,u)*smooth(3.59,2.82,u);
      const nod = smooth(1.46,1.93,u)*smooth(2.75,2.13,u);
      head.rotation.x -= .098*nod;
      right.position.set(.276,hip-.091,-.093).lerp(actor.onHead(.109,.013,-.127),salute);
      right.position.x += .131*sin(PI*salute);
      right.position.z -= .237*sin(PI*salute);
      right.rotation.set(.051+2.378*salute,.014,-.292*salute);
      break;
    }
  }
}
