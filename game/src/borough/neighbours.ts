import {lots,type Entry,type Kind} from './addresses'
import type {Task} from '../world/footfall'

// Short exchanges are read while navigating, so each request names the
// object, each prompt states the action and the return line closes the story.
export type Item=
  'Rye loaf'|'Rolls'|'Glaze'|'Cups'|'Coffee'|'Saucer'|'Map'|'Bookmark'|'Book'|'Ribbon'|'Thread'|'Coat'|
  'Tulips'|'Roses'|'Twine'|'Sleeve'|'Label'|'Notes'|'Apples'|'Milk'|'Bags'|'Tire'|'Tools'|'Light'|
  'Mail'|'Package'|'Keys'|'Seeds'|'Photo'|'Recipe'|'Paint'|'Transfer'|'Supper'|'Tile'|'Race'|'Tag'|
  'Swatch'|'Chess'|'Badge'|'Ticket'|'Garden'|'Ruler'|'Bag'|'Gloves'|'Post'|'Print'|'Maker'|'Guide'|
  'Parcel'|'Stamps'|'Paper'|'Card'|'Pattern'|'Model'|'Sketch'|'Case'|'Shadow'|'Frame'|'Hatbox'

// The short internal keys identify models. On the shelf, in directions
// and when the driver takes a second look, use the name the owner used.
const labels:Partial<Record<Item,string>>={
  Rolls:'Poppy rolls',Glaze:'Turnovers',Coffee:'Coffee beans',Map:'Street map',Bookmark:'Pressed leaf',Book:'Atlas',
  Ribbon:'Blue ribbon',Coat:'Coat ticket',Sleeve:'Record sleeve',Label:'Record label',Notes:'Program',
  Milk:'Dairy stamp',Bags:'Paper bags',Tire:'Tire gauge',Tools:'Wrench',Light:'Bike light',
  Mail:'Postcard',Package:'Box label',Keys:'Brass key',Seeds:'Seed packet',Recipe:'Recipe card',
  Paint:'Paint sample',Supper:'Invitation',Tile:'Door tile',Race:'Race bib',Tag:'Dog tag',Swatch:'Sample book',
  Chess:'Club flyer',Badge:'Enamel pin',Ticket:'Ferry ticket',Garden:'Garden marker',Ruler:'Folding rule',
  Bag:'Baggage tag',Post:'Postcards',Maker:'Maker’s mark',Guide:'Guides',Parcel:'Airmail',
  Paper:'Envelopes',Card:'Place card',Sketch:'Folded guide',Case:'Leather case',Shadow:'Relief',Frame:'Gilt frame',
}
type Favor=[object:Item,ask:string,action:string,reply:string,thanks:string]
const orders:Record<Kind,Favor[]>={
  bakery:[
    ['Rye loaf','Could you bring me the last rye?','Pick up the rye loaf','Still warm through the paper.','Dad likes the heel. I save it for him.'],
    ['Rolls','Any poppy rolls left in the rack?','Count poppy rolls','Six rolls, enough for one more box.','Six! Breakfast for the whole crew.'],
    ['Glaze','Is the apple glaze set yet?','Check the turnovers','The glaze has cooled to a fine shell.','Perfect. I can stack them for the van.'],
  ],
  cafe:[
    ['Cups','Do we have any small cups left?','Count espresso cups','Three clean cups on the top shelf.','Three should last me till the wash.'],
    ['Coffee','Bring me the bag with a blue seam?','Fetch the coffee beans','The whole bag smells of cocoa.','That’s the one. We roast on Fridays.'],
    ['Saucer','I need a saucer for that little cup.','Bring a small saucer','A fine line of gold rims the china.','A match! My mother painted that rim.'],
  ],
  books:[
    ['Map','Could you unfold the map for me?','Check the street map','The park is still marked as farmland.','We’ll keep that one under glass.'],
    ['Bookmark','I left my place in a book of poems.','Find the pressed leaf','A russet oak leaf marks a sonnet.','I found that leaf outside your stop.'],
    ['Book','Find me the volume with the torn spine?','Check the book jacket','A slim atlas has lost its backing.','I’ll bind it again before the fair.'],
  ],
  tailor:[
    ['Ribbon','Hold the blue ribbon up to the light?','Check the blue ribbon','The dye runs evenly to the seam.','Then I can use it for both cuffs.'],
    ['Thread','Can you bring me the copper thread?','Fetch copper thread','A full spool, with the end tucked in.','It’s for an old band uniform. Thanks.'],
    ['Coat','Has the gray coat got its ticket?','Check the coat ticket','Ticket 41 hangs inside the collar.','Forty-one! That belongs to the usher.'],
  ],
  florist:[
    ['Tulips','Can you top up the tulips?','Water the tulips','The stems settle as the water rises.','That’ll see them through the heat.'],
    ['Roses','How many cream roses are left?','Count the cream roses','Twelve stems in the copper pail.','A dozen! That’s my last order sorted.'],
    ['Twine','Bring me a length of twine?','Cut a length of twine','The cord smells of damp garden soil.','I owe you a buttonhole next time.'],
  ],
  music:[
    ['Sleeve','The black sleeve lost its liner. Look?','Check the record sleeve','The liner slipped behind the rack.','That’s my brother in the photo.'],
    ['Label','Which side is facing up in the rack?','Read the center label','Side B. A pencil star by track two.','That star is my cue. Good eye.'],
    ['Notes','Can you find the blue program?','Pick up the program','A matinee ticket falls from the fold.','We played that hall in the summer.'],
  ],
  market:[
    ['Apples','Is the apple crate nearly empty?','Count the red apples','A dozen or more beneath the straw.','Good! The school group is due soon.'],
    ['Milk','What time did the milk come in?','Read the dairy stamp','A yellow slip is stamped 5:15 AM.','Before sunrise. I owe them a coffee.'],
    ['Bags','Could you bring a stack of bags?','Fetch paper bags','The brown paper crackles at the folds.','A customer likes them for drawing.'],
  ],
  workshop:[
    ['Tire','Is that wheel still losing air?','Check the tire pressure','The gauge holds steady at the mark.','Great. Our courier needs it tonight.'],
    ['Tools','My small wrench took a walk. Look?','Find the short wrench','It’s behind the red oilcan.','Thanks. That was my first tool.'],
    ['Light','Try the little lamp on the rack?','Test the bike light','The red lens lights straight away.','One more rider ready for the dark.'],
  ],
  apartment:[
    ['Mail','Is the outgoing tray empty?','Check the letter tray','One stamped postcard ready to go.','Thank you. The carrier’s due now.'],
    ['Package','Can you read the label on that box?','Read the apartment number','A small 6B is written in green.','I’ll call upstairs. She grows herbs.'],
    ['Keys','Check the hook for a brass key?','Check the key rack','The brass key is back on its hook.','Good. The piano tuner left it.'],
    ['Seeds','Are those seeds for the roof garden?','Read the seed packet','Spearmint. A sprig in a painted pot.','We’ll keep a pot by the front door.'],
    ['Photo','Can you find a picture of our stoop?','Check the old photo','A black cab waits beside a young elm.','Its branches reach my window now.'],
    ['Recipe','Which spice did she pencil in?','Read the recipe card','A pinch of fennel, added at the end.','I knew the soup was missing something.'],
    ['Paint','What color did they pick for the rail?','Hold up the paint sample','A dark spruce green, number seventeen.','Lovely. It’ll match the park benches.'],
    ['Transfer','Could you read that old bus transfer?','Read the punched ticket','The punch goes right through 13M.','That’s the run my aunt used to drive.'],
    ['Supper','When does the building supper start?','Check the invitation','Six o’clock in the garden room.','Plenty of time to set the tables.'],
    ['Tile','Is the missing door tile in the tray?','Check the enamel number','White porcelain with a blue twelve.','I’ll take it up with me. Thanks.'],
    ['Race','What number did our runner draw?','Check the race bib','Big red digits. Two hundred and eight.','I’ll make her a sign for the finish.'],
    ['Tag','Can you read the name on that tag?','Read the little tag','The letters spell out NORI.','I’ll take it to the dog walker.'],
    ['Swatch','How does that wallpaper line up?','Open the sample book','Green stems cross under each bud.','There’s a whole roll in the basement.'],
    ['Chess','Is the chess club meeting here?','Read the club flyer','The group is meeting on East 69th.','Good. We can play at the outdoor table.'],
    ['Badge','Did someone leave a pin in the tray?','Check the enamel pin','A blue wheel on a gold background.','It’s for a driver who retired last year.'],
    ['Ticket','Which ferry was on that ticket?','Read the ferry ticket','A white boat bound for Staten Island.','We used to ride out to see the harbor.'],
    ['Garden','Which plot is ours this year?','Find the garden marker','A wooden stake with a black seven.','That’s the one by the water tap.'],
    ['Ruler','Can you check the folding rule?','Check the wooden rule','Both hinges turn and hold in place.','My grandson needs it for shop class.'],
  ],
  hotel:[
    ['Bag','Can you read the tag on that trunk?','Read the baggage tag','Two faded letters and a train number.','They left by rail. I’ll call the desk.'],
    ['Gloves','Any gloves with the lost things?','Check the return shelf','One pair, chestnut with a pale cuff.','Our pianist will be relieved.'],
    ['Post','Would you bring over the postcards?','Collect the postcards','Each card shows a different skyline.','The guests love these at breakfast.'],
  ],
  gallery:[
    ['Print','Is the small print hanging straight?','Straighten the print','The lower edge lines up with its mat.','Much better in this light. Thank you.'],
    ['Maker','Could you check the maker’s mark?','Read the maker’s mark','A copper bird stamped in the clay.','The bird was her studio’s seal.'],
    ['Guide','Have we any guides left?','Check the guide shelf','One bundle still tied in blue thread.','Good news for the school tour.'],
  ],
  post:[
    ['Parcel','Is the parcel marked for the air?','Check the airmail stamp','A striped label circles the corner.','Just in time for the last collection.'],
    ['Stamps','Bring me the roll with the bridges?','Fetch the bridge stamps','Silver cables cross a violet sky.','These are my favorites. Thank you.'],
    ['Paper','Any cream envelopes left?','Count the envelopes','Ten envelopes and a sheet of labels.','Enough to finish these invitations.'],
  ],
}
const exhibitions:Record<number,Favor>={
  165:['Card','Could you check the little place card?','Read the exhibition card','The line reads “On loan from a family.”','They grew up just down the block.'],
  248:['Pattern','Which way does the pattern repeat?','Follow the printed motif','Tiny acorns alternate in diagonal rows.','I’ll show the class how it lines up.'],
  283:['Model','Could you check the model’s curve?','Inspect the curved model','A single line winds up to the roof.','Exactly. One long walk toward light.'],
  421:['Sketch','Where does the children’s guide begin?','Open the folded guide','The first sketch is a stone hand.','They love guessing what it held.'],
  660:['Case','Did a small instrument case come in?','Check the leather case','A clarinet rests in burgundy felt.','Thanks. The quartet is all here.'],
  728:['Shadow','Where’s the shadow on that study?','Examine the relief','A sharp triangle falls to the left.','It’ll swing across by closing time.'],
  879:['Frame','Can you spot the repaired corner?','Inspect the gilt frame','The lower left has a warmer sheen.','The restorer mixed that gold by hand.'],
  1308:['Hatbox','Is there a hatbox in the luggage?','Check the luggage rack','Blue velvet with a pearl clasp.','A wedding guest will be very happy.'],
}
export const people=[
  'Iris','Lou','Maya','Tess','Hugo','Ana','Ray','Ben','Sam','June','Orla','Jae','Ada','Mina','Avi','Paz',
  'Nico','Vera','Yuki','Remy','Alex','Kit','Ruth','Jo','Omar','Lani','Lee','Asha','Rosa','Ali','Amir','Isa',
  'Margo','Bao','Cleo','Max','Kay','Leon','Bea','Jean','Sid','Mara','Pia','Ida','Rae','Lin','Eli','Jin',
  'Sue','Ari','Abel','Joan','Hana','Sol','Eve','Ren','Sofia','Roy','Paul','Mae','Nora','Kofi','Ayo','Lina',
]
const families=[
  'Liu','Hale','Choi','Park','Ruiz','Kent','Hsu','Voss','Vega','Nash','Song','Hart','Ortiz','Patel','Mori','Cho',
  'Khan','Pham','Holt','Rios','Idris','Otto','Lane','Owusu','Bose','Shah','Neri','West','Tran','Wells','Ford','Dias',
  'Bach','Fox','Cheng','Meza','Tate','Chen','Kaur','Chun','Fong','Roth','Reyes','Frye','Shaw','Wall','Costa','Wu',
  'Hayes','Mills','Page','Sato','Jones','Kato','Ramos','Lowe','Dunn','Long','Aziz','Singh','Cole','Wood','Sen','Hahn'
]
const seedFor=(id:number)=>Math.imul(id+191,0x614dd7)>>>0
// Keep each established given name. Walk the family-name list separately
// for each of them so a full search in the guide finds a single address.
const badges=(()=>{
  const count=new Uint8Array(people.length)
  return lots.map(({id})=>{
    const given=(seedFor(id)>>>13)%people.length
    return families[(given*7+count[given]++*37+13)%families.length]
  })
})()
const jobs:Record<Kind,Task[]>={
  bakery:['bread','bread','ledger'],cafe:['brew','tea'],books:['paper','ledger'],
  tailor:['ledger','talk'],florist:['roses','roses','talk'],music:['tea','paper'],
  market:['apples','basket'],workshop:['talk','ledger'],apartment:['tea','paper','mail'],
  hotel:['porter','ledger'],gallery:['talk','paper'],post:['parcel','ledger','mail']
}
export function person(e:Entry){
  const seed=seedFor(e.id)
  const list=orders[e.kind],work=jobs[e.kind]
  const [object,ask,action,reply,thanks]=exhibitions[e.id]??list[(seed>>>7)%list.length]
  const first=people[(seed>>>13)%people.length]
  return {first,name:first+' '+(badges[e.id]??families[seed%families.length]),task:work[(seed>>>17)%work.length],
    object,label:labels[object]??object,ask,action,reply,thanks}
}
