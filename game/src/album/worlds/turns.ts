import {rampDistance} from './world'

/** Integral of the album's smooth cue, in seconds at full speed.
 * Keep the exact midpoint after a ramp. The sleeper's distant stops
 * depend on subtracting two trips with no residual motion. */
export function roll(t:number,from:number,to:number){
  if(t>=to)return t-(from+to)*.5
  const scale=(to-from)*.25
  return scale*rampDistance((t-from)/scale)
}
