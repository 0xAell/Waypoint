# Manhattan on foot

## A first walk on 13M

1. Choose the **13M** route, **Local** service and **Take the wheel**. At Reservoir walk, open the street guide with **Z**, search for **Sand Inn** and select **Pin walk**.
2. Press **Q** to get off. Mr. March takes the wheel and lets the last passenger through. Once you step out, he holds the coach at the curb. The service clock stops. Traffic and people keep moving.
3. Follow the directions to the crossing at East 95th Street. Check for traffic before crossing Fifth Avenue. The hotel is on the far side, about 44 metres along the marked route.
4. Walk through the sliding doors and approach the desk. Use **E** to speak to Ray Lowe. Follow the arrow to the luggage rack, find the tray of postcards and press **E**. A second press lets you see the artwork again. Go back to Ray and tell him what you found.
5. Press **R** to walk back. When the front steps are in reach, press **E** to board. You are in the aisle again. Press **B** to take the wheel.

The guide also searches by person, street or business. Try **Golden Hour** near East 69th Street on Madison Avenue for a bakery visit on 13L. The guide pauses the simulation while it is open. Pinning a walk gives directions and leaves the crossing decisions to you. If you have helped Ray before, try another address for a fresh request.

## Default controls

| Street action | Keyboard |
| --- | --- |
| Leave the seat or take the wheel while aboard | B |
| Ask to get off at the next clear stop, or cancel the request | Q |
| Open the street guide | Z |
| Walk or sidestep | W A S D or arrow keys |
| Walk faster | Hold Shift or Space |
| Look left, right, up or down | U O I K, or drag the view |
| Enter, speak, inspect, sit, repair or board | E or Enter |
| Break the indicated object | F |
| Follow your route back to the coach | R or B |
| Hide or restore the controls and first-person hand | V |

On a touch screen, tap **Aisle** followed by **Get off** or **Get off next**. Use the direction pad to walk, drag the view to look around and tap the action shown.

On a standard controller with the default Xbox layout, press **B** to leave the wheel and **LB** in the aisle to request a stop. Walk with the left stick, look with the right and hold **X** to hurry. Use **A** to interact, **RB** to break an object and **B** to walk back. Press **A** at the front step, then **B** in the aisle to drive.

Walk straight through a doorway as the doors slide apart. The use button also guides you through an entrance at an angle. Look down to choose a pavement display or a damaged threshold. Look ahead through a broken door to enter. A step in any direction cancels a guided walk.

The return guide retraces your path around furniture and street fixtures. It searches for short detours if a car, passerby or repaired fitting blocks the way. If it stops, move clear and try again. Board at the open **front** door. If the whole landing is obstructed before you get off, you stay in the aisle. Take the wheel and move the bus to a clear berth.

## Places to linger

* Sit on a bench, a stool or a sofa. There are 4,301 indoor places to sit across 1,062 addresses. Move or press **E** to stand. At a shelter, face the printed timetable or the stop pole to check the scheduled time here and at the next stop.
* Find a chess court in the guide. Sit and look down at the board. Choose **Try mate in one** to play, aim at a destination for the white rook and confirm the move. Look up and press **E** to stand. You can also just sit and watch the street.
* Walk around *Cross Currents* near East 82nd Street to see how the two bronze rings line up. Look closely at the copper folds of *September Fan* near East 71st Street.
* Speak to people outside the shops. At a desk, each named host has one of 59 errands. The guide tracks unfinished requests during the shift. After a delivery, talk again to hear what happened or get a local tip.

## District and buildings

[The pinned Manhattan survey](../src/manhattan/survey.json) contains 1,341 footprints. Each has its own signed entrance and a furnished public ground-floor space. The doors, street heights and building walls share the coach's coordinates. You can see the street from inside through the same windows. In winter, look for the damp traces of your boots on the floor.

| Ground-floor use | Addresses |
| --- | ---: |
| Apartment lobby | 749 |
| Florist | 96 |
| Bookshop | 92 |
| Tailor | 80 |
| Café | 62 |
| Bakery | 47 |
| Repair shop | 43 |
| Record shop | 40 |
| Market | 38 |
| Gallery or museum | 37 |
| Hotel lobby | 35 |
| Post or parcel counter | 22 |

Eight places have purpose-built reception rooms. The Met has a barrel vault, the Guggenheim a spiral lightwell and the Plaza a chandelier hall. The Frick, Cooper Hewitt, Jewish Museum, Breuer Building and Carlyle each have a different ceiling, desk and collection or luggage display. Look up from the centre of the Guggenheim to see the gallery decks. Go close to a plinth to read about its object.

These are interpretations for the game. Businesses, fittings, characters and errands are fictional. Each lot offers one public interior. Upper floors, upper galleries, private rooms, the distant skyline and the borough beyond this surveyed district are outside the walk. Two incomplete survey rings, 724 and 813, have their missing corners joined to the adjoining party wall in [addresses.ts](../src/borough/addresses.ts).

## Damage and repair

A heavy impact can break a street display or breach an entrance. You can walk through a broken pane. The coach still stops at the building line. Foot controls target objects only. You can break the door and each side pane separately, then the framing, fascia and lower facing. Other reachable masonry and sash walls on ordinary buildings can chip, crack and expose their backing. Each of the eight landmarks has a destructible entrance. The landmark walls past that entrance and the upper structure stay standing.

Inside are 9,464 breakable furniture assemblies. A cart and its contents count as one assembly. Loose pieces scatter and settle on the floor. The hole or damaged furnishing stays until repaired. Stand clear of a broken item to put it back. If replacing it would seal the only path to the door, the game asks you to move to the aisle. Reduced motion suppresses flying pieces and the operator's hand movement.

The browser keeps completed favors, furniture and entrance damage and up to twelve recent wall marks per lot under `waypoint-borough-v1`. The separate `waypoint-visited-v1` list records visits when you cross a threshold. Breaking a window from outside leaves the address unvisited. Unfinished requests last until the end of the duty, even if you walk away and board again. If browser storage is unavailable, all changes still last through the current duty.

## Verification

From the repository root, run `npm run typecheck` and the following focused tests with Node.

| Check | Command |
| --- | --- |
| Room fit and quarter-metre flood from Fifth Avenue | `node tests/borough-survey.mjs` |
| Service berths, eight landmark approaches and walking back | `node tests/borough-access.mjs` |
| Opening 13M visit with the real guide, traffic, passengers and controls | `node tests/borough-outing.mjs` |
| Touch controls and a winter Museum Rush visit on a simulated controller | `node tests/borough-pad.mjs` |
| Twelve service choices and every address from 13L | `node tests/borough-world.mjs --all` |
| Entry, aisle navigation and exit in intact and damaged rooms | `node tests/borough-roam.mjs --all` |
| All errand routes | `node tests/borough-errands.mjs --all` |
| Physical shelf labels and requested articles | `node tests/borough-orders.mjs --all` |
| Chairs, stools and cushioned seats | `node tests/borough-lounge.mjs --all` |
| Chessboard positions and legal moves | `node tests/borough-chess.mjs` |
| Blocked landings, repairs and detours | `node tests/borough-return.mjs` |
| Coach collisions and persistent damage | `node tests/borough-damage.mjs` |
| Impacts from passing traffic | `node tests/borough-collateral.mjs` |
| Operator movement and camera isolation | `node tests/borough-hands.mjs` |
| Muted street and interior camera checks | `node tests/borough-camera.mjs` |
| Driver sightlines past shelters, posts and mirrors | `node tests/borough-entry-camera.mjs` |
| Muted damage and resource-release check | `node tests/borough-impacts.mjs` |
| Staged room construction while running | `node tests/borough-stream.mjs` |
| Sun through the coach and neighboring rooflines | `node tests/borough-shade.mjs` |

The survey test checks 90 points per room and a 35 cm margin around each street wall. The room walks start a coach close to each door to isolate the threshold and return path. The world test uses the actual street layout. It checks 16,092 approaches across twelve route choices, 2,145 landings across 165 stop instances and a return from Hopper Editions after a 1.82 km walk. With `--all`, it follows the static guide from a nearby 13L stop into every address and back. Moving vehicles and pedestrians are active in the separate 13M outing. That test includes a break and repair, a completed errand and a check that the coach pose, service time and seated rider count stay fixed.

The camera tests use muted headless Chromium. The sightline check verifies the placement of 2,916 sign faces. At ten representative doors it traces the view from the actual cab at eleven positions between 30 m and 5.29 m before the entrance. A shelter roof, post or mirror can interrupt the view. The test requires a clear line to each sign centre at two or more positions. Small lettering may still require a closer look on foot.

Near the driver the renderer replaces the batched shop signs and display windows with full rooms. Up to five stay detailed at once, or three in the smaller rendering mode. A room can hide the rest of the district only when its entire opening falls outside one camera plane. Damage remains in the local journal while a room is out of view.
