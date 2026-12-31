import {clamp} from '../core/math'
import {discContact,type Box} from '../world/colliders'
import type {BusPhysics} from '../bus/physics'
import type {Point} from './addresses'
import {bounds} from './streets'

export const body=.268,stepWell=-4.38
// A 7.3 m shuttle has a 3.83 m half-diagonal. Include the pedestrian
// radius and a crossing tick before testing the oriented footprint.
export const vehicleReach=4.5
export type Car=Point&{yaw:number;hx?:number;hz?:number}

export function vehicle(c:Car):Box{
  return {x:c.x,z:c.z,yaw:c.yaw,hx:c.hx??.93,hz:c.hz??2.24}
}

export function clearSegment(from:Point,to:Point,blocks:readonly Box[],radius=body){
  const dx=to.x-from.x,dz=to.z-from.z
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.089))
  for(let k=1;k<=steps;k++){
    const x=from.x+dx*k/steps,z=from.z+dz*k/steps
    for(const b of blocks)if(discContact(x,z,radius,b))return false
  }
  return true
}

/** Allow for both cheeks of the folding front door. The outer half of
 * each leaf stands proud of the bus while it waits with the step open. */
export function foldedLeaves(bus:BusPhysics):Box[]{
  return [-5.034,-3.866].map(z=>{
    const p=bus.toWorld(1.354,0,z)
    return {x:p.x,z:p.z,hx:.13,hz:.086,yaw:bus.yaw,surface:'metal'}
  })
}

// Approach the outer tips from the pavement before turning through
// the opening. Collision and camera use the same little dogleg.
export const frontLine=-4.425
export function landingTurn(x:number,z:number){
  const side=z-frontLine
  if(x<1.676||Math.abs(side)<.178)return
  return {x:1.712,z:frontLine+clamp(side*.657,-.291,.217)}
}

// Start at a point on the actual door sill. Checking the whole step is
// important when the coach has stopped too close to a post or a solid wall.
export function reachable(bus:BusPhysics,p:Point,blocks:readonly Box[]){
  const c=Math.cos(bus.yaw),s=Math.sin(bus.yaw)
  const dx=p.x-bus.x,dz=p.z-bus.z
  const out=dx*c-dz*s-bus.hx,along=dx*s+dz*c-stepWell
  if(out<body-.002||Math.abs(along)>out*1.44+.304)return false
  const gate=bus.toWorld(bus.hx,0,frontLine)
  const turn=landingTurn(out+bus.hx,along+stepWell)
  if(!turn)return clearSegment(gate,p,blocks,body-.001)
  const corner=bus.toWorld(turn.x,0,turn.z)
  return clearSegment(gate,corner,blocks,body-.001)&&clearSegment(corner,p,blocks,body-.001)
}

export function* landings(bus:BusPhysics,blocks:readonly Box[]){
  for(const z of [0,.29,-.29,.537,-.537,.814,-.814,1.08,-1.08]){
    // A pocket just outside the sill can fit both feet but leave
    // the shoulders trapped between a folded door and a shelter.
    for(const d of [.95,.746,.533,1.147,1.296]){
      const p=bus.toWorld(bus.hx+d,0,stepWell+z)
      if(p.x<bounds.west||p.x>bounds.east||p.z<bounds.north||p.z>bounds.south)continue
      if(reachable(bus,p,blocks))yield p
    }
  }
}

export function landing(bus:BusPhysics,blocks:readonly Box[]){
  return landings(bus,blocks).next().value
}
