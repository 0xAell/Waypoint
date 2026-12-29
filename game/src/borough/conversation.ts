import {local,type Entry,type Point} from './addresses'
import {canopy,collapse,front} from './journal'
import type {Item} from './neighbours'
import type {Room} from './rooms'

// A loose end from each errand. These lines can also be heard on a later
// duty, so they do not assume the same hour, route or weather.
const afterward:Record<Item,string>={
  'Rye loaf':'Dad used to cut the crust off mine and save it for his lunch.',
  Rolls:'The night crew always leaves me one in a paper bag.',
  Glaze:'We used to put apples on top. They slid off on every turn.',
  Cups:'My first week here I broke three in one morning.',
  Coffee:'My sister can tell a roast by the sound the beans make.',
  Saucer:'Mom did twelve of those. Each one took all afternoon.',
  Map:'I tried walking that little road. It ends under the park.',
  Bookmark:'That was the first poem I ever learned by heart.',
  Book:'A bit of linen in the spine will give that atlas years.',
  Ribbon:'I learned that cuff on a coat for my first job interview.',
  Thread:'The band has a drummer who can sew better than I can.',
  Coat:'That usher always saves me a program from the first night.',
  Tulips:'The red ones will grow another inch in the vase.',
  Roses:'She asked for a dozen, one for each year with him.',
  Twine:'I learned that knot tying parcels on the back of a bike.',
  Sleeve:'My brother wore my good jacket for the picture.',
  Label:'I play that side when I have the whole room to myself.',
  Notes:'I kept every ticket from the seats my family filled.',
  Apples:'The children always ask who polished the apples.',
  Milk:'Our milk driver knows the first name of every cat here.',
  Bags:'She drew the whole block on one bag, even the fire escapes.',
  Tire:'That courier rides all the way down to the river and back.',
  Tools:'I scratched my initials under the handle when I was ten.',
  Light:'The little lamp is the first thing I look for after dark.',
  Mail:'There used to be a postcard from Brooklyn every week.',
  Package:'You can smell the basil on the sixth floor from the stairs.',
  Keys:'The tuner leaves one perfect note hanging in the hall.',
  Seeds:'The mint gets its own pot or it takes over the whole roof.',
  Photo:'We measured that tree against the windows as we grew up.',
  Recipe:'My aunt would write a recipe on anything, even a bus ticket.',
  Paint:'A little green on the rail brings out the red in the brick.',
  Transfer:'My aunt knew every stop before she was old enough to drive.',
  Supper:'One long table and a chair from every apartment.',
  Tile:'My mother made those numbers in a kiln across the river.',
  Race:'I’ll hold the sign high enough to see over all the umbrellas.',
  Tag:'Nori still stops at every bakery on the block.',
  Swatch:'The last roll had a tiny bird hidden among the leaves.',
  Chess:'They taught me my first endgame on East 69th Street.',
  Badge:'He wore that wheel on his lapel right up to his last run.',
  Ticket:'I used to ride the ferry just to see the towers light up.',
  Garden:'The seventh plot gets the last sun of the afternoon.',
  Ruler:'His first project is a little wooden bus.',
  Bag:'The porter knows every train by the shape of its tag.',
  Gloves:'Our pianist warms both hands around a mug before a show.',
  Post:'I always keep the skyline at dusk for myself.',
  Print:'I spent longer cutting that mat than printing the picture.',
  Maker:'She carved the little bird into the end of a wooden spoon.',
  Guide:'The children always go straight to the last page.',
  Parcel:'The old airmail labels are my favorite part of this job.',
  Stamps:'I used to watch the bridge lights from my kitchen window.',
  Paper:'The bride taught herself calligraphy for those invitations.',
  Card:'That family still comes in to see it on Sundays.',
  Pattern:'The acorns came from a tree just outside the house.',
  Model:'The curve looks different from every spot in the room.',
  Sketch:'One child guessed the hand was holding a tiny moon.',
  Case:'The player stitched her name inside the felt.',
  Shadow:'The whole class tried drawing that triangle last winter.',
  Frame:'The restorer keeps eight shades of gold on one brush.',
  Hatbox:'That hat has already been to three weddings.',
}
const houses:Record<number,string>={
  165:'Look up at the dark arches. They frame the room like a stage.',
  248:'The squares in the ceiling are all made of oak.',
  283:'Stand in the middle and follow the curve up to the skylight.',
  421:'Find the stone hand on the raised stand near the entrance.',
  660:'Look up at the stepped bronze over the desk.',
  728:'The deep squares overhead catch the light from the high windows.',
  879:'Look at the little gilt corners on the picture frames.',
  1308:'From the entrance you can see all three chandeliers.',
}
function nearby(e:Entry){
  if(e.landmark)return houses[e.id]
  const n=e.street
  if(n>94)return 'Try the chess tables west of Fifth on East 97th.'
  if(n>90)return 'There’s a lovely old house on Fifth with an oak ceiling.'
  if(n>=88)return 'The spiral at the Guggenheim goes all the way up to the light.'
  if(n>=84)return 'The Met has a stone hand on display near the entrance.'
  if(n>=81)return 'The bronze rings are east of Park on East 82nd.'
  if(n>=78)return 'The best place to look at the Met is from its own steps.'
  if(n>=75)return 'The Breuer has a bridge right up to its front door.'
  if(n>=72)return 'Look for a quiet spot by the water in the park at 74th.'
  if(n>=70)return 'You can see a folded metal fan east of Park on East 71st.'
  if(n>=67)return 'There’s a chess table just east of Park on East 69th.'
  if(n>=64)return 'The Frick has a beautiful little room of gilded frames.'
  if(n>=61)return 'The Plaza lobby has three chandeliers. Count them.'
  if(n>=59)return 'Walk in from Fifth for a view down the park paths.'
  return 'Try the outdoor chess board east of Park on East 57th.'
}
const shift=[
  'The early run is my favorite. You can hear the doors for blocks.',
  'The lunch crowd always travels in pairs around here.',
  'At dusk every lit window looks like a little stage.',
  'I like the last run, when the streets go quiet.',
]
const conditions=[
  ['What a day for a long walk down Fifth.','I’d take the long way through the park today.',
    'I can see the shape of every leaf in this light.','I’ll spend my break on a bench in the park today.'],
  ['The street looks twice as bright in the rain.','I keep a spare umbrella by the desk for days like this.',
    'That water runs straight down the curb. Mind your shoes.','How are the wipers holding up?'],
  ['I know the night bus by the light on the ceiling.','The view through the glass changes once the lamps come on.',
    'After dark I watch the headlights move across the walls.','You can see right down the avenue by the streetlights.'],
  ['People leave their mittens everywhere in this weather.','I keep a bag of salt in the back room.',
    'The snow makes every footstep sound different.','Watch for slush when you step off the curb.'],
]
const relief=[
  'That’s Mr. March in the bus, isn’t it? He used to drive me home.',
  'I can see right through the driver to the other window.',
  'Your bus has a patient driver. He hasn’t moved an inch.',
  'Wait a minute. Who’s holding the wheel out there?',
  'You’ve got the only bus with a ghost for a spare driver.',
  'Mr. March still keeps his hands on the wheel at the curb.',
]
const repairs=[
  'That’s better. We can use the room again.',
  'It looks just like it did before. Thanks for the repair.',
  'Thanks for getting everything back in place.',
  'Looks clear now. I’ll get the broom.',
]
const stories=[
  'My first job was handing out route maps.',
  'I used to set my clock by the first bus on Madison.',
  'Every driver has a favorite stop. What’s yours?',
  'As a kid I used to ride to the end of the line and back.',
  'My father taught me to fold a map with one hand.',
  'I met my best friend waiting for the bus in the rain.',
  'I know my stop by the smell of fresh bread.',
  'A window seat and a long ride are all I need after work.',
]

function atWindow(r:Room,coach?:Point){
  if(!coach)return false
  const {u,d}=local(r.entry,coach)
  if(d>=0||d< -18)return false
  const through=r.host.u+(u-r.host.u)*r.host.d/(r.host.d-d)
  return Math.abs(through)<r.entry.width*.5-.154
}

/** Conversation turns survive walking off the block. The journal owns
 * the actual work and remains the only source of credit for a favor. */
export class Counter {
  private readonly turns=new Map<number,number>()
  private readonly worried=new Set<number>()
  reply(r:Room,bits:number,sky:number,clock:number,coach?:Point){
    const {host,entry:e,shelf}=r,id=e.id
    if(r.favor==='new')return host.ask
    if(r.favor==='ready')return host.thanks
    if(r.favor==='asked'){
      if(bits&shelf.bit)return 'Please fix the '+shelf.label+' first. Stand clear of it.'
      return 'Look on the '+(shelf.u<0?'left':'right')+' as you come in. I marked the spot.'
    }
    const seed=Math.imul(id+391,0x49ad0d)>>>8
    if(bits){
      this.worried.add(id)
      if(bits&front)return 'Please check the entrance. I’m worried about that glass.'
      if(bits&canopy)return 'Can you fix the sign before someone walks under it?'
      if(bits&collapse)return 'Please check the frame before the door jams.'
      const broken=r.fixtures.find(p=>bits&p.bit)??r.outdoor.find(p=>bits&p.bit)
      if(broken)return 'Can you do something about the '+broken.label+'?'
    }
    if(this.worried.delete(id))return repairs[seed%repairs.length]
    const turn=this.turns.get(id)??0
    this.turns.set(id,turn+1)
    const weather=conditions[sky]??conditions[0]
    const hour=(clock/3600)%24
    switch(turn%6){
      case 0:return afterward[host.object]
      case 1:return atWindow(r,coach)?relief[seed%relief.length]:shift[hour<5||hour>=21?3:hour<11?0:hour<17?1:2]
      case 2:{
        const n=e.street
        // The district runs from 57th through 97th.
        const suffix=['th','st','nd','rd'][n%10]??'th'
        return e.landmark||seed%3?nearby(e):'I tell new drivers to look for us near East '+n+suffix+'.'
      }
      case 3:return weather[seed%weather.length]
      case 4:return stories[seed%stories.length]
      default:return 'Good to see you again, driver. You know where to find me.'
    }
  }
}
