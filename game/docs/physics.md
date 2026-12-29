# Driving and impact model

[Play Waypoint](https://0xaell.github.io/Waypoint/) · [Controls](long-aisle.md#controls) · [Test cases](../tests/physics.mjs)

## Two repeatable drives

Choose **Free drive**. Holding **W** with steering assist on takes you through the objects on the straight after Central Station. The front wheel camera (**C** twice) makes the timing of contact easy to see. **T** slows time to one quarter, including the motion of loose pieces. **E** restores the same setup.

Press **X** for Long Bridge. Two empty cars sit 6.6 metres apart, measured from centre to centre. Other traffic stays off the course. Try braking when the distance cue reaches 45 metres. Then restart and keep accelerating. The camera follows the approach from behind and moves alongside as the gap closes. The bus can pass the cars, stop short or strike them. The second car only moves if something actually hits it.

After a collision, the lower-left panel shows the closing speed and normal impulse of the hardest car contact, measured in km/h and kN·s. The speed is relative to the struck vehicle along the contact normal. A sideswipe can therefore register well below the speedometer reading. The condition gauge records accumulated body damage. It doesn't represent injury risk or determine whether the bus can keep driving.

## A parked coach

In the city, stop and press **B** to leave the cab. The driver’s position in the aisle belongs to the walking scene. The road simulation pauses for the visit and resumes when you return. The [interior notes](alderwick.md) explain how the view outside follows the road. On a guided trip Nell can keep driving while you chase luggage, so the two situations have separate return paths.

![The road map in the driver’s guide](media/route.jpg)

## From pedals to road

[BusPhysics](../src/bus/physics.ts) models an 11.28 m coach with a 5.95 m wheelbase and an empty mass of 10,900 kg. Each seated passenger adds 76 kg. The game advances at 60 ticks per second. Fast travel and rotation subdivide a tick to keep the moving coach's step near 23 cm or less when checking fixed obstacles.

- Brake pressure and steering build over time. Steering travel falls as speed rises.
- Front and rear axles share a limited amount of tyre grip between cornering and braking. Weight shifts forward under braking. Road grade, wetness and the surface beneath the wheels change the available acceleration.
- Terrain samples drive suspension movement, body roll and pitch. The front wheels follow different steering angles in a bend. The tyres rotate separately from the deformable bodywork.

### A reproducible stopping test

Run `npm run test:physics`. The test starts a straight, empty bus at 20 m/s on level ground, applies the brake and measures displacement. These are simulated distances from the first brake input, with no driver reaction time.

| Surface | Stopping distance at 72 km/h |
| --- | ---: |
| Dry road | 29.4 m |
| Wet road | 32.7 m |
| Wet shoulder | 41.7 m |

The bridge has a gradient, so its stopping distances can differ. These numbers describe the game and should never be used to estimate stopping distance in a real vehicle.

## Moving loads on city routes

The origin lies between the axles. Positive x runs to the right. Positive z runs aft. Each person contributes to the first moments and the polar moment about this origin. A walker on the plate contributes a smooth fraction according to the distance from the supported end. This is a two-support approximation with soft edges for foot placement. Once seated, the seat position sets the load. A guest who changes appearance keeps one place and one mass.

For a stationary coach on level ground, the front axle carries `(gross kg × 2.95 − aft moment) / 5.95` kg. The corresponding rear load is the remainder. A person standing in the front overhang can take weight off the back axle. Steering and braking share the grip of each wheel after longitudinal and lateral load transfer. During a turn, rolling speed and torque use the offset between the contact patch and the loaded centre. The four air springs react to changes, then recover to level. Floodwater adds a distributed load behind the rear entrance. Weight and trim affect the floating bus, with bounded heel for playability.

Run `node tests/axles.mjs` for static moments, recovery, contact loads and trim, then `node tests/payload.mjs` for a load trace during a real boarding and alighting sequence.

## From contact to damage

1. The [spatial grid](../src/world/colliders.ts) finds nearby shapes. A separating-axis test checks all four orientations of the two rectangles. Bridge rails use a [corner-by-corner test](../src/world/rail.ts) against the road edge.
2. The [impulse solver](../src/world/impact.ts) computes relative speed at the contact point including rotation. It separates overlapping bodies and applies normal and friction impulses at the contact lever arms. A glancing strike can spin a car into another vehicle.
3. [Roadside objects](../src/world/roadside.ts) have individual masses and fracture thresholds. A hard enough strike consumes fracture work, disables the intact collider and releases boards, a whole object or glass fragments. Knocking down a light extinguishes it. Breaking a hydrant starts a short-lived fountain.
4. [Bus panels](../src/bus/damage.ts) and [traffic bodywork](../src/world/trafficModel.ts) deform locally. Hard impacts can crack the windscreen, disable lights and tear off car bumpers. [Loose parts](../src/world/debris.ts) tumble, bounce, settle and expire. A ring buffer limits the number of skid marks.

## What is approximate

The vehicle solver works in the horizontal plane. Suspension and camera motion convey vertical movement. Vehicles stay upright, their collision envelopes keep their original size and a dent doesn't alter the engine or brakes. Buildings and bridge rails stay solid. Small fragments react to the environment and vehicles without feeding impulses back into the full-size chassis. Cosmetic effects have fixed budgets so a long session can't accumulate unlimited debris.

Wet roads use a reflected view of the scene, modulated by asphalt detail. On capable desktop devices a second view can reflect nearby scenery in the side of the bus. Touch layouts omit that extra view. Performance mode simplifies lighting and reflections without changing collision calculations.
