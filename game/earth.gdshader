shader_type canvas_item;
render_mode unshaded;
uniform sampler2D atlas : source_color,filter_linear_mipmap,repeat_enable;
uniform sampler2D land : filter_linear_mipmap,repeat_enable;
uniform sampler2D heightmap : filter_linear_mipmap,repeat_enable;
uniform sampler2D rivers : filter_linear,repeat_enable;
uniform sampler2D weather : filter_linear_mipmap,repeat_enable;
uniform vec2 aim;
uniform float radius;
uniform vec2 center;
uniform float sun;
uniform bool hydro;
uniform bool sky;
float height_at(vec2 p){return textureLod(heightmap,p,clamp(log2(660./radius),0.,3.)).r-0.502;}
float clouds(vec2 uv){
 vec2 v=uv*vec2(3.,1.75)+vec2(TIME*.00075,0.);
 float swirl=texture(weather,v*vec2(1.,2.)).r;
 v+=vec2(swirl,texture(weather,v+0.37).r)*.072;
 float n=texture(weather,v).r*.62+texture(weather,v*vec2(3.,6.)).r*.25+texture(weather,v*vec2(12.,19.)).r*.13;
 return smoothstep(.53,.74,n);
}
void fragment(){
 vec2 screen=UV*vec2(1360.,820.);
 vec2 q=(screen-center)/radius;
 q.y=-q.y;
 float r=length(q);
 float z=sqrt(max(.00001,1.-r*r));
 vec3 n=vec3(q,z);
 vec3 sun_dir=normalize(vec3(-.84,.61,sun));
 float light=dot(n,sun_dir);
 float day=smoothstep(-.34,.85,light);
 float space=1.-smoothstep(530.,1760.,radius);
 float ca=cos(aim.y),sa=sin(aim.y);
 float lat=asin(clamp(q.y*ca+z*sa,-1.,1.));
 vec2 p=vec2(.5+(aim.x+atan(q.x,z*ca-q.y*sa))/TAU,.5-lat/PI);
 p.y=clamp(p.y,.00025,.99975);
 vec2 d=vec2(1./4096.,1./2048.);
 float h=height_at(p);
 float dx=height_at(p-d*vec2(1.,0))-height_at(p+d*vec2(1.,0));
 float dy=height_at(p-d*vec2(0.,1.))-height_at(p+d*vec2(0.,1.));
 float shade=clamp(1.+(dx+dy)*1.36,.67,1.28);
 float coast=textureLod(land,p,clamp(log2(1304./radius),0.,4.)).r;
 vec3 base=textureLod(atlas,p,clamp(log2(1304./radius),0.,4.)).rgb;
 float snow=max(smoothstep(.115,.215,h)*smoothstep(.25,.69,abs(lat)),smoothstep(.56,.85,base.b)*smoothstep(.61,1.1,abs(lat)));
 float forest=smoothstep(-.018,.072,base.g-base.r);
 vec3 soil=base*mix(vec3(.62,.51,.33),vec3(.31,.48,.255),forest);
 soil=mix(soil,vec3(.8,.86,.91),snow)*shade;
 float sea=exp(min(0.,h)*9.);
 vec3 water=mix(vec3(.009,.071,.179),vec3(.019,.225,.34),sea);
 water=mix(water,vec3(.008,.037,.08),smoothstep(1.44,1.484,abs(lat)));
 float glint=pow(max(dot(normalize(n),normalize(sun_dir+vec3(0,0,1))),0.),36.);
 water+=vec3(.65,.57,.46)*glint*.28;
 float stream=hydro?texture(rivers,p).r*smoothstep(400.,1650.,radius):0.;
 vec3 col=mix(water,mix(soil,vec3(.022,.165,.246),stream),coast);
 col*=mix(vec3(.23,.33,.45),vec3(1.13,1.02,.88),day);
 float fog=0.;
 if(sky){
  float a=clouds(p);
  float b=clouds(p+vec2(.001,-.002));
  float veil=mix(.18,.66,space)*smoothstep(.02,.24,z)*(1.-smoothstep(.99,1.44,abs(lat)));
  col*=1.-b*veil*.42;
  col=mix(col,mix(vec3(.26,.37,.53),vec3(1.,.96,.87),day)*(.88+.24*(a-b)),a*veil);
  fog=(1.-space)*(1.-smoothstep(.005,.095,abs(h)))*texture(weather,p*14.).r*.078;
 }
 col=mix(col,vec3(.45,.61,.74),fog+.14*space*pow(1.-z,1.25));
 col+=vec3(.12,.30,.53)*pow(1.-z,3.6)+vec3(.46,.66,.8)*pow(1.-z,14.)*(.34+day);
 vec3 bg=vec3(.0015,.004,.011)+vec3(.008,.033,.074)*exp(-abs(r-1.)*4.);
 float stars=fract(sin(dot(floor(screen),vec2(31.23,55.72)))*4258.217);
 bg+=.23*smoothstep(.9992,1.,stars);
 float dist=max(0.,r-1.);
 bg+=(vec3(.034,.18,.45)*exp(-dist*59.)+vec3(.28,.63,1.)*exp(-dist*325.))*(.2+day);
 col=mix(col,bg,smoothstep(-1.,1.,(r-1.)*radius));
 col=mix(col,vec3(.002,.007,.012),(1.-smoothstep(310.,563.,screen.x))*.94);
 COLOR=vec4(col,1.);
}
