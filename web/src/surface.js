import * as T from 'three'

// rock, ground accent, beach, shallows, offshore, slope threshold,
// patch frequency, underwater vegetation, aeolian ripples, frost line (m).
const palettes={
 limestone:[0xd7d2c6,0x709653,0xedd29d,0x58dfcb,0x12469c,.095,.87,.43,0,2600],
 atlantic:[0x808687,0x72924d,0xe0c599,0x50b1a5,0x174263,.14,.74,.22,0,1800],
 ice:[0xa2afbc,0x819375,0xbdbbb3,0x63949a,0x163554,.20,.82,.08,0,760],
 dunes:[0xc28456,0xe4ac66,0xffda94,0x63bdb8,0x22577c,.14,.54,0,1,4000],
 coral:[0xe2d3ae,0x55883b,0xffedbf,0x7bead2,0x116497,.24,1.15,.48,0,3300],
 inland:[0xa5a7a2,0x719b5b,0xeac78c,0x67aba0,0x315e77,.27,.66,.12,0,2400]
}
const families={
 mediterranean:'limestone',tundra:'ice',alpine:'ice',boreal:'ice',montane:'ice',
 desert:'dunes',coldDesert:'dunes',americanDesert:'dunes',semiarid:'dunes',
 island:'coral',subtropical:'coral',rainforest:'coral',monsoon:'coral',cloudforest:'coral'
}
export function surfaceUniforms(camp,scape){
 const key=/^FR-(22|29|35|56)$/.test(camp.code)?'atlantic':families[scape.id]||'inland'
 const [rock,accent,beach,lagoon,deep,slope,scale,grass,ripple,line]=palettes[key]
 const color=n=>({value:new T.Color(n)})
 return {bedrock:color(rock),scrub:color(accent),sandTone:color(beach),lagoon:color(lagoon),offshore:color(deep),
  geology:{value:new T.Vector4(slope,scale,grass,ripple)},
  heights:{value:new T.Vector2(camp.field.h[camp.site.anchor],Math.min(line,scape.line+250))}}
}

export const surfaceGLSL=`
 uniform vec3 bedrock,scrub,sandTone,lagoon,offshore;
 uniform vec4 geology;
 uniform vec2 heights;
 float fieldNoise(vec2 p){
  vec2 i=floor(p),a=fract(p);
  a=a*a*(3.-2.*a);
  return mix(mix(hashLot(i),hashLot(i+vec2(1,0)),a.x),
             mix(hashLot(i+vec2(0,1)),hashLot(i+1.),a.x),a.y);
 }
 vec3 landscapeColor(vec3 base,vec3 point,vec2 shoreRG,float grain,float lod,float grade){
  vec2 q=point.xz;
  float meters=point.y*12.5+heights.x;
  float patchiness=fieldNoise(q*geology.y*.54);
  float grit=lod>0.?mix(.5,fieldNoise(q*3.7+patchiness),lod):.5;
  float fleck=patchiness-.5+.35*(grit-.5);
  float tide=shoreRG.r+.05*fleck;
  float aa=min(.15,.55*fwidth(tide));
  float exposure=grade+.078*fleck+.06*smoothstep(heights.y-500.,heights.y,meters);
  float cliff=smoothstep(geology.x*.82,geology.x*2.05,exposure);
  float layer=meters*.54+q.x*.21+fleck*.82;
  float fade=1.-smoothstep(.12,.55,fwidth(layer));
  float seam=1.-smoothstep(.018,.10,abs(fract(layer)-.5));
  float cracks=(1.-smoothstep(.005,.036,abs(grit-.42)))*smoothstep(.32,.72,patchiness);
  vec3 stone=bedrock*(.94+.18*fleck+.14*grain-.15*seam*fade-.14*cracks*lod);
  vec3 soil=mix(base,scrub,.43*smoothstep(-.25,.33,fleck));
  soil*=1.+.21*fleck+lod*(.09*grain+.105*(grit-.5));
  if(geology.w>0. && lod>0.)soil*=1.+.047*sin(dot(q,vec2(13.,26.))+patchiness*9.)*lod;
  vec3 sand=sandTone*(.92+.2*fleck+.13*grain);
  // Flat banks carry a long apron of sand. On a headland it shrinks
  // to a narrow wet line, exposing stratified stone above the water.
  float beach=smoothstep(.04,.34,tide)*(1.-smoothstep(.085,.33,exposure));
  sand*=1.-.18*smoothstep(.31,.49,tide);
  soil=mix(soil,sand,beach);
  soil=mix(soil,stone,cliff*(1.-beach)*.94);
  // Slivers of gravel set into the slope. Vary the centre and axes in
  // each patch, shading the lower edge without adding geometry.
  if(lod>0.&&tide<.52){
   vec2 st=q*vec2(11.,14.)+vec2(grit,patchiness);
   float r=hashLot(floor(st));
   vec2 v=fract(st)-.28-.44*fract(vec2(37.2,71.3)*r);
   v.x+=v.y*(r-.5);
   float gritZone=smoothstep(.34,.70,grit+.17*cliff+.13*beach);
   float pebble=1.-smoothstep(.08,.245,length(v*vec2(.88,1.27)));
   float pick=smoothstep(.94,1.,r+.095*gritZone);
   vec3 chip=mix(soil,bedrock,.36+.45*cliff)*(.71+.11*r-2.2*v.y);
   soil=mix(soil,chip,lod*pebble*pick*.77*smoothstep(.14,.76,gritZone+cliff));
  }
  soil=mix(soil,vec3(.8,.88,.94),.82*smoothstep(heights.y-130.,heights.y+120.,meters+fleck*120.));
  if(tide>.27){
   float sea=smoothstep(.12,.48,shoreRG.g);
   float depth=clamp((shoreRG.g*255.-128.)/127.,0.,1.);
   float d=clamp(depth+.082*fleck,0.,1.);
   float meadow=smoothstep(.1,.3,d)*(1.-smoothstep(.45,.75,d))*smoothstep(.01,.29,fleck);
   vec3 blue=mix(lagoon,offshore,smoothstep(.015,.86,d));
   blue=mix(blue,vec3(.018,.14,.086),geology.z*meadow);
   // Simulate light transmitted from sand without a second transparent surface.
   blue=mix(blue,sand,.30*(1.-smoothstep(.0,.23,d)));
   vec3 channel=mix(vec3(.168,.459,.405),seaColor,smoothstep(.45,.94,tide));
   soil=mix(soil,mix(channel,blue,sea),smoothstep(.45-aa,.53+aa,tide));
  }
  return soil;
 }
`
