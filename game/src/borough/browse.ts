import type {Entry} from './addresses'
import {layout,type Arrangement} from './arrangement'
import type {Item} from './neighbours'
import type {Fixture,Part} from './rooms'
import {study} from './specimens'

// Brief observations that work with or without the hand animation. These
// stay with the same objects on repeat visits and never start an errand.
type Reading=[prompt:string,detail:string,sample?:Item]
const plant:Reading[]=[
  ['Check the soil','Still damp a knuckle down. It can wait another day.'],
  ['Look under the leaves','A new leaf is slowly unrolling in the shade.'],
  ['Look for shoots','Two little green points have come up by the rim.'],
  ['Check the pot','A pale ring marks where the water reached last time.'],
]
const flowers:Reading[]=[
  ['Lift a tulip','One bright red cup, still cool from the water.','Tulips'],
  ['Smell a rose','The cream petals smell a little like tea.','Roses'],
  ['Feel the stems','Each stem has a fresh angled cut below the water.'],
  ['Lift the twine','The cut end of the cord is still damp.','Twine'],
  ['Check the petals','A tight curl at the rim. The buds are just opening.'],
]
const books:Reading[]=[
  ['Leaf through the atlas','A fine gold globe is pressed into the green cover.','Book'],
  ['Unfold the map','An old fold follows Fifth Avenue all the way uptown.','Map'],
  ['Check the bookmark','A pressed leaf has left its outline on the page.','Bookmark'],
]
const records:Reading[]=[
  ['Study the record jacket','A player leans into the light on the sleeve of Nocturne.','Sleeve'],
  ['Open the liner notes','Someone kept a matinee ticket from East Hall.','Notes'],
  ['Check the label','A pencil mark picks out the second cut on side B.','Label'],
  ['Check the pressing','A run of tiny stamped letters circles the spindle hole.'],
]
const china:Reading[]=[
  ['Lift a small cup','There’s a thin blue line just above the foot.','Cups'],
  ['Look at the china','The saucer has two circles of gold, one inside the other.','Saucer'],
]
const reading:Reading[]=[
  ['Lift the old transfer','The punch goes right through a big blue 13M.','Transfer'],
  ['Unfold the ferry ticket','A white ferry sails across a ticket to Staten Island.','Ticket'],
  ['Open the notebook','A coffee ring circles a street name written in pencil.'],
  ['Check the coffee','The cup still gives off a little heat.'],
  ['Look for a dedication','For the morning crew, in a neat, slanted hand.'],
  ['Check the last page','Someone worked out their bus connections in the margin.'],
]
const directions:Reading=['Check the seat','Approach from the open side to sit down.']
const displays:Record<Exclude<Arrangement,'bench'|'sofa'|'exhibit'|'plinth'|'pedestal'>,Reading[]>={
  'mail rack':[
    ['Read the chess flyer','The outdoor tables are east of Park Avenue on East 69th.','Chess'],
    ['Read the house invitation','Supper is in the garden room at six.','Supper'],
    ['Read the shared recipe','Red lentil soup. Someone added fennel in pencil.','Recipe'],
    ['Study the old photo','A cab waits outside the building under a young elm.','Photo'],
    ['Read the garden notice','A packet of spearmint is tucked beside the notice.','Seeds'],
    ['Check the color vote','Spruce green won the vote for the railings.','Paint'],
    ['Read the race notice','A copy of number 208 is pinned up for the cheering section.','Race'],
    ['Read the lost pet notice','A paw print below the name NORI.','Tag'],
  ],
  'lamp table':[
    ['Read the gallery guide','A guide to the galleries along Fifth Avenue.','Guide'],
    ['Read the chess notice','Look for the outdoor chess tables on East 69th.','Chess'],
    ['Open the concert program','A ticket for the two o’clock matinee at East Hall.','Notes'],
    ['Study the postcard','A view across the river to the Manhattan skyline.','Post'],
    ['Check the lamp','The shade has a row of tiny stitches around the rim.'],
    ['Look for new growth','The new leaves all lean toward the front windows.'],
    ['Feel the wood','The edge is smooth where people rest their hands.'],
    ['Look under the lamp','The light catches a fine layer of dust on each leaf.'],
  ],
  'luggage rack':[
    ['Read the rail tag','Two initials, J M, and a place on train 286.','Bag'],
    ['Check the brass catches','The leather has worn smooth around the clasps.'],
  ],
  'baggage cart':[['Count the cases','Two cases and a round box balance on the trolley.']],
  'flower rack':flowers,'flower shelf':flowers,'flower stand':flowers,
  'bread rack':[
    ['Look at a poppy roll','A few black seeds cling to the golden crust.','Rolls'],
    ['Check the wrapped rye','There’s still a little warmth under the paper.','Rye loaf'],
  ],
  'bread cart':[['Check the bread baskets','Six long loaves in each basket. The ends are dusted with flour.']],
  'pastry case':[
    ['Study the pastry','The glaze shines even through the glass.'],
    ['Check the trays','A trail of crumbs marks the last pastry sold.'],
  ],
  'cake stand':[['Count the layers','Three layers under the dome. Chocolate on top.']],
  'cup rack':[
    ['Read the roast label','Whole beans roasted here. The bag smells of cocoa.','Coffee'],...china
  ],
  'espresso bar':[
    ['Check the machine','Two cups wait under the spouts. The green light is on.'],
    ['Count the cups','Five warming on top. Another two under the spouts.'],
    ['Lift a warm cup','A little heat from the machine is coming through the china.','Cups'],
  ],
  'produce rack':[
    ['Read the dairy slip','The milk arrived at 5:15 this morning.','Milk'],
    ['Look for a ripe apple','A single green leaf still clings to the stem.','Apples'],
  ],
  'fruit crates':[
    ['Check the market bags','The bags come from a grocer on Madison.','Bags'],
    ['Lift an apple','It feels heavier than it looks.','Apples'],
    ['Check the crates','The slats leave just enough space for the fruit to breathe.'],
    ['Look at the price tags','The prices are by the pound. Someone has done the math in chalk.'],
  ],
  bookcase:books,'book table':books,'reading stand':books,
  'record rack':records,'record bins':records,
  turntable:[
    ['Look at the tonearm','The needle rests just above the outer groove.'],
    ['Read the center label','Side B faces up. Someone has marked the second cut.','Label'],
    ['Check the record','The light catches a narrow gap between the tracks.'],
  ],
  'sorting rack':[
    ['Look at the stamp sheet','A suspension bridge in silver ink crosses the violet sky.','Stamps'],
    ['Check the stationery','The cream envelope closes with a little red seal.','Paper'],
  ],
  'parcel table':[
    ['Check the shipping label','Red and blue stripes mark the package for air mail.','Parcel'],
    ['Check the wrapping','A strip of paper holds the brown wrapping in place.'],
    ['Look at the stamp sample','Fine cables cross the river on the bridge stamp.','Stamps'],
    ['Check the small parcels','The smallest boxes are stacked on top.'],
  ],
  'tool rack':[
    ['Check the tire gauge','The little needle holds steady.','Tire'],
    ['Try the bicycle light','The red lens gives a steady light.','Light'],
  ],
  workbench:[
    ['Check the small wrench','The jaws fit neatly over the bolt.','Tools'],
    ['Look at the vise','Two strips of soft metal protect the work.'],
    ['Count the screwdrivers','Three lined up against the backboard. One has a red grip.'],
    ['Look inside the toolbox','A lamp is waiting for its bracket. The lens still lights up.','Light'],
  ],
  'wheel stand':[['Check the wheels','Three wheels standing in a row, all the same size.']],
  'coat rack':[
    ['Read the coat ticket','Number forty-one. The stub is still attached.','Coat'],
    ['Check the buttonholes','Someone has worked tiny stitches all the way around.'],
  ],
  'sewing table':[['Check the thread','The copper spool catches the light.','Thread']],
  'fabric stand':[
    ['Compare the swatches','Green stems meet neatly at the edge of the sample.','Swatch'],
    ['Count the fabric rolls','Five rolls, each with a length hanging free.'],
    ['Check the ribbon','The blue ribbon has a fine shine down one edge.','Ribbon'],
  ],
}
// The aisle can hold several tables of the same trade. Give each one
// a different action without depending on the size of the room.
const position:Record<Part,number>={case:0,display:1,stand:2,cart:3,bureau:4,planter:5,table:6,seat:7,desk:8}
export function browse(e:Entry,p:Fixture,d:number):Reading{
  const choose=(list:Reading[])=>{
    const seed=(Math.imul(e.id+411,0x19c7b9)>>>9)+position[p.part]
    return list[seed%list.length]
  }
  switch(p.part){
    case 'seat':return directions
    case 'planter':return choose(plant)
    case 'table':return choose(e.kind==='hotel'?flowers:reading)
    case 'desk':return ['Ask at the desk','The person at the desk can help.']
    default:{
      const model=layout[e.kind][p.part]
      if(model==='bench'||model==='sofa')return directions
      if(model==='plinth'||model==='pedestal'||model==='exhibit'){
        const art=study(e,p,d)!
        return ['Study '+art.name,art.detail]
      }
      return choose(displays[model])
    }
  }
}
