// Metre-space finishes. Joint widths are filtered in screen pixels so the
// repeating seams do not sparkle at a grazing angle or on a distant phone.
export const materials=`
float hash(vec2 xy){
  vec3 r=fract(xy.xyx*vec3(.1031,.103,.0973));
  r+=dot(r,r.yzx+33.33);
  return fract((r.x+r.y)*r.z);
}
float noise(vec2 uv){
  vec2 k=floor(uv),f=fract(uv);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(k),hash(k+vec2(1,0)),f.x),
             mix(hash(k+vec2(0,1)),hash(k+1.),f.x),f.y);
}
float band(float edge,float width){
  float aa=max(.0012,.63*fwidth(edge));
  return 1.-smoothstep(width-aa,width+aa,abs(edge));
}
float seam(vec2 p,vec2 scale,float mm){
  vec2 cell=fract(p);
  vec2 d=min(cell,1.-cell)*scale;
  vec2 footprint=fwidth(p)*scale;
  vec2 aa=max(vec2(.00031),.55*footprint);
  vec2 line=1.-smoothstep(vec2(mm)-aa,vec2(mm)+aa,d);
  line*=1.-smoothstep(vec2(.0021),.48*scale,footprint);
  return max(line.x,line.y);
}
float fleck(vec2 v,float grit){
  vec2 grid=v*129.;
  vec2 d=fract(grid)-.5;
  float a=hash(floor(grid));
  float c=1.-smoothstep(.024,.072+.326*a,dot(d,d));
  float far=1.-smoothstep(.24,1.29,fwidth(grid.x)+fwidth(grid.y));
  return 1.+(a-.5)*c*far*grit;
}
float grain(vec2 t){
  float a=noise(t*vec2(27.4,1.91));
  float f=noise(t*vec2(71.42,3.11)+a*2.71);
  float vein=noise(t*vec2(326.,7.7)+a*2.+f);
  return .739+.194*a+.213*f+.139*vein;
}
vec3 boards(vec2 t,vec3 tint,bool basket){
  vec2 cell,scale;
  float random;
  if(basket){
    vec2 plane=mat2(.707107,.707107,-.707107,.707107)*t;
    vec2 tile=floor(plane/.534);
    vec2 offset=fract(plane/.534);
    if(mod(tile.x+tile.y,2.)>.5)offset=offset.yx;
    cell=offset*vec2(5.,1.);
    scale=vec2(.1068,.534);
    random=hash(tile+floor(cell)*17.);
    t=cell*scale+random*17.;
  }else{
    scale=vec2(.176,1.782);
    cell=t/scale;
    cell.y+=floor(cell.x)*.374;
    random=hash(floor(cell));
    t.x+=random*.49;
  }
  float join=seam(cell,scale,.00138);
  vec3 timber=tint*mix(vec3(.81,.765,.72),vec3(1.09,1.106,1.12),random);
  return timber*grain(t)*(1.-.67*join);
}
vec3 rug(vec2 v,vec2 reach,vec3 color,float grit,inout float gloss){
  vec2 edge=reach-abs(v);
  float border=min(edge.x,edge.y);
  vec3 wool=finish.w<1.5?vec3(.297,.044,.034):
    finish.w<2.5?vec3(.042,.092,.121):vec3(.043,.072,.069);
  vec3 gold=vec3(.537,.346,.149),bone=vec3(.641,.51,.34);
  float index=finish.w;
  vec2 field=abs(v);
  float x=field.x/1.05;
  float y=abs(fract(field.y/.979+.5)-.5);
  float medallion=x+1.11*y;
  float braid=abs(fract((field.x+field.y)*8.5+.5)-.5);
  float inner=band(border-.147,.008)+band(border-.209,.005);
  float outer=band(border-.036,.009)+band(border-.054,.004);
  float chevron=band(border-.084-.056*braid,.008);
  float drawing=band(medallion-.375,.009)+band(medallion-.121,.016);
  float damask=band(medallion-.284,.012)+band(medallion-.318,.008);
  float thread=sin(v.x*257.)*(1.-smoothstep(.003,.013,fwidth(v.x)));
  vec2 grid=abs(fract(v*vec2(5.9,5.3)+.5)-.5);
  float knot=band(grid.x+grid.y-.351,.056);
  float pattern=index<1.5?.185*knot:index<2.5?drawing+.74*damask:.427*band(medallion-.398,.044);
  vec3 dye=wool*(.75+.162*grit+.11*noise(v*8.))*(1.+.048*thread);
  dye=mix(dye,bone,.69*clamp(outer+inner,0.,1.));
  dye=mix(dye,gold,.8*clamp(chevron+smoothstep(.229,.257,border)*pattern,0.,1.));
  dye*=.63+.37*smoothstep(-.001,.012,border);
  float mask=smoothstep(-.004,.004,border);
  gloss=mix(gloss,.008,mask);
  return mix(color,dye,mask);
}
void flooring(vec2 t,float grit,inout vec3 base,inout float gloss){
  float kind=finish.x;
  vec2 plane=t+vec2(seed*.0267,0.);
  float edge=min(size.x-abs(t.x),min(size.z+t.y,-t.y));
  if(kind<.5||kind>5.5){
    base=boards(plane,base,kind>5.5);
    gloss=.105;
  }else if(kind<1.5){
    float strip=seam(t/1.439,vec2(1.439),.00292);
    base*=fleck(plane,.52)*(.834+.173*noise(plane*3.7)+grit*.068);
    float chips=smoothstep(.661,.938,noise(plane*91.4));
    base=mix(base,vec3(.17,.156,.131),chips*.58);
    base=mix(base,vec3(.394,.23,.067),strip*.74);
    gloss=.138;
  }else if(kind<2.5){
    vec2 tile=.736*vec2(1.);
    vec2 grid=t/tile+vec2(.5,0.);
    float joint=seam(grid,tile,.0019);
    float vein=noise(plane*2.28);
    vec2 a=vec2(dot(plane,vec2(1.,-.523)),dot(plane,vec2(1.,1.14)));
    float trail=abs(noise(a*vec2(4.17,1.61)+1.36*vein+noise(a*13.9)*.274)-.496);
    base*=(.896+.168*hash(floor(grid)))*(.846+.22*vein);
    base*=.74+.26*smoothstep(.002,.044,trail);
    float diamonds=length(abs(fract(grid)-.5)-.5);
    float border=1.-smoothstep(.198,.201,edge);
    float mark=1.-smoothstep(.041,.049,diamonds);
    base=mix(base,vec3(.063,.07,.059),max(border,mark));
    base=mix(base,vec3(.56,.357,.128),clamp(band(edge-.243,.006)+band(edge-.278,.003),0.,1.));
    if(size.y>8.2){
      vec2 d=t+vec2(0.,size.z*.5);
      float r=length(d);
      float spokes=abs(sin(atan(d.x,d.y)*8.));
      float stone=band(r-.371-.59*spokes,.042)+band(r-.242,.034)+band(r-1.168,.082);
      float steps=abs(fract(d.y*.679+.25)-.5);
      float strip=abs(d.x)-2.191;
      float pattern=band(abs(strip)+steps-.191,.026);
      stone=clamp(stone+pattern+band(abs(strip)-.258,.034),0.,1.);
      base=mix(base,vec3(.087,.139,.097),stone);
      float glints=band(r-.166,.015)+band(r-1.33,.016)+band(r-1.029,.014)+band(abs(strip)-.331,.018);
      base=mix(base,vec3(.561,.31,.087),clamp(glints,0.,1.));
    }
    base*=1.-.47*joint;
    gloss=.206;
  }else if(kind<3.5){
    vec2 tile=vec2(.351);
    vec2 grid=mat2(.707107,.707107,-.707107,.707107)*t/tile;
    float joint=seam(grid,tile,.0027);
    float dark=mod(floor(grid.x)+floor(grid.y),2.);
    vec3 ivory=base*(.851+.164*hash(floor(grid)));
    base=mix(ivory,vec3(.064,.085,.075),dark);
    base*=.9+.126*noise(plane*8.21);
    base=mix(base,vec3(.222,.184,.161),joint);
    gloss=.147;
  }else if(kind<4.5){
    vec2 cell=t/1.449;
    float joint=seam(cell,vec2(1.449),.0038);
    float cloud=noise(plane*2.41)+.34*noise(plane*16.4);
    base*=(.667+.316*cloud+.104*hash(floor(cell)))*(1.-.41*joint);
    base*=fleck(plane,.21);
    gloss=.037;
  }else{
    vec2 grid=mat2(.707107,.707107,-.707107,.707107)*t/.119;
    vec2 i=floor(grid);
    float joint=seam(grid,vec2(.119),.00181);
    vec2 k=abs(mod(i,6.)-2.);
    float heart=1.-step(.5,k.x+k.y);
    float petal=1.-step(.5,abs(k.x+k.y-1.));
    vec3 center=vec3(.402,.183,.077);
    base=mix(mix(base,vec3(.06,.181,.154),petal),center,heart);
    base*=(.839+.23*hash(i))*(1.-.47*joint);
    gloss=.129;
  }
  if(finish.w>.5&&size.z>4.63&&size.x>1.581){
    vec2 reach=vec2(min(size.x*.386,1.213),.5*(size.z-2.691));
    vec2 v=t+vec2(0.,.474+reach.y);
    base=rug(v,reach,base,grit,gloss);
  }
}
void wall(vec2 uv,float grit,inout vec3 base,inout float gloss){
  float kind=finish.y;
  if(kind<.5){
    float chalk=noise(uv*3.92)+.316*noise(uv*39.15);
    base*=.929+.099*chalk;
  }else if(kind<2.5){
    bool brick=kind>1.5;
    vec2 scale=brick?vec2(.239,.084):vec2(.216,.112);
    vec2 cell=uv/scale;
    cell.x+=mod(floor(cell.y),2.)*.5;
    float joint=seam(cell,scale,brick?.00471:.001562);
    float variation=hash(floor(cell)+seed);
    if(brick){
      vec3 red=base*mix(vec3(.61,.54,.521),vec3(1.21,1.18,1.079),variation);
      red*=.813+.286*noise(uv*57.14)+.083*grit;
      base=mix(red,vec3(.239,.199,.153),.841*joint);
    }else{
      base*=.913+.124*variation;
      base=mix(base,vec3(.276,.284,.266),.749*joint);
      gloss=.139;
    }
  }else if(kind<3.5){
    vec2 thread=sin(uv*vec2(319.,476.))*(1.-smoothstep(vec2(.003),vec2(.015),fwidth(uv)));
    base*=.923+.043*(thread.x+thread.y)+.143*noise(uv*9.);
  }else if(kind<4.5){
    vec2 tile=vec2(1.38,.673);
    vec2 grid=uv/tile;
    float joint=seam(grid,tile,.00288);
    vec2 tie=(abs(fract(grid)-.5)-vec2(.389,.319))*tile;
    float hole=1.-smoothstep(.012,.023,length(tie));
    base*=fleck(uv,.13)*(.726+.163*hash(floor(grid))+.16*noise(uv*3.81));
    base*=(1.-.37*joint)*(1.-.52*hole);
  }else if(kind<5.5){
    vec2 panel=abs(fract(uv*vec2(6.53,4.74))-.5);
    float stripe=band(panel.x-.338,.016);
    float flower=band(panel.x+panel.y-.281,.018);
    base*=.912+.104*stripe+.051*flower+.058*noise(uv*3.74);
    gloss=.046;
  }else{
    vec2 scale=vec2(.319,1.641);
    float join=seam(uv/scale,scale,.004);
    base*=grain(uv)*(.81+.168*hash(floor(uv/scale)))*(1.-.446*join);
    gloss=.104;
  }
}
`
