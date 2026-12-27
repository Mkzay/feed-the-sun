/**
 * One shader draws every place. It takes a flat woodcut and makes it a place you can stand in:
 * gem-light around each hero, flickering lanterns, drifting silt, the dark coming in, and an ink wipe between places.
 */
export const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;

export const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D art;
uniform vec2 res;        // screen, pixels
uniform vec4 view;       // world centre x,y and visible world width,height (art is 0..1, y down)
uniform vec2 lean;       // parallax, from pointer, stick or slow drift
uniform float t, dark, warm, ink, sea, silt, embers, flash, bright;
uniform sampler2D foe;    // whoever is standing in front of you
uniform vec4 fr;         // where they stand on screen: left, top, width, height (0..1, y down)
uniform vec4 fs;         // how much they are here, blow (above 0 they are hit, below 0 you are), falling apart, lunge
uniform vec4 sun;        // where the sun hangs in the picture, how strong it burns, flare
uniform vec4 lamp[4];    // x, y, radius, strength (world units, corrected for 16:9)
uniform sampler2D shore;  // wide maps only: red is land, green never floods, blue is how far a spot is from the sea
uniform vec4 pool;       // where the picture shows open water, to repeat past its edges: left, top, width, height
uniform vec3 glow;       // the rings from above: their centre, and how far the light reaches (0: not that picture)
uniform vec2 carved;     // above 0: art is a finished picture of a carved board, and this is how bright it is, then how hard it shakes
uniform float sky;       // 1 when there is sky, not sea, above the picture
uniform vec2 wide;       // how many times bigger than a normal picture (0: not a wide map), and how far the dark has crept in (0 to 1.2)
const vec3 INK=vec3(.0196), SEAG=vec3(.255,.349,.325), BONE=vec3(.886,.851,.749), AMBER=vec3(.988,.72,.36);
// Whole-number noise: a fractional one tears along straight lines on some graphics cards.
float h(vec2 p){ uvec2 q=uvec2(ivec2(floor(p))); q=q*1664525u+1013904223u; q.x+=q.y*1664525u; q.y+=q.x*1664525u; q^=q>>16u; q.x+=q.y*1664525u; q.y+=q.x*1664525u; q^=q>>16u; return float(q.x&0xffffffu)/16777215.; }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
float rim(vec2 w){ vec2 e=smoothstep(vec2(-.012),vec2(.035),w)*smoothstep(vec2(-.012),vec2(.035),1.-w); return e.x*e.y; }
// Past the edge of a wide map the sea goes on for ever: a patch of its own water, mirrored.
vec3 deep(vec2 w){ vec2 m=abs(mod(w/(pool.zw*1.15),2.)-1.); return texture(art,pool.xy+m*pool.zw).rgb; }
vec3 tex(vec2 w){ if(wide.x>0.) return mix(mix(deep(w),INK,sky*step(w.y,.3)),texture(art,clamp(w,.002,.998)).rgb,rim(w)); return mix(INK,texture(art,clamp(w,.002,.998)).rgb,rim(w)); }
void main(){
  vec2 s=vec2(v.x,1.-v.y); vec3 c; float hi, fl=.93+.07*sin(t*7.3+sin(t*3.1)*2.)+.05*(n(vec2(t*4.,3.))-.5);
  if(carved.x>0.){ vec2 j=vec2(sin(t*71.),cos(t*93.))*carved.y; c=texture(art,clamp(v+j,0.,1.)).rgb; hi=max(c.r,max(c.g,c.b)); c*=bright*carved.x; }
  else {
  vec2 w=view.xy+(s-.5)*view.zw;
  w+=lean*(w.y-.45)*.045;                      // nearer things (lower on the picture) move more
  float waveLine=1.-sea+.011*sin(w.x*21.+t*.9)+.007*sin(w.x*47.-t*1.4)+.012*(n(vec2(w.x*9.,t*.5))-.5);
  float under=step(waveLine,w.y)*step(.0005,sea);
  vec2 q=w;
  if(under>.5){ q.y=waveLine-(w.y-waveLine)*.9; q.x+=.012*sin(w.y*90.+t*2.)*(.4+w.y-waveLine); }
  float big=max(1.,wide.x), water=0., dry=1., far0=1.; vec2 z=w*big;
  if(wide.x>0.){
    vec4 m=mix(vec4(0.),texture(shore,clamp(w,.002,.998)),rim(w)); water=1.-smoothstep(.25,.75,m.r); dry=1.-water;
    vec2 roll=vec2(sin(w.y*150.+t*.7)+.6*sin(w.y*63.-t*.5+w.x*40.),.7*sin(w.x*95.+t*.9)+.5*sin(w.x*41.-t*.6));
    // the dark creeping over the land, from the shore inwards
    float edge=wide.y*1.02+.10*(fbm(vec2(w.x*22.,w.y*36.)+t*.10)-.5)*step(.001,wide.y)+.012*sin(t*.9+w.x*50.)*step(.001,wide.y)-m.b-m.g*3.; far0=wide.y>0.?edge:-1.; if(far0>0.&&dry>.5) q+=roll*.0011;
  } else far0=-1.;
  c=tex(q);
  if(wide.x>0.){
    // outside the walls and down in the dry canals lies darkness, not water: a slow shadow drifts there, with no waves and no shine
    float swell=fbm(z*vec2(1.7,3.1)+vec2(t*.05,-t*.035)); c=mix(c,c*(.55+.75*swell),water);
    // the dark, coming in over the shore: black, slow, with a ragged edge and a thin line of ash where it meets the ground
    float smoke=fbm(z*vec2(2.6,4.4)+vec2(-t*.05,t*.07)); vec3 night=vec3(.012,.020,.022)+vec3(.050,.082,.080)*smoothstep(.52,.80,smoke);
    c=mix(c,night,water*smoothstep(0.,.30,wide.y)*.92);
    if(far0>0.){ float d0=smoothstep(0.,.055,far0+.030*(smoke-.45)); c=mix(c,mix(c*vec3(.22,.28,.28),night,d0),dry); float ash=(1.-smoothstep(.003,.012,abs(far0+.012*n(z*40.)-.010)))*dry; c=mix(c,vec3(.56,.60,.55),ash*.30); }
  }
  hi=max(c.r,max(c.g,c.b));
  float gold=smoothstep(.12,.36,c.r-c.b)*smoothstep(.06,.18,c.g-c.b)*smoothstep(.45,.8,c.g/max(c.r,.01)*1.25);
  // the sun decides how far its light reaches: a weak one leaves the outer city as cold ash
  vec2 sd=(q-sun.xy)*vec2(1.778,1.); float far=length(sd), reach=sun.z*1.3, keep=smoothstep(reach+.02,reach*.5-.02,far);
  c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.30,.36,.37),gold*(1.-keep)); c*=mix(.42,1.,max(keep,min(1.,sun.z))); gold*=keep; c*=mix(vec3(1.),mix(vec3(.62,.34,.24),vec3(1.),smoothstep(.0,.8,sun.z)),gold);
  // the rings from above: past the light everything the picture shows lit turns to cold ash, with a ragged edge that keeps moving
  if(glow.z>0.){ vec2 g=(q-glow.xy)*vec2(1.778,1.058), up=(q-vec2(glow.x,glow.y-.149))*vec2(1.778,1.); float r=length(g), rag=.034*(n(g/max(r,.001)*7.+vec2(t*.22,-t*.17))-.45), in1=1.-smoothstep(glow.z-.004,glow.z+.010,r+rag); in1=max(in1,1.-smoothstep(.016,.034+.10*glow.z,length(up))); in1=max(in1,smoothstep(.286,.300,r)); c=mix(vec3(min(.5,dot(c,vec3(.3,.5,.2))))*vec3(.17,.235,.24),c,in1); gold*=in1; keep=min(keep,in1); }
  // light: the place itself is dim, people carry the light
  float L=1.-dark*mix(1.,.55,water);
  for(int i=0;i<4;i++){ vec2 d=(q-lamp[i].xy)*vec2(1.778,1.); float r=lamp[i].z; L+=lamp[i].w*exp(-dot(d,d)/(r*r))*(.94+.06*sin(t*(5.+float(i))+float(i)*2.)); }
  L=min(L,1.35);
  vec3 lit=c*mix(L,max(L,1.),gold*.85);
  float glowN=.8+.35*n(vec2(q.x*13.*big+t*.35,q.y*13.*big-t*.8)); glowN*=wide.x>0.?.75+.5*n(vec2(floor(q.x*90.),floor(q.y*60.))+vec2(t*2.3,0.)):1.;
  lit+=c*gold*(.35*glowN*fl)*warm;
  vec3 halo=textureLod(art,clamp(q,.01,.99),5.).rgb; float hg=smoothstep(.08,.34,halo.r-halo.b)*smoothstep(.03,.14,halo.g-halo.b);
  float in0=rim(q)*mix(.12,1.,keep); lit+=halo*vec3(1.,.72,.4)*hg*.55*warm*fl*in0;
  vec3 halo2=textureLod(art,clamp(q,.02,.98),6.5).rgb;
  lit+=halo2*vec3(1.,.7,.38)*smoothstep(.06,.24,halo2.r-halo2.b)*smoothstep(.02,.1,halo2.g-halo2.b)*.3*warm*in0;
  if(sun.w>0.){ lit+=AMBER*sun.w*(.55*exp(-far*far*9.)+.5*exp(-pow((far-(1.-sun.w)*1.5)*7.,2.))*(.3+hi)); lit+=c*gold*sun.w; }
  for(int i=0;i<4;i++){ vec2 d=(q-lamp[i].xy)*vec2(1.778,1.); lit+=AMBER*lamp[i].w*.10*exp(-dot(d,d)/(lamp[i].z*lamp[i].z*.22)); }
  c=lit*bright; c=mix(c,vec3(.988,.863,.671),smoothstep(.85,1.3,max(c.r,max(c.g,c.b)))*.8); // the hottest light is gem-white, never paper white
  // silt drifting through the ruins
  float m=fbm(vec2(z.x*3.2+t*.035,z.y*5.+t*.012)); c=mix(c,SEAG*.42,silt*smoothstep(.45,.85,m)*.55);
  // embers
  if(embers>0.) for(int i=0;i<3;i++){ float k=9.+float(i)*6.; vec2 g=vec2(z.x*1.778*k,z.y*k+t*(.35+.18*float(i))); vec2 id=floor(g),f=fract(g)-.5; float a=h(id+float(i)*17.); vec2 off=vec2(a-.5,h(id+3.)-.5)*.7; off.x+=.12*sin(t*1.4+a*20.); float b=(1.-smoothstep(0.,.055,length(f-off)))*step(.72,a); c+=AMBER*b*embers*(.5+.5*sin(t*3.+a*40.)); }
  // the sea: black water cut with bone lines
  if(under>.5){
    float dpt=w.y-waveLine; c*=vec3(.30,.40,.38)*(1.-smoothstep(0.,.5,dpt)*.8);
    float ln=sin((w.y*1.+.010*sin(w.x*26.+t*1.1)+.008*n(vec2(w.x*18.,t*.4)))*330.*(1.-dpt*.5)-t*1.2);
    float cut=smoothstep(.86,.97,ln)*step(.45,n(vec2(w.x*22.+t*.4,w.y*60.)))*(1.-smoothstep(.0,.35,dpt));
    c=mix(c,SEAG*1.25,cut*.75);
  }
  float edge=abs(w.y-waveLine)*step(.0005,sea);
  if(sea>.0005){ float foam=1.-smoothstep(.003,.0075,edge+.004*n(vec2(w.x*60.,t))); c=mix(c,BONE,foam*.92); float foam2=(1.-smoothstep(.001,.004,abs(w.y-waveLine-.018-.004*sin(w.x*33.+t))))*step(.4,n(vec2(w.x*30.-t*.3,2.))); c=mix(c,BONE,foam2*.6); }
  }
  // someone in front of you, standing in the same light and fog as the place
  if(fs.x>0.){
    float asp=res.x/res.y, here=fs.x, br=sin(t*1.25), hit=max(fs.y,0.), hurt=max(-fs.y,0.);
    vec2 mid=fr.xy+fr.zw*vec2(.5,.45), away=(s-mid)*vec2(asp,1.)/fr.w;
    vec2 u=(s-fr.xy)/fr.zw; u=(u-vec2(.5,.7))/(1.+.2*fs.w)+vec2(.5,.7); u.y+=(1.-here)*.07;
    u.y=(u.y-1.)*(1.-.011*br)+1.; u.x+=.0055*sin(t*1.05+u.y*4.2)*(1.-u.y)+.0045*sin(t*1.9+u.y*13.)*smoothstep(.45,1.,u.y);
    // falling apart: strips of the print slide away, like the ink wipe
    float strip=floor(u.y*30.+.8*n(vec2(u.x*5.,u.y*9.))), r0=h(vec2(strip,7.)), gone=fs.z;
    u.x+=(r0-.5)*gone*gone*1.5; float stay=step(gone*1.25,.18+r0*.62+.3*n(vec2(u.x*7.,strip*3.)));
    float inn=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.), show=smoothstep(0.,.14,here*1.2-fbm(u*vec2(5.,7.))*.95)*stay*inn;
    vec3 f=texture(foe,clamp(u,0.,1.)).rgb; vec3 soft=textureLod(foe,clamp(u,.02,.98),4.6).rgb; float body=smoothstep(.02,.085,max(soft.g,soft.b))*show;
    c*=mix(1.,.40,here);
    float fog=fbm(vec2(s.x*asp*2.6+t*.05,s.y*3.6-t*.02)), ring=exp(-dot(away,away)*4.6);
    c+=SEAG*ring*(.16+.62*fog)*here*(1.-gone*.6);
    c=mix(c,INK*.6,body*.93);
    float up=smoothstep(.35,1.05,u.y); f*=1.04+vec3(.42,.20,.02)*up*fl; f=mix(f,BONE*(.25+1.1*max(f.r,f.g)),hit*hit*.85);
    c=max(c,f*show);
    c=mix(c,SEAG*.5,smoothstep(.5,.9,fbm(vec2(s.x*asp*3.4-t*.07,s.y*7.+3.)))*smoothstep(.72,1.02,(s.y-fr.y)/fr.w)*ring*.75*here);
    if(hit>0.||hurt>0.){
      float k=max(hit,hurt), age=1.-k; vec2 a=away; a=mat2(.82,-.57,.57,.82)*(hurt>0.?vec2(-a.x,a.y):a);
      float len=(hurt>0.?1.5:.72), body2=max(0.,1.-abs(a.x)/len), thick=(hurt>0.?.020:.032)*pow(body2,.7)*smoothstep(0.,.55,k)*(.75+.5*n(vec2(a.x*26.,3.)));
      float cut=smoothstep(thick,thick*.6,abs(a.y+.03*sin(a.x*3.)))*step(.001,thick);
      if(hurt>0.) for(int i=-1;i<2;i+=2){ cut=max(cut,smoothstep(thick*.7,thick*.4,abs(a.y+float(i)*.12+.03*sin(a.x*3.))));}
      c=mix(c,hurt>0.?vec3(.72,.23,.16):BONE*1.08,cut);
      if(hit>0.) for(int i=0;i<18;i++){ float g=float(i), an=h(vec2(g,2.))*6.283, sp=.25+.75*h(vec2(g,5.)); vec2 at=vec2(cos(an),sin(an)*.8-.25)*sp*(1.-pow(k,2.2))+vec2(0.,.75*age*age); vec2 d=away-at; float ro=an+age*9.*(h(vec2(g,9.))-.5); d=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*d; vec2 z=vec2(.030,.010)*(.5+h(vec2(g,4.)))*smoothstep(0.,.3,k); if(abs(d.x)+abs(d.y)*.6<z.x&&abs(d.y)<z.y) c=mix(BONE,SEAG*1.4,step(.6,h(vec2(g,6.)))); }
    }
  }
  // print texture and a soft dark frame
  float gr=n(s*res*.55)-.5; c+=gr*.035*(.4+hi);
  vec2 vg=(s-.5); c*=1.-smoothstep(.32,.95,dot(vg,vg)*2.)*.75;
  c+=flash*vec3(.8,.2,.12)*(.25+dot(vg,vg));
  // ink wipe, like carving in reverse
  if(ink>0.){ float a=fbm(s*vec2(res.x/res.y,1.)*5.)*.75+.25*(.5+.5*sin((s.y*1.4+s.x*.35)*70.+fbm(s*9.)*7.)); float g=smoothstep(ink*1.25-.06,ink*1.25,a+.02); float rim=(1.-smoothstep(0.,.022,abs(a-ink*1.25-.012)))*step(.02,ink)*step(ink,.98); c=mix(INK,mix(c,BONE,rim*.75),g); if(ink>=.995) c=INK; }
  o=vec4(max(c,INK*.6),1.);
}`;
