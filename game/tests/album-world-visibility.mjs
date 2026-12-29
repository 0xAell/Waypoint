import assert from 'node:assert/strict'
import {createServer} from 'vite'

// A sculpture or articulated character is only complete if every
// structural part enters and leaves the distance budget together.
// Multipliers count paired legs, motors, petals, etc. Test both sides of
// both avenues at fine steps around the far range on each quality tier.
const assemblies=[
  [2,'Double feature · velvet arcade','Sapphire consort','Ruby consort'],
  [6,'Teal bandstand','Striped roof with scalloped trim',['Eight flying motors',8]],
  [7,'Two bark stakes','Turquoise half scarf'],
  [8,'Tram siding','Round-window night tram','Streetcar doors'],
  [3,'Municipal high dive','The last taxi'],
  [4,'Throwing wheel','Fired vase on the wheel'],
  [5,'Midnight suspended over the field','Golden minute','Silver hour'],
  [9,'Twin observatories',['Star pendulums',2],['Aperture leaves',16],['Hand-leaded eyes',2]],
  [10,'The sugar pedestal','Carved glass dancing heel'],
  [11,'Deep window recess','Drawing back the curtains','Tea on the sill'],
  [12,'Pressure sphere and diving planes','Star compass'],
  [13,'Garden stage',['Three garden guitars',3],'A heart drawn in three strands'],
  [14,'Branches tied with flax','The empty linen dress'],
  [15,'Loft above the dance floor','Cupboard wings'],
  [16,'Copper stamens on a thorned stem',['Outer petals',19],['Inner petals',13]],
  [18,'A cat on the sill','Watching the street','Tail flick'],
  [21,'Two keepers · foundation and towers','Unfilled doorway and beams','The oak lintel','Cedar guardian','Carved eye sockets'],
  [23,'Overhead winding stage','Ground level landing','Hoist and drums','Hoist suspension','Rose lift','Violet lift'],
  [25,'The empty dresser',['Sliding drawers',4],'Remnants of a wallpapered room'],
  [28,'Bronze carrier','Carrier wing -1','Carrier wing 1'],
  [31,'Suspended crossing','West lantern','East lantern'],
  [32,'Wolf · winter pelt','Wolf · ruff','Wolf · brush','Wolf · amber gaze','Wolf · jaw',
    ['Front shoulders',2],['Hind thighs',2],['Wolf · shins',4],['Wolf · heels',4],['Wolf · paws',4]],
  [34,'The patinated palms','Braided trunk -1','Braided trunk 1'],
  [35,'Tile table','Porcelain foot and saucer',['Mended porcelain',12],'Porcelain handle','Amber tea'],
  [36,'Silver shelter and curved runners','Woollen mitten -1','Woollen mitten 1'],
  [37,'Vixen · lacquer and stone','Vixen · watchful head',['Nine folding copper tails',9]],
  [38,'Soil and exposed roots',['Fern fronds -1',29],['Fern fronds 1',29]],
  [39,'Walnut record deck','Platter and grooves','Returning pickup','Sunlight satin','Rose satin'],
  [40,'Bakelite radio -1','Searching dial -1','Bakelite radio 1','Searching dial 1','Aerial cord'],
  [41,'Aspen pylons','Rope drum -1','Rope drum 1','First cloak','Second cloak'],
  [43,'Black trestles',['Frost flowers',2],['Blue thorn',2]],
  [44,'Salt pan','Ivory skate','Scarlet skate','Cut ruby'],
  [45,'Marquetry board','Bone knight','Jet knight'],
  [46,'Maple table','Blue enamel teapot','Turning tea tray','Projector',['Twin reels',2]],
  [47,'The last brewing pot','Smaller ember','Last ember'],
  [48,'Crow plumage','Crow crown','Crow mandible','Crow coverts -1','Crow primaries 1','Bronze claws'],
  [49,'Old steel helm','Visor','The notched blade'],
  [50,'Rye lantern tower','Star compass','True bearing'],
  [51,'Smoked mahogany','Gilt spell book','Silver water flask'],
  [52,'December candlestand','Twelve tilted fan blades',['Painted silver wings -1',12],['Painted silver wings 1',12]],
  [53,'White chick','White down','Little beak','Fledgling wing -1','Fledgling wing 1'],
  [58,'Horse · barrel','Horse · crest','Horse · brow','Horse · tail','Hunt · saddle','Hunt · rider',
    ['Horse · upper limbs',4],['Horse · forearms',4],['Horse · cannons',4],['Horse · pasterns',4],['Horse · hooves',4]],
  [62,'Terrace of three roads','First son • sword','Second son • fortune','Third son • wildflower'],
  [63,'Two signal rooms','Counterweight and deck -1','Counterweight and deck 1','Elixir -1','Elixir 1'],
  [64,'Open stairwell','Swan planter','Carved tyre tread'],
  [65,'Moon well','Pump handle','Well line','Copper bucket'],
  [68,'Station clocks','Hour hands','Minute hands'],
  [70,'Cradle of ashes',['Eight flight feathers -1',8],['Eight flight feathers 1',8],'Gold leaf and radial pins'],
  [71,'Cleft half -1','Cleft half 1','The harvest braid','Folded swan','Folded wing -1','Folded wing 1'],
  [73,'Hare coat','Hare whiskers',['Wind-bent ears',2],['Upper limbs',4],['Lower limbs',4],['Rabbit paws',4]],
  [74,'Letter from the night','Red wax impression','Velvet wing -1','Velvet wing 1'],
  [75,'Molten flecks on the little sun','The smallest crown','Aureoles in the chant','Stream of honey'],
  [76,'A felled pine','Annual rings','Errant pointer'],
  [77,'The unoccupied tower',['Rose row 0',12],['Rose row 1',12],['Rose row 2',12]],
  [78,'Two glacial palms','Snowdrop through the crust',['White tepals',6]],
  [79,'Vault housing','Sliding panel -1','Sliding panel 1','Vault drive -1','Vault drive 1','Deadbolt 0','Deadbolt 1','Deadbolt 2'],
  [80,'The rescued snail','Feeler -1','Feeler 1','Paper cup and bent straw'],
  [81,'Relief map','A fork in the trail','Wayfinding needle'],
  [82,'Drifting bank -1','House on the ice -1','Drifting bank 1','House on the ice 1'],
  [83,'Iron carriage','Printing drum -1','Printing drum 1'],
  [84,'Proscenium','Velvet pelmet',['Velvet folds',36],'A taped window'],
  [85,'Circling car 0','Circling car 1','Circling car 2','Circling car 3',['Rolling wheels 0',8],['Rolling wheels 1',8]],
  [86,'The last trolleybus','Sliding entrance -1','Sliding entrance 1','Contact wires'],
  [87,'Shaft and landings','Traction sheave','Suspension rope -1','Descending car','Suspension rope 1','Counterweight'],
  [88,'Breakfast room',['Seventeen slats',17],'The two cups'],
  [89,'Apartment door','Convex city glass','Seven bronze rims'],
  [90,'Spool -1','Wound film -1','Spool 1','Wound film 1','Film leader'],
  [91,'Window candle','Blue foot and golden mantle','Green shutters -1','Green shutters 1'],
  [92,'Station clocks','Hour hands','Minute hands'],
  [93,'Slate and brass','Gnomon shadow','Four seasons'],
  [95,'Keeper of the pool','Reach -1','Reach 1','Lower wing -1','Lower wing 1','High wing -1','High wing 1'],
  [98,'Woollen sleeves -1','Warm fingers -1','Woollen sleeves 1','Warm fingers 1'],
  [99,'Two fireflies 0','Wing case 0 -1','Wing case 0 1','Two fireflies 1','Wing case 1 -1','Wing case 1 1'],
  [100,'Heart reservoir','Pressure gauge','Gauge needle','Eight supply pipes',['Fuel wheels',8]],
  [101,'Black-flag brig · hull','Black-flag brig · stays and oak','Black-flag brig · canvas'],
  [102,['Nettle internodes',23],['Opposite serrated leaves',14],'Defrosting roots'],
  [103,'Mail and belt','Ice scarf','Hood of the traveller',['Boots on ice',2],['Armed shoulders',2],'Shield with a sun'],
  [104,'The binding rod','The walnut press','Threaded shaft'],
  [105,'Travelling cloak','Wind king','Sleeve of air -1','Sleeve of air 1'],
  [106,'Porcelain half -1','Porcelain half 1','Hour hand','Minute hand','Seconds hand','Rose of the dial'],
  [107,'Forecast vessel',['Twelve star ports',12]],
  [108,'The black ballroom',['Sliding ramparts',2],'Velvet swags','Candle crown'],
  [109,'Scarlet car',['Rolling stock',2],['Two wire spans',2],['Scissor pantograph',4],'Copper shoe','Tall spool sockets'],
  [110,'A cat on the sill','Watching the street','Tail flick'],
  [111,'The gap behind the skirting','A single feather','Skylight in the eaves'],
  [112,'Impressions in powder','Windward drift','The six windows'],
  [113,'Broken basalt ridge','Warm companion','Ice companion'],
  [114,'Willow and water','Bound in copper','Crescent thread','Willow moon'],
  [115,'Desk in the evening','Desk clock 0','Desk clock 1',['Pressed keys',45]],
  [116,'Oak over the water','Two iron chains','An empty swing','Bowed park lamp','Candle on a stone'],
  [117,'Billboard gantry','December · rotating calendar'],
  [118,'Striped awning and quay','Cloud · coat','Cloud · face','Cloud · eyes','Cloud · tail',
    'Violet · coat','Violet · face','Violet · eyes','Violet · tail','The little television']
]
const selected=process.argv.slice(2).map(Number)
const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
try{
  const {places}=await app.ssrLoadModule('/src/album/worlds/index.ts')
  const {World}=await app.ssrLoadModule('/src/album/worlds/world.ts')
  const {FIFTH,MADISON}=await app.ssrLoadModule('/src/manhattan/line.ts')
  let checked=0,subjects=0
  const issues=new Map()
  for(const [number,...parts] of assemblies){
    if(selected.length&&!selected.includes(number))continue
    const p=places.find(p=>p.number===number)
    if(!p&&!selected.length)continue
    subjects++
    const w=new World(p,0)
    const steps=p.build(w)
    if(steps)while(!steps.next().done){}
    const duration=p.duration||230
    const elements=parts.map(key=>{
      const [name,scale]=Array.isArray(key)?key:[key,1]
      const piece=w.site.root.getObjectByName(name)??w.site.root.getObjectByName(name+' · lamps')
      assert(piece?.isInstancedMesh,name)
      return {piece,name,scale}
    })
    let visible=0
    for(const small of [false,true])for(const up of [false,true]){
      const sign=up?-1:1
      const bus={x:up?MADISON+4.8:FIFTH-4.8,yaw:up?0:Math.PI,z:0}
      for(let i=0;i<485;i++){
        bus.z=(up?-2371:-3021)+sign*i*.79
        // Sample while all elements are assembled. Both embers burn
        // at 130 s. The submarine has its twelve stars lit at 95 s.
        const progress=number===47?130/duration:number===107?95/duration:.74+i*.00017
        const time=progress*duration
        w.read({time,progress,duration,energy:0,paused:false,preview:false},false)
        w.site.update(bus,time,small,false)
        const count=({piece,scale})=>piece.visible?piece.count/scale:0
        const target=count(elements[0])
        if(target)visible++
        for(const item of elements){
          checked++
          if(count(item)===target)continue
          const name=number+' '+item.name
          if(!issues.has(name))issues.set(name,[small,up,Math.round(bus.z),target,count(item)])
        }
      }
    }
    assert(visible>0,p.id+' never entered the route')
    w.site.dispose()
  }
  // A seat on Fifth must not see the second copy of the moon reserved
  // for the return journey on Madison, even at an open intersection.
  let moons=0
  for(const number of [24,32]){
    if(selected.length&&!selected.includes(number))continue
    const p=places.find(p=>p.number===number)
    if(!p&&!selected.length)continue
    const w=new World(p,0)
    const steps=p.build(w)
    if(steps)while(!steps.next().done){}
    const orb=w.site.root.getObjectByName('Turning planet · lamps')
    const middle=(FIFTH+MADISON)*.5
    for(const small of [false,true])for(const road of [FIFTH,MADISON]){
      const bus={x:road,z:0,yaw:Math.PI}
      const duration=p.duration||230
      const time=.63*duration
      w.read({time,progress:.63,duration,energy:0,paused:false,preview:false},false)
      for(let i=0;i<239;i++){
        bus.z=-3031+i*11.711
        w.site.update(bus,time,small,false)
        if(!orb.visible)continue
        for(let j=0;j<orb.count;j++){
          const x=orb.instanceMatrix.array[j*16+12]
          assert((x-middle)*(road-middle)>0,p.id+' showed the orb for the other avenue')
          const a=orb.instanceColor?.array[j*3]
          assert(a>0&&a<=1,p.id+' invalid atmospheric weight')
          moons++
        }
      }
    }
    w.site.dispose()
  }
  console.log(JSON.stringify({subjects,checked,moons,issues:Object.fromEntries(issues)}))
  assert.equal(issues.size,0)
}finally{await app.close()}
