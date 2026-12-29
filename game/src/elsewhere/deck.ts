import {seaLevel} from './water'

// The plank direction, edge bands, curb and rail are all registered to
// the surveyed street. On the vertical panels the same coordinate system
// marks the corrosion under each joint and the moving wet edge.
export const boardwalk=/*glsl*/`
  if(side>.5){
    if(cameraPosition.y<${seaLevel}&&asphalt.y<${seaLevel})discard;
    float aboveSea=wall.y-${seaLevel};
    if(aboveSea<3.41)aboveSea-=swell(asphalt.xz).x;
    vec2 mark=vec2(wall.x,wall.y-${seaLevel});
    vec4 patchwork=texture2D(field,mark*.0123);
    vec4 stains=texture2D(field,mark*vec2(.314,.043)+.283*patchwork.xy);
    vec4 slag=texture2D(field,mark*vec2(.491,.331));
    float fleck=.32*slag.g+.28*stains.b+.21*slag.r+.19*aggregate.a;
    float scale=.31*stains.x+.29*stains.y+.24*slag.r+.16*smear.z;
    float seam=periodic(mark.y,2.37);
    float spine=periodic(mark.x,4.761);
    float rib=stripe(spine,.106,px);
    float lintel=stripe(seam,.11,px);
    float run=mod(-mark.y,2.37);
    float saltBleed=.133*patchwork.y+.17*patchwork.r-.154;
    float oxidation=smoothstep(.527,.789,scale+.174*lintel+.114*rib+saltBleed-.096*run);
    float clipRing=stripe(length(vec2(spine-.057,periodic(mark.y,.411))),.029,px)*(1.-smoothstep(.039,.079,px));
    float lichen=smoothstep(.261,.791,.537*stains.g+.283*smear.r+.18*slag.r);
    vec3 steel=vec3(.064,.127,.143)*(.43+1.13*scale+.361*fleck);
    vec3 concrete=mix(vec3(.154,.189,.189),vec3(.259,.371,.374),fleck);
    concrete*=.72+.417*stains.x+.161*smear.y+.139*grit;
    float paint=smoothstep(.324,.519,spot+.096*scale+.09*stains.z);
    vec3 panels=mix(concrete,steel,paint*.73);
    panels=mix(panels,steel*.61,max(rib,lintel));
    vec3 rust=mix(vec3(.117,.049,.041),vec3(.379,.119,.067),grit);
    panels=mix(panels,rust,oxidation);
    panels+=vec3(.234,.219,.173)*clipRing;
    float low=1.-smoothstep(.317,1.83,aboveSea-.461*stains.r);
    float foam=stripe(aboveSea-.161*slag.r,.129+.297*fleck,px);
    tone=mix(panels,vec3(.013,.041,.05)+vec3(.071,.174,.131)*lichen,low);
    tone+=foam*vec3(.167,.243,.213)*(.267+.947*fleck);
    joint=joints(mark,vec2(4.761,2.37),.0,.031);
    pebbles=.647+.681*grit;
    spec=.847-.46*low;
    spill=low*foam*(.041+.231*slag.g);
  }else{
    vec2 plank=slab;
    plank.x+=mod(floor(slab.y/.217),3.)*(1.844/3.);
    float hair=periodic(slab.y,.217);
    float cut=periodic(plank.x,1.844);
    float grain=texture2D(field,slab*vec2(.047,.47)).g;
    float thread=sin(682.*slab.y+grain*7.14+smear.y*5.24);
    float fine=1.-smoothstep(.003,.01,px);
    vec2 cell=floor(plank/vec2(1.844,.217));
    float age=fract(dot(cell,vec2(.19147,.69511)));
    float fibre=.731+.171*age+.177*grain+.197*spot+.133*thread*fine;
    float screw=stripe(length(vec2(hair-.053,cut-.057)),.011,px)*(1.-smoothstep(.017,.053,px));
    vec3 wood=mix(vec3(.193,.083,.039),vec3(.387,.247,.146),.627*age+.373*grain);
    wood*=fibre;
    wood=mix(wood,vec3(.077,.092,.094),screw);
    vec3 iron=vec3(.068,.122,.139)*(.71+.239*spot+.27*grit);
    float curbLip=stripe(curb-.627,.339,px);
    float sleeve=stripe(curb-5.729,.23,px);
    float lamp=stripe(curb-5.511,.019,px);
    float glow=stripe(periodic(pos.y,1.39),.213,px);
    float groove=periodic(curb+.47*slab.y,.337);
    float grip=stripe(groove,.079,px)*(1.-smoothstep(.057,.236,px));
    float dots=length(vec2(periodic(curb-.627,.129),periodic(pos.y,.128)));
    float studs=stripe(dots,.026,px)*(1.-smoothstep(.031,.128,px));
    vec3 bronze=vec3(.709,.343,.087)*(.827+.437*grit);
    vec3 edgePlate=mix(iron,bronze,.34+.53*grip);
    vec3 tactile=bronze*(.573+.641*studs+.097*grain);
    vec3 flooring=mix(wood,iron,smoothstep(5.84,6.07,curb));
    tone=mix(flooring,edgePlate,sleeve);
    tone=mix(tone,tactile,curbLip);
    spill=lamp*glow*.319;
    joint=(1.-smoothstep(.005,.005+px,min(cut,hair)))*(1.-smoothstep(.005,.051,px));
    joint*=1.-.79*max(sleeve,curbLip);
    pebbles=.841+.317*grit;
    drenched=.63+.263*storm;
  }
`
