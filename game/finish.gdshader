shader_type spatial;
uniform vec3 tint : source_color;
uniform int surface;
varying vec3 world;
varying vec2 roof_uv;
void vertex(){
 world=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 roof_uv=VERTEX.xz*vec2(length(MODEL_MATRIX[0].xyz),length(MODEL_MATRIX[2].xyz));
}
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
void fragment(){
 vec3 c=tint;
 float grit=hash(floor(vec2(world.x+world.z,world.y)*14.));
 if(surface==1){
  vec2 uv=roof_uv*vec2(2.38,3.45);
  float row=fract(uv.x);
  float tile=fract(uv.y);
  float variation=hash(floor(uv));
  float shade=.67+.25*variation+.2*sin(tile*6.283)+.18*row;
  c*=mix(.87,shade*smoothstep(0.,.075,min(row,tile))+.08,.93);
  ROUGHNESS=.76;
 }else if(surface==2){
  float n=hash(floor(world.xz*3.4));
  c=mix(c,vec3(.12,.22,.24),.29+.12*sin(world.y*1.3)+.09*n);
  EMISSION=vec3(.64,.31,.079)*smoothstep(.81,.92,hash(floor(world.xz*.39)))*.6;
  ROUGHNESS=.24;
 }else{
  vec2 uv=vec2(world.x+world.z,world.y)*vec2(1.55,3.1);
  if(surface==3){
   uv.x+=floor(uv.y)*.5;
   float grout=step(.94,max(fract(uv.x),fract(uv.y)));
   c*=.79+.25*hash(floor(uv))-.18*grout;
  }
  c*=.9+.14*grit+.06*sin(world.x*1.3+sin(world.z*3.)+world.y);
  ROUGHNESS=.95;
 }
 ALBEDO=c;
}
