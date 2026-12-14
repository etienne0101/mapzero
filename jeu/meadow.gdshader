shader_type spatial;
render_mode cull_back;
uniform vec3 tint : source_color;
varying vec3 ground;
void vertex(){ground=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
float noise2(vec2 p){
 vec3 x=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 x+=dot(x,x.yzx+33.33);
 return fract((x.x+x.y)*x.z);
}
float grain(vec2 p){
 vec2 a=floor(p), b=smoothstep(vec2(0.),vec2(1.),fract(p));
 return mix(mix(noise2(a),noise2(a+vec2(1.,0.)),b.x),mix(noise2(a+vec2(0.,1.)),noise2(a+1.),b.x),b.y);
}
void fragment(){
 vec2 p=ground.xz;
 vec2 edge=abs(fract(p*.2)-.5);
 float grid=smoothstep(.487,.499,max(edge.x,edge.y))*(1.-smoothstep(33.,55.,length(p)));
 float n=grain(p*.095)*.39+grain(p*.52)*.21+grain(p*2.1)*.19+grain(p*7.)*.21;
 ALBEDO=tint*(.48+n)+vec3(.052,.025,.01)*smoothstep(.52,.72,n)+vec3(.074,.067,.032)*grid;
 ROUGHNESS=.95;
}
