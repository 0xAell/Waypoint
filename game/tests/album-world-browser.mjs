// Install at the same duty hook as the music controller so
// real surroundings, controls, collisions and lighting run on every tick.
// A private preview clock supplies the scenery, with no media index.
export async function mountAtlas(page,{angle,route,sky=0,settings={}}){
  await page.locator('#hud .city-start').click()
  return page.evaluate(async ({angle,route,sky,settings})=>{
    const {AlbumWorlds,places}=await import('/src/album/worlds/index.ts')
    const {city:c,draw,run}=window.waypoint
    Object.assign(waypoint.game.profile.settings,settings)
    c.act('choose-'+route)
    c.act('sky-'+sky)
    c.act('tickets')
    c.act('trip-local')
    const random=Math.random
    try{
      Math.random=()=>7.25/2147483646
      if(angle==='right'||angle==='left'){c.act('ride');c.act('ride-'+angle)}
      else c.act('begin')
    }finally{Math.random=random}
    const d=c.duty
    if(!d||c.page!=='driving')throw Error('Ticket failed: '+c.page)
    if((angle==='right'||angle==='left')&&!d.foot.sitting)throw Error('Not seated')
    run(1)
    c.view=angle==='follow'?1:angle==='curb'?2:0
    draw()
    const worlds=new AlbumWorlds(d.district)
    const {elevation}=await import('/src/manhattan/line.ts')
    const {PerspectiveCamera}=await import('/node_modules/three/build/three.module.js')
    const state=window.atlas={worlds,places,frame:null,elevation,PerspectiveCamera}
    d.voyage.performance?.worlds.dispose()
    d.voyage.performance={worlds,get frame(){return state.frame}}
    return places.map(p=>p.number)
  },{angle,route,sky,settings})
}
