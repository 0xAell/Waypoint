// A take is one uninterrupted voice. Keep keys stable, including when
// cutting a scene shorter. Direction is for the actor, never the caption.
export const voices = ['vera','leon','june','kit','inez','frank'] as const
export type Voice = typeof voices[number]
export const pairs = [['vera','leon'],['june','kit'],['inez','frank']] as const
export type Excursion = 'whales'|'break'|'repair'|'flood'|'boat'|'land'|'past'|'future'|'snow'|'space'
export type Aside = Excursion|'handover'|'outside'|'return'|'greet'|'thanks'|'rough'|'rain'|'night'|'solo'|'miss'
export interface Speech {
  key:string
  voice:Voice
  topic:Aside|'dance'|'map'|'roof'
  text:string
  direction:string
}
export interface Scene {
  id:string
  lines:readonly Speech[]
}
type Take = [text:string,direction:string]
type Turn = [voice:Voice,...Take]
function scene(topic:'dance'|'map'|'roof',id:string,...turns:Turn[]):Scene {
  return {id,lines:turns.map(([voice,text,direction],i)=>({key:id+(i+1),voice,topic,text,direction}))}
}

// Separate encounters, in order. Let the street interrupt between scenes.
// A single scene still makes sense if one of the two gets off early.
export const scenes:readonly Scene[]=[
  scene('dance','shoes',
    ['vera',"Your feet are doing two different things.",'A woman across the aisle has been watching his shoes.'],
    ['leon',"Left one’s me. Right one’s supposed to be my wife.",'Perfectly reasonable explanation.'],
    ['vera',"You’re learning to dance on the bus?",'Surprise gives way to delight.'],
    ['leon',"It’s the one place she won’t catch me practicing.",'Leaning closer, confiding a secret.']),
  scene('dance','coats',
    ['leon',"Soon as that band starts up on Lenox, my wife’s on the floor.",'He can see her there.'],
    ['vera',"And where are you?",'She has a pretty good idea.'],
    ['leon',"I’m the guy standing there holding both coats.",'A comfortable habit he wants to break.'],
    ['vera',"Give ’em to me. I’ll hold the coats.",'A real offer.']),
  scene('dance','turn',
    ['vera',"Let me see that little map of feet again.",'She peers at a dance diagram.'],
    ['leon',"See, I get halfway through the turn and I lose her.",'Working it out as he speaks.'],
    ['vera',"You know, she can turn all by herself.",'She patiently points to the page.'],
    ['leon',"That’s funny. She’s been telling me that for years.",'Quiet recognition, with a smile.']),
  scene('dance','hem',
    ['leon',"Think I ought to get these pants taken up?",'Tentative, looking down at his shoes.'],
    ['vera',"Half an inch. You want a little break over the shoe.",'A tailor measuring by eye.'],
    ['leon',"You can tell from over there?",'Genuinely impressed.'],
    ['vera',"Honey, I could tell from the curb.",'Dry, with affection.']),
  scene('dance','kitchen',
    ['vera',"Where are you taking her dancing?",'Rooting for him.'],
    ['leon',"I was thinking the kitchen. If I move the table.",'Unsure whether the idea is grand enough.'],
    ['vera',"Oh, move the table.",'Suddenly moved, very gentle.'],
    ['leon',"Yeah. I’ll have the super help me before she gets home.",'Deciding out loud, quietly excited.']),

  scene('map','squeak',
    ['kit',"Sorry, was that you making that little squeak?",'Headphones off, just a little embarrassed.'],
    ['june',"It’s the window. Here, put the mic by my seat.",'Whispered encouragement.'],
    ['kit',"I’m making a map. You touch a block, you hear what it sounds like.",'An eager explanation that nearly spills over itself.'],
    ['june',"Did you get the laundry on Eighty-Eighth?",'She has a particular place in mind.']),
  scene('map','dryer',
    ['june',"Last dryer at the laundromat went around twice, then it knocked.",'Remembering the rhythm.'],
    ['kit',"The one with the blue awning? I went yesterday. It’s empty.",'Lowers his voice at the end.'],
    ['june',"Oh. My mom used to draw people in there.",'A little winded by the news.'],
    ['kit',"While she waited for the clothes?",'Carefully interested.']),
  scene('map','drawing',
    ['kit',"Is that one of your mom’s drawings?",'Looking over at a sketchbook.'],
    ['june',"That one’s mine. That’s her, on the folding table.",'Proud and shy at once.'],
    ['kit',"She’s got a pencil behind each ear.",'Smiles at the detail.'],
    ['june',"She’d still ask to borrow one.",'A small private laugh in her breath.']),
  scene('map','knock',
    ['june',"I might actually have that dryer on my phone.",'A thought just occurred to her.'],
    ['kit',"Wait. You recorded the laundry?",'A delighted double take.'],
    ['june',"Birthday video. My brother’s blowing out a candle on a bagel.",'She can see the scene.'],
    ['kit',"Can I hear it?",'Hopeful, careful not to impose.']),
  scene('map','pin',
    ['kit',"Can I put a pin on Eighty-Eighth for your mom?",'A gentle offer for his sound map.'],
    ['june',"You can barely hear the dryer. She’s laughing over the whole thing.",'Apologetic at first, then warmed by the memory.'],
    ['kit',"That’s what that block sounded like to you, right?",'Sincere, no grand conclusion.'],
    ['june',"Yeah. Put it right by the door.",'Takes a moment, then decides.']),

  scene('roof','seed',
    ['frank',"You know how many tomatoes I got off that roof last year?",'Preparing to admit a defeat.'],
    ['inez',"How many?",'She knows him well.'],
    ['frank',"One. Grew out of a sneaker I was using to prop the door.",'Put the weight on one.'],
    ['inez',"Should’ve planted the other sneaker.",'An easy tease.']),
  scene('roof','nest',
    ['inez',"How’s the garden up on your roof?",'Checking in on an old friend.'],
    ['frank',"Got a tenant. Pigeon moved into the basil.",'A building repairman reporting the news.'],
    ['inez',"Just the one?",'Suspicious.'],
    ['frank',"Well, now there’s an egg. I’m gonna need another pot.",'A resigned father already making plans.']),
  scene('roof','bowl',
    ['frank',"Put a little saucer of water out for that pigeon.",'Pretending this is entirely routine.'],
    ['inez',"Frank. You said you weren’t getting attached.",'She catches him out, gently.'],
    ['frank',"I’m not. It’s a saucer.",'A quick defense.'],
    ['inez',"Does the saucer have her name on it?",'She is quite sure of the answer.']),
  scene('roof','name',
    ['inez',"What’d you end up calling the pigeon?",'Leans in for the gossip.'],
    ['frank',"Diane.",'Short and beautifully matter of fact.'],
    ['inez',"After your sister?",'Incredulous.'],
    ['frank',"My sister picked it. She was very firm about it.",'His sister insisted the bird share her name.']),
  scene('roof','sandwich',
    ['frank',"If I get two tomatoes this summer, you want one?",'Slightly bashful.'],
    ['inez',"Bring ’em both to the bakery. I’ll make us sandwiches.",'Already planning lunch.'],
    ['frank',"What about Diane?",'His roof pigeon is now family.'],
    ['inez',"Diane gets the whole roof, Frank.",'A very fond end to the argument.']),
]

function asides(topic:Aside,takes:Record<Voice,Take>,suffix=''):Speech[]{
  return voices.map(voice=>({key:voice+topic+suffix,voice,topic,text:takes[voice][0],direction:takes[voice][1]}))
}

export const speech:readonly Speech[]=[
  ...scenes.flatMap(s=>s.lines),
  ...asides('handover',{
    vera:["Oh, look at that. I can see the whole seat right through him.",'Peers over her glasses at the ghost driving.'],
    leon:["He’s got his hands at ten and two. Both of ’em see-through.",'Checks for himself before saying anything.'],
    june:["Did anybody else just see her get up?",'Low and uncertain, asking the person beside her.'],
    kit:["Hang on. Who’s driving if she’s back here with us?",'First distracted, then suddenly alert.'],
    inez:["Ay, give me a second. That’s a ghost at the wheel.",'A startled breath, then a quiet statement of fact.'],
    frank:["I can see the steering column through the guy’s shirt.",'Concerned, leaning around the seat.'],
  }),
  ...asides('handover',{
    vera:["Ah, the relief driver. Same suit.",'Recognizing the ghost on a second visit.'],
    leon:["There he is. I was gonna ask where he’d gone.",'An old acquaintance is back.'],
    june:["I think I’m getting used to him.",'Slightly surprised by her own calm.'],
    kit:["Watch the seat this time. It doesn’t even dip.",'Shares a discovery under his breath.'],
    inez:["I like him. Easy on the turns.",'Defending the relief driver.'],
    frank:["Wonder if he gets overtime.",'Under his breath as the ghost clocks in again.'],
  },'2'),
  ...asides('outside',{
    vera:["She left the whole bus here waiting for her.",'Watching the driver step into the street.'],
    leon:["Take your time. We’ll be here.",'Quietly encouraging the driver through the door.'],
    june:["I’ll watch for her from this side.",'Volunteering to keep a lookout.'],
    kit:["Oh, he’s waiting for her. Okay.",'The ghost holds still and he relaxes.'],
    inez:["If she’s getting coffee, I want in.",'Aside to a neighbor as the driver steps off.'],
    frank:["That’s a nice parking spot. I wouldn’t give it up either.",'Admiring the space.'],
  }),
  ...asides('return',{
    vera:["There she is. All in one piece.",'The driver is back at the wheel.'],
    leon:["Welcome back, driver.",'A soft, friendly acknowledgment.'],
    june:["Oh, good. She’s back up front.",'Private relief to the rider beside her.'],
    kit:["Okay, I saw the switch that time.",'He caught the ghost leaving, almost proud.'],
    inez:["You know, your friend did all right.",'Relieved enough to be generous.'],
    frank:["Nice of him to keep the seat warm. If he can.",'Quiet amusement.'],
  }),
  ...asides('greet',{
    vera:["Hello, sweetheart. You’ve got a thread on your shoulder.",'Already reaching to help the driver.'],
    leon:["How you doing? Long day on your feet?",'He looks up from his paper.'],
    june:["Hi. Can I draw you sometime? When you’re off duty.",'Asks before she loses her nerve.'],
    kit:["Hey, is it okay if I record the doors?",'Asking politely, holding up his pocket recorder.'],
    inez:["You hungry? I’ve got a couple rolls left.",'Offering food to the driver.'],
    frank:["Hey, how’s that seat on your back?",'Sympathetic curiosity.'],
  }),
  ...asides('thanks',{
    vera:["Oh, that’s me. Thank you for remembering.",'Her stop reminder catches her by surprise.'],
    leon:["Much obliged. I’d have gone right past it.",'Thanks the driver for his reminder.'],
    june:["I’d completely lost track. Thanks.",'She closes her sketchbook.'],
    kit:["That’s my stop already? Thanks for the heads-up.",'Startled out of his headphones.'],
    inez:["You remembered! Thank you, honey.",'Warm gratitude to the driver.'],
    frank:["Thanks. Saves me walking back uphill.",'Genuinely appreciates the reminder.'],
  }),
  ...asides('rough',{
    vera:["Oop. Almost lost my glasses.",'A sudden stop, more surprised than angry.'],
    leon:["Everybody all right back there?",'Checks on the row behind him.'],
    june:["Well, that line’s staying in.",'An unexpected pencil stroke after a jolt.'],
    kit:["Whoa. That peaked.",'His little recorder overloaded on the bump.'],
    inez:["Easy, easy. I’ve got eggs in here.",'Protecting her bag.'],
    frank:["There goes my good knee.",'A brief wince, then he settles.'],
  }),
  ...asides('miss',{
    vera:["I’ll get out at the next one, then.",'Her stop just slipped by.'],
    leon:["Driver, I needed that stop.",'Calm but clear, no anger.'],
    june:["Oh. I think we just passed my corner.",'Confused, looking out.'],
    kit:["Wait, wasn’t that mine?",'Realizing his stop was missed.'],
    inez:["Next stop, please. That last one was ours.",'Firm, still courteous.'],
    frank:["Guess I’m walking a couple extra blocks.",'Resigned to a missed stop.'],
  }),
  ...asides('rain',{
    vera:["Wet wool. Smells like my father’s shop in here.",'A good memory during the rain.'],
    leon:["My umbrella’s been riding the train without me since Tuesday.",'Looking out at the rain, amused.'],
    june:["All the brake lights are twice as long in the rain.",'Noticing the wet street reflections.'],
    kit:["Listen to that roof. It’s louder under the trees.",'Delighted by the rain.'],
    inez:["I just got my shoes dry.",'Wry disappointment at the weather.'],
    frank:["Got a bucket on my roof that’s gonna be real happy.",'Watching the rain come down.'],
  }),
  ...asides('night',{
    vera:["See that one light on up there? Somebody else works late.",'A little solidarity with a lit window.'],
    leon:["Quiet as the lobby at three in the morning.",'Softly enjoying the late ride.'],
    june:["At night you can see into all those little kitchens.",'Fascinated by the upper windows.'],
    kit:["You know what I miss at night? The carts opening up.",'A sleepy thought aloud.'],
    inez:["Couple more hours and I’ve gotta start tomorrow’s bread.",'Tired, with affection for the work.'],
    frank:["Best part of working late. You get a seat.",'Settles into his cushion.'],
  }),
  ...asides('solo',{
    vera:["That red’s nice. I should’ve bought another yard.",'Comparing fabrics, thinking aloud.'],
    leon:["Left, together. Right, together. There it is.",'Practicing dance steps quietly to himself.'],
    june:["Hold still a second. I’m almost done with your nose.",'Softly to a neighboring rider she is sketching.'],
    kit:["That little hiss before the doors open. That’s the one I want.",'To a seatmate about his recorder.'],
    inez:["That smell’s the rolls, by the way. They’re still warm.",'Answering a curious look.'],
    frank:["Anybody want a packet of basil seeds? I bought a whole box.",'Offers a spare to the next seat.'],
  }),
  ...asides('whales',{
    vera:["Oh, the size of that tail.",'An airborne whale passes above her.'],
    leon:["Look up. There’s a whale going right over us.",'Hushed awe, sharing the view.'],
    june:["I can’t fit the whole whale on one page.",'Delighted, turning her book sideways.'],
    kit:["Shh, a second. I wanna hear it pass.",'Listens for a whale overhead.'],
    inez:["I’ve never seen anything that big move so gently.",'The flying whale has stopped her in her tracks.'],
    frank:["You think the people upstairs can see that whale too?",'Peering upwards, sincerely curious.'],
  }),
  ...asides('break',{
    vera:["Mind your head, honey.",'Protective as a panel comes loose.'],
    leon:["Watch that loose piece back there.",'Steady, warning fellow riders.'],
    june:["That was part of the bus.",'Frozen disbelief as a panel falls away.'],
    kit:["I felt that one through the seat.",'Startled by something breaking.'],
    inez:["Everybody keep your hands in, okay?",'Her first instinct is to look after others.'],
    frank:["I knew I heard something rattling.",'A sudden mechanical failure makes sense to him.'],
  }),
  ...asides('repair',{
    vera:["Look how neatly he puts it back.",'A tailor appreciates the ghost’s work.'],
    leon:["Good hands on that fellow.",'Respect for a fellow repairer.'],
    june:["It’s going back together. Look.",'Very quiet relief.'],
    kit:["Did you see him catch that piece?",'Admiring the speed of the ghost repair.'],
    inez:["Give that man a raise.",'Grateful for the ghost’s repairs.'],
    frank:["I gotta get him to look at my elevator.",'Impressed with the ghost repair.'],
  }),
  ...asides('flood',{
    vera:["Get your bags up off the floor.",'Brisk, reacting to rising water.'],
    leon:["Water’s coming up the aisle.",'Spots the flood before the others.'],
    june:["My pages. Oh, hold on.",'Protects her sketchbook.'],
    kit:["Is that water coming from the back?",'Leans to check the floor.'],
    inez:["Feet up, folks. We’ve got water.",'Practical and concerned.'],
    frank:["That’s a little more than a leak.",'He sees how fast the water is rising.'],
  }),
  ...asides('boat',{
    vera:["Oh, I know that feeling. We’re floating.",'Rocked by the first wave.'],
    leon:["Haven’t felt that roll since the Staten Island ferry.",'Finding his sea legs.'],
    june:["The water’s moving us sideways.",'Quiet fascination with the drift.'],
    kit:["You can hear the waves under the floor.",'Listening hard, with surprise.'],
    inez:["You know, I get seasick.",'Hoping it will pass.'],
    frank:["A bus with a wake. My sister’s never gonna believe this.",'Watches the water behind them.'],
  }),
  ...asides('land',{
    vera:["There. Solid ground.",'The wheels touch down.'],
    leon:["That’s pavement. I’ll take it.",'Glad to be off the water.'],
    june:["Oh, I’m still rocking a little.",'Getting used to land again.'],
    kit:["Hear that? Tires again.",'Relieved at the sound of the road.'],
    inez:["I’ve never been so happy to see a curb.",'The queasiness is lifting.'],
    frank:["I can feel the wheels again. All right.",'Checks the floor through the soles of his boots.'],
  }),
  ...asides('past',{
    vera:["My father used to show me pictures like this.",'Recognizing the old city from photographs.'],
    leon:["I wonder if my building’s even up yet.",'Looking into an earlier New York.'],
    june:["Wait. What year is it out there?",'Her history lessons have come to life.'],
    kit:["This is what my granddad was talking about.",'Recognition in an older city.'],
    inez:["I’d give anything to see our old storefront again.",'An earlier New York stirs a wish.'],
    frank:["We’re a few years early, aren’t we?",'Piecing together the old streets.'],
  }),
  ...asides('future',{
    vera:["Is this what they’re doing to the neighborhood?",'Looking out at a future skyline.'],
    leon:["Somebody’s been busy since I got on.",'Takes in the new buildings.'],
    june:["I don’t recognize a single roofline.",'Sketching a future street.'],
    kit:["How far ahead did we go?",'Mind racing, eyes fixed outside.'],
    inez:["Think my lease is up by now?",'A joke to hide her amazement.'],
    frank:["I hope they fixed the elevator by now.",'Speculating about New York in the future.'],
  }),
  ...asides('snow',{
    vera:["I knew I should’ve worn the other coat.",'Snow mountains outside, bemused.'],
    leon:["That’s a serious hill we’re looking at.",'Quiet respect for the climb.'],
    june:["Look at all the blue in that snow.",'Eyes wide, a painter’s observation.'],
    kit:["I’ve never seen snow without footprints.",'Very softly, amazed.'],
    inez:["You’d need a whole different pair of boots up here.",'Making herself comfortable in the mountains.'],
    frank:["Who gets stuck shoveling all that?",'Contemplating a mountain of snow.'],
  }),
  ...asides('space',{
    vera:["Now, where in the world have you taken us?",'Delighted to be lost among the stars.'],
    leon:["I wish my wife could see this.",'A distant world takes his breath away.'],
    june:["I don’t think I have a pencil that color.",'Awe at alien light.'],
    kit:["I’m gonna need a bigger map.",'Very small voice in a very large sky.'],
    inez:["I’m glad I brought enough for everybody.",'Traveling a little farther than planned.'],
    frank:["Well, that’s definitely outside my service area.",'Alone with his tools in a strange world.'],
  }),
]
