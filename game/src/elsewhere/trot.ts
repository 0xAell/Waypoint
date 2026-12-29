import {smooth} from '../core/math'

export const stride=1.956
const stance=.447
export const spring=(d:number)=>-.031*Math.cos((d/stride-stance*.5)*4*Math.PI)
interface Joint {y:number;z:number}

/** The shin and forearm intersect at the knee. Hind legs bend away from
 * the forelegs. In both cases the cannon has a fixed length. */
function flex(elbow:Joint,ankle:Joint,fore:boolean):Joint{
  const upper=fore?.443:.491,lower=fore?.448:.469
  const y=ankle.y-elbow.y,z=ankle.z-elbow.z
  const sq=y*y+z*z
  const t=(sq+upper*upper-lower*lower)*.5/sq
  const bend=(fore?1:-1)*Math.sqrt(Math.max(0,upper*upper/sq-t*t))
  return {y:elbow.y+y*t+z*bend,z:elbow.z+z*t-y*bend}
}

/** During support the hoof travels backwards at exactly the coach's
 * speed. A cubic recovery returns it to the front at the same velocity.
 * Diagonal legs rise together, with a short suspension between impacts. */
export function trot(distance:number,fore:boolean,side:number){
  const phase=distance/stride+(fore===(side>0)?0:.5)
  const p=phase-Math.floor(phase)
  const swing=Math.max(0,(p-stance)/(1-stance))
  const run=stride*(.5*stance-p+smooth(0,1,swing))
  const lift=Math.sin(swing*Math.PI)**2
  const pitch=lift*(.87-1.53*swing)
  const rise=lift*(fore?.251:.177)
  const body=spring(distance)
  const hip=fore?{z:.56,y:1.31+body}:{z:-.665,y:1.341+body}
  const elbow=fore?{z:.453+.42*run,y:.962+body+.051*lift}:{z:-.491+.409*run,y:.917+body+.061*lift}
  const shoe={z:(fore?.64:-.639)+run,y:rise}
  const ankle={z:shoe.z-.092,y:.196+rise}
  const knee=flex(elbow,ankle,fore)
  return {hip,elbow,knee,ankle,shoe,pitch}
}
