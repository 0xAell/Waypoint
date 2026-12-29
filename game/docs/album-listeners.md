# Listening from an ordinary seat

Watch the occupied rows around the guest. A reader may put a finger on a page, raise their eyes to the nearest visible television and follow a line across the glass. Someone with a view of the street may follow a landmark in a gap between lines. A rise in the recorded dynamics can bring out a small nod or a lift of one toe.

Each gesture belongs to one seated rider. The others go on with their own business. During continuous playback of a record, the next gesture waits at least two seconds after the first, and the same rider waits at least nineteen seconds before another turn. There can be a long stretch without any response on a quiet or crowded service.

## What drives the movement

Duty passes the existing album frame to Company before the coach step. Company checks the recording clock, the visible line and the same screen positions and landmark selection used by the saloon camera. Each frame, the eyes compensate for neck rotation and suspension motion. Readers finish a page already in flight before marking the next one.

Boarding, an approaching passenger in the aisle, a greeting, an upcoming exit or a safety reaction takes precedence. Guests, napping riders and people handling hot drinks or canes keep their usual behavior. The extra gestures stop for reduced motion, a paused or stalled recording, silent previews and the return to city service. There is no second playback clock, speech cue or camera command.

## Checking a ride

In a running duty, find the active rider with `d.coach.company.responses.find(q => q.listening)`. That response contains the bus-local seat coordinates and a temporary `listening` property with the gesture kind, elapsed time, duration and weight. The property clears as soon as the rider returns to ordinary service.

The following tests use synthetic times and dynamics with the actual seated rigs. They need no recording, sound device or renderer.

| Command | What it checks |
| --- | --- |
| `node tests/album-listeners.mjs` | Casting and spacing at 30 and 60 Hz, sightlines, greetings, clock changes, safety cues and return to service. |
| `node tests/album-listeners-physical.mjs` | Gaze projected onto all seven sets, book contact during a turn or abrupt stop, heel and toe motion, belongings and clearance on shared benches. |
