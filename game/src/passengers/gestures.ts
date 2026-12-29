import * as T from 'three';
import { clamp, smooth } from '../core/math';
import type { Arm, Role } from './figure';
import type { Point } from './sculpt';

export type Habit = 'basket' | 'strap' | 'hands' | 'lapel' | 'pocket' | 'belt' | 'hem';

const { abs, max, min, sin, sqrt, PI } = Math;
const target = new T.Vector3(), reach = new T.Vector3(), out = new T.Vector3();
const ux = new T.Vector3(), uy = new T.Vector3(), uz = new T.Vector3(), forearm = new T.Vector3();
const axes = new T.Matrix4(), angles = new T.Euler();
const shoulder = new T.Quaternion(), elbow = new T.Quaternion(), wrist = new T.Quaternion();
const orientation = new T.Quaternion();
const xAxis = new T.Vector3(1, 0, 0);

/**
 * Two links from the coat shoulder to a target in torso coordinates.
 * The pole fixes the preferred elbow direction. The final hand angle is
 * specified independently, so a turning palm never twists the whole arm.
 */
export function pose(arm: Arm, amount: number, point: Point, pole: Point, hand: Point) {
  if (amount < .001) return;
  target.set(...point).sub(arm.upper.position);
  reach.copy(target).normalize();
  out.set(...pole);
  out.addScaledVector(reach, -out.dot(reach)).normalize();
  const a = -arm.elbow.position.y, b = -arm.wrist.position.y;
  const distance = clamp(target.length(), abs(a - b) + .001, a + b - .002);
  const along = (a*a + distance*distance - b*b) / (2*distance);
  const offset = sqrt(max(0, a*a - along*along));
  uy.copy(reach).multiplyScalar(-along).addScaledVector(out, -offset);
  forearm.copy(reach).multiplyScalar(distance).add(uy).normalize();
  uy.normalize();
  ux.crossVectors(forearm, uy).normalize();
  uz.crossVectors(ux, uy);
  shoulder.setFromRotationMatrix(axes.makeBasis(ux, uy, uz));
  elbow.setFromAxisAngle(xAxis, Math.acos(clamp(-uy.dot(forearm), -1, 1)));
  wrist.copy(shoulder).multiply(elbow).invert()
    .multiply(orientation.setFromEuler(angles.set(...hand, 'ZYX')));
  arm.upper.quaternion.slerp(shoulder, amount);
  arm.elbow.quaternion.slerp(elbow, amount);
  arm.wrist.quaternion.slerp(wrist, amount);
}

export function restOnApron(arm: Arm, weight: number) {
  pose(arm, weight, [-.159,.199,-.257], [-.71,-1,.041], [.962,-.187,.673]);
}

export function waitingPose(arm: Arm, habit: Habit, t: number, weight: number) {
  if (weight < .001) return;
  const d = arm.side, offset = .013 * sin(t*1.64+d);
  const fidget = smooth(.58,.982,sin(t*1.14+d));
  switch (habit) {
    case 'basket':
      if (d>0) pose(arm,weight,[.162,.156+offset,-.225],[.74,-1,-.18],[.06,.08,-.968]);
      break;
    case 'strap':
      if (d>0 || fidget) pose(arm,weight*(d>0?1:fidget),[d*.163,.275+offset,-.153],[d*.312,-1,.184],[2.76,d*.11,-d*.24]);
      break;
    case 'hands':
      pose(arm,weight,[d*.096,.157+d*.021,-.199-d*.019],[d*.67,-.85,-.09],[.041,.145,-d*1.33]);
      break;
    case 'lapel':
      if (d<0) pose(arm,weight,[d*.126,.304+fidget*.049,-.173],[d*.327,-1,.038],[2.98,d*.151,-d*.46]);
      break;
    case 'pocket':
      pose(arm,weight,[d*.151,.16,-.083],[d*.59,-.43,.74],[-.076,.161,-d*.327]);
      break;
    case 'belt':
      if (d<0) pose(arm,weight,[d*.169,.152,-.141],[d*.86,-.32,.45],[.106,.093,-d*1.057]);
      break;
    case 'hem':
      // Smooth the front of a coat without flaring an elbow into
      // the person waiting alongside the open door.
      if (d<0) pose(arm,weight,[d*(.138-.049*fidget),.171+.061*fidget,-.173-.033*fidget],
        [d*.403,-.72,.62],[.106+.263*fidget,.093,-d*1.057]);
  }
}

/** A separate performance for each passenger. Leave tools in their hands. */
export function greet(arm: Arm, role: Role, t: number, weight: number, movement: number, head: boolean) {
  if (weight < .001 || role === 'driver') return;
  const d = arm.side;
  const wave = sin(t*6.047+d) * movement;
  const lift = sin(t*2.04+d) * .017 * movement;
  if (role === 'wick' || role === 'kappa') {
    if (d>0 || role === 'wick') {
      const h = role === 'kappa' ? .266 : .309;
      pose(arm,weight,[d*.121,h+lift,-.236],[d*.731,-1,-.39],[.022,.292,-d*1.55]);
      return;
    }
  } else if ((role === 'jac') !== (d > 0)) return;
  switch (role) {
    case 'jac':
      pose(arm,weight,[d*.225,.833,-.202],[d,0,-.164],[.107,-d*.67,-d*2.161]);
      break;
    case 'gus':
      pose(arm,weight,[d*.236,.778+lift,-.196],[d,-.43,-.15],[.121,-d*.31,-d*2.239]);
      break;
    case 'horseman': {
      const y = head ? .935 : .676;
      pose(arm,weight,[d*.209,y,-.159],[d,-.092,-.054],[.03,-d*.187,-d*2.441]);
      break;
    }
    case 'count':
      pose(arm,weight,[d*.061,.331+lift,-.22],[d*.314,-1,-.293],[.057,-d*.25,-d*1.963]);
      break;
    case 'yaga':
      pose(arm,weight,[d*.228,.428+lift,-.296],[d*.547,-1,-.446],[PI,-d*.744,d*(.363+.134*wave)]);
      break;
    case 'dave':
      pose(arm,weight,[d*.419,.71+lift,-.227],[d*.972,-.831,.041],[PI,-d*1.32,d*(.19+.382*wave)]);
      break;
    default:
      pose(arm,weight,[d*(.335+.023*wave),.649+lift,-.178],[d*.843,-1,.023],[PI,-d*1.169,d*(.114+.447*wave)]);
  }
}

export function speakingPose(arm: Arm, role: Role, t: number, weight: number) {
  if (weight < .001 || role==='driver') return;
  const d=arm.side;
  const beat=sin(t*3.477+d), point=.29 + .061*beat;
  const emphasis = min(1, weight * (.673 + .385*sin(t*2.039)));
  if (role==='count' || role==='wick') {
    pose(arm,emphasis,[.095*d,point+.053,-.255],[d*.661,-1,-.319],[.107,d*.793,-d*1.896]);
  } else {
    const wide = role==='dave' ? .39 : .236;
    pose(arm,emphasis,[d*(wide+.052*beat),point,-.372],[d*.467,-1,-.119],[1.544,d*.761,-d*.764]);
  }
}
