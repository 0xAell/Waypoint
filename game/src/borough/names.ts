import {Rng} from '../core/math'
import type {Kind} from './addresses'

// Fictional trade names. The street and the surveyed landmark stay real,
// with no suggestion that a particular business occupies that address.
const words=[
  'Alder','Alma','Amber','Arden','Armory','Arrow','Ashland','Aspen','Aster','Auburn',
  'Barrow','Beacon','Beech','Bay','Benton','Birch','Briar','Bright','Brooke','Bryant',
  'Camber','Carver','Cedar','Cherry','Chestnut','Clay','Cliff','Clover','Cobalt','Cove',
  'Dale','Dover','Drake','East','Elm','Essex','Everard','Fairfield','Farley','Finch',
  'Forest','Ford','Fulton','Garden','Garnet','Glen','Gold','Granite','Gray','Grove',
  'Harbor','Harper','Hart','Hazel','Highland','Hill','Holly','Hopper','Ivy','Jade',
  'Jasper','Juniper','Keene','Kent','King','Lake','Lark','Laurel','Lee','Lenox',
  'Linden','Lodge','Mason','Maple','Marble','Meadow','Mercer','Mill','Moss','Murray',
  'North','Oak','Olive','Opal','Orchard','Pearl','Perry','Pier','Pine','Plum',
  'Porter','Primrose','Quarry','Reed','Riverside','Rose','Rowan','Ruby','Sand','Sawyer',
  'Silk','Silver','Slate','Spring','Spruce','Stone','Summer','Summit','Sunset','Vale',
  'Walnut','Warren','Water','Waverly','West','White','Willow','Winslow','Winter','Wood',
]
const use:Record<Kind,string[]>={
  apartment:['House','Gardens','Court','Hall','Arms','Place','Flats','Studios','Terrace','Heights','Row','Lofts'],
  bakery:['Bakery','Bakes','Loaf','Patisserie'],books:['Books','Editions','Bookshop','Press'],
  cafe:['Coffee','Tea Room','Diner','Cafe'],tailor:['Tailors','Stitch','Cloth','Alterations'],
  music:['Records','Vinyl','Sound'],hotel:['Hotel','Suites','Inn'],gallery:['Gallery','Arts','Studio'],
  workshop:['Cycles','Bicycles','Cycle Works'],market:['Grocery','Market','Foods'],
  florist:['Floral','Flowers','Stems','& Vine'],post:['Print','Parcel Co','Mail'],
}
const favorites=new Map([
  [926,'Golden Hour'],[1117,'Hart Bakery'],[1119,'Hollis Books'],[1280,'Cedar Grocery'],[481,'Alba Cycles'],
])

export function nameLots(){
  const taken=new Set(favorites.values())
  return (id:number,kind:Kind,signature:string)=>{
    const favorite=favorites.get(id)
    if(favorite)return favorite
    if(!taken.has(signature)){taken.add(signature);return signature}
    const endings=use[kind],size=words.length*endings.length
    const seed=new Rng(Math.imul(id+721,710771))
    const start=seed.int(0,size-1)
    for(let i=0;i<size;i++){
      const n=(start+i*73)%size
      const word=words[n%words.length]
      const name=word+' '+endings[Math.floor(n/words.length)]
      if(!taken.has(name)){
        taken.add(name)
        return name
      }
    }
    throw new Error('Name inventory exhausted at '+id)
  }
}
