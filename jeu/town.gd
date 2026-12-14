extends Node3D
var game
var data
var cam=Camera3D.new()
var pivot=Vector3.ZERO
var angle=.66
var overview=false
var source="Terrain d’atelier simplifié"
var terrain={}
var cells={}
var history=[]
var terraces=0
var groups={}
var meshes={}
var blocks=Node3D.new()
var ghost=MeshInstance3D.new()
var ghosts=[]
var turned=false
var drag=false
var moved=0.
var dry=false
var layout
var stairs={}
var silhouette={}
const SIZE=5.
const HALF=10
const dirs=[Vector2i.RIGHT,Vector2i.DOWN,Vector2i.LEFT,Vector2i.UP]

func start(owner_game,book):
 game=owner_game
 data=book
 cells=data.cells
 dry=abs(data.y)<34
 var env=Environment.new()
 env.background_mode=Environment.BG_COLOR
 env.background_color=Color("9ab0b0")
 env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
 env.ambient_light_color=Color("c0d4ed")
 env.ambient_light_energy=.44
 env.fog_enabled=true
 env.fog_mode=Environment.FOG_MODE_DEPTH
 env.fog_depth_begin=97
 env.fog_depth_end=166
 env.fog_density=.55
 env.fog_light_color=Color("e2dfcb")
 cam.environment=env
 cam.projection=Camera3D.PROJECTION_ORTHOGONAL
 cam.size=41
 cam.far=180
 add_child(cam)
 place_camera()
 var light=DirectionalLight3D.new()
 light.rotation_degrees=Vector3(-37,-58,0)
 light.light_color=Color("fff0d8")
 light.light_energy=1.02
 light.shadow_enabled=true
 light.directional_shadow_max_distance=175
 light.directional_shadow_mode=DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
 light.shadow_bias=.025
 add_child(light)
 var t=Vector2((data.x+180)/360.,(1-asinh(tan(deg_to_rad(data.y)))/PI)*.5)*4096
 for key in ["2165-1471","2165-1472","1210-1465","2403-1689"]:
  var a=key.split("-")
  var id=Vector2i(int(a[0]),int(a[1]))
  if (Vector2(id)-t).length()<2:terrain[id]=Image.load_from_file("res://atlas/"+key+".png")
 # Only use a DEM when the entire playable area is covered.
 var margin=Vector2.ONE*130./(40075017.*cos(deg_to_rad(data.y))/4096.)
 for d in [Vector2.ONE,Vector2(-1,1),Vector2(1,-1),-Vector2.ONE]:
  if not terrain.has(Vector2i(t+d*margin)):terrain.clear()
 var scale=40075017.*cos(deg_to_rad(data.y))/1048576.
 for x in range(-24,25):
  for z in range(-24,25):
   var p=Vector2i(x,z)
   var v=t*256+Vector2(p)*SIZE/scale-Vector2(.5,.5)
   var base=Vector2i(v)
   var frac=v-Vector2(base)
   var h=0.
   for i in 2:
    for j in 2:
     var px=base+Vector2i(i,j)
     var tile=px/256
     if not terrain.has(tile):continue
     source="Relief local Mapzen · terrain aménagé"
     var c=terrain[tile].get_pixelv(px%256)
     h+=(c.r8*256+c.g8+c.b8/256.-32768)*(frac.x if i else 1-frac.x)*(frac.y if j else 1-frac.y)
   elevations[p]=h
 var rng=RandomNumberGenerator.new()
 rng.seed=hash(Vector2(data.x,data.y))
 for x in range(-21,22):
  for z in range(-21,22):
   var p=Vector2i(x,z)
   var o=origin(p)
   var inner=abs(x)<=HALF and abs(z)<=HALF
   var tint=Color("a59a60") if dry else Color("627644")
   var sz=5.0
   cube(o-Vector3.UP*3,Vector3(sz,6,sz),tint,Basis.IDENTITY,"meadow")
   if not inner and rng.randf()<(.15 if dry else .45):tree(o,rng.randf_range(.75,1.55))
 bake(self)
 add_child(blocks)
 ghost.mesh=BoxMesh.new()
 ghost.mesh.size=Vector3(4.96,.13,4.96)
 var m=StandardMaterial3D.new()
 m.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
 m.albedo_color=Color(1,.8,.33,.62)
 ghost.material_override=m
 add_child(ghost)
 ghosts.append(ghost)
 for i in 8:
  var copy=ghost.duplicate()
  add_child(copy)
  ghosts.append(copy)
 hide_preview()
 redraw()

var elevations={}
func origin(p):
 return Vector3(p.x*SIZE,clamp(elevations.get(p,0.)-elevations[Vector2i.ZERO],-10.,10.),p.y*SIZE)

func place_camera():
 cam.position=pivot+Vector3(sin(angle),2.7 if overview else .80,cos(angle)).normalized()*90
 cam.look_at(pivot)

func pick(pos):
 var ray=cam.project_ray_origin(pos)
 var dir=cam.project_ray_normal(pos)
 var best=null
 var near=INF
 for x in range(-HALF,HALF+1):
  for z in range(-HALF,HALF+1):
   var p=Vector2i(x,z)
   var o=origin(p)
   var top=silhouette.get(p,height(p))
   var hit=AABB(o-Vector3(2.5,.1,2.5),Vector3(5,top+.12,5)).intersects_ray(ray,dir)
   if hit!=null and hit.distance_squared_to(ray)<near:
    best=p
    near=hit.distance_squared_to(ray)
 return best

func handle(e):
 if e is InputEventKey and e.pressed:
  if e.keycode==KEY_R:
   turned=not turned
   show_preview(pick(get_viewport().get_mouse_position()))
   return
  if e.keycode==KEY_V:overview=not overview;place_camera();return
  if game.preview and e.keycode==KEY_ESCAPE:game.exit_plan(false);return
  if game.preview and e.keycode in [KEY_LEFT,KEY_RIGHT]:game.show_plan(1 if e.keycode==KEY_RIGHT else -1);return
  if e.keycode==KEY_ESCAPE:game.leave();return
  if e.keycode in [KEY_Q,KEY_E]:
   angle+=PI/4 if e.keycode==KEY_Q else -PI/4
   place_camera()
 if e is InputEventMagnifyGesture:cam.size=clamp(cam.size/e.factor,17,77)
 if e is InputEventPanGesture:cam.size=clamp(cam.size+e.delta.y,17,77)
 if e is InputEventMouseButton:
  if e.button_index in [4,5] and e.pressed:cam.size=clamp(cam.size*(.9 if e.button_index==4 else 1.11),17,77)
  if e.button_index in [1,2]:
   if not e.pressed and drag and moved<6:
    var p=pick(e.position)
    if p!=null:paint(p,game.mode if e.button_index==1 else "Retirer")
   drag=e.pressed
   moved=0
 if e is InputEventMouseMotion:
  if drag and e.button_mask:
   moved+=e.relative.length()
   pivot-=(cam.basis.x*e.relative.x+Vector3(-sin(angle),0,-cos(angle))*e.relative.y*1.45)*cam.size/820.
   pivot=pivot.clamp(Vector3(-50,0,-50),Vector3(50,0,50))
   place_camera()
 if e is InputEventMouse:
  var p=pick(e.position)
  show_preview(p)

func footprint(p):
 var r=[]
 match game.brush:
  0:return [p]
  1:
   for i in range(-1,3):r.append(p+(Vector2i.DOWN if turned else Vector2i.RIGHT)*i)
  _:
   var start=0 if game.brush==2 else -1
   for i in range(start,2):
    for j in range(start,2):
     if game.brush!=4 or i!=0 or j!=0:r.append(p+Vector2i(i,j))
 for q in r:
  if max(abs(q.x),abs(q.y))>HALF:return []
 return r

func hide_preview():
 for g in ghosts:g.visible=false

func show_preview(p):
 hide_preview()
 if p==null:return
 var batch=footprint(p)
 for i in batch.size():
  var q=batch[i]
  ghosts[i].visible=true
  ghosts[i].position=origin(q)+Vector3.UP*(silhouette.get(q,height(q))+.14)

func paint(p,k):
 if game.brush==0:
  edit(p,k)
  show_preview(p)
  return
 var patch=footprint(p)
 if patch.is_empty():
  game.tip.text="Place tout le motif dans la zone de construction."
  return
 history.append(["restore",cells.duplicate(true)])
 if history.size()>100:history.pop_front()
 for q in patch:edit(q,k,true)
 redraw()
 show_preview(p)
 game.save()

func cell(p):
 return cells.get(str(p),{"kind":"","n":0})

func height(p):
 return cell(p).n*3.4

func edit(p,k,batch=false):
 var v=cell(p)
 var key=str(p)
 if k=="Retirer" and not cells.has(key):return
 if k!="Retirer" and v.n>=6:return
 if not batch:history.append([key,v.duplicate()])
 if history.size()>100:history.pop_front()
 if k=="Retirer":
  if v.n>1:v.n-=1
  else:cells.erase(key)
 elif k in ["Chemin","Mur","Jardin"]:cells[key]={"kind":k,"n":0}
 else:cells[key]={"kind":k,"n":v.n+1 if v.kind==k else 1}
 if batch:return
 redraw()
 game.save()

func undo():
 if history.is_empty():return
 var action=history.pop_back()
 if action[0]=="restore":
  cells=action[1]
  if not game.preview:data.cells=cells
 elif action[0]=="plan":cells.clear()
 elif action[1].kind=="":cells.erase(action[0])
 else:cells[action[0]]=action[1]
 redraw()
 game.save()

func cube(at,size,c,basis=Basis.IDENTITY,shape="box"):
 var col=Color(c) if c is String else c
 var key=shape+col.to_html()
 if not groups.has(key):groups[key]=[shape,col,[]]
 groups[key][2].append(Transform3D(basis*Basis.from_scale(size),at))

func bake(parent):
 for key in groups:
  var g=groups[key]
  if not meshes.has(key):
   var shape
   if g[0]=="tree":
    shape=SphereMesh.new()
    shape.height=1
    shape.radial_segments=9
    shape.rings=5
   elif g[0]=="gable":shape=PrismMesh.new()
   elif g[0]=="column" or g[0]=="spire":
    shape=CylinderMesh.new()
    shape.height=1
    shape.radial_segments=12 if g[0]=="column" else 8
    shape.top_radius=.5 if g[0]=="column" else 0.
   else:shape=BoxMesh.new()
   var mat=StandardMaterial3D.new()
   mat.albedo_color=g[1]
   if g[0]=="meadow":
    var grass=ShaderMaterial.new()
    grass.shader=load("res://meadow.gdshader")
    grass.set_shader_parameter("tint",g[1])
    shape.material=grass
   elif g[0]=="roof" or g[1] in [Color(GLASS),Color(SAND),Color(STONE)] or g[1].r>.74 and g[0]=="box":
    var finish_mat=ShaderMaterial.new()
    finish_mat.shader=load("res://finition.gdshader")
    finish_mat.set_shader_parameter("tint",g[1])
    var kind=0
    if g[0]=="roof":kind=1
    elif g[1]==Color(GLASS):kind=2
    elif g[1]==Color(STONE):kind=3
    finish_mat.set_shader_parameter("surface",kind)
    shape.material=finish_mat
   else:shape.material=mat
   meshes[key]=shape
  var node=MultiMeshInstance3D.new()
  var multi=MultiMesh.new()
  multi.mesh=meshes[key]
  multi.transform_format=MultiMesh.TRANSFORM_3D
  multi.instance_count=g[2].size()
  for i in multi.instance_count:multi.set_instance_transform(i,g[2][i])
  node.multimesh=multi
  parent.add_child(node)
 groups.clear()

func tree(o,s):
 var cypress=hash(o)%4==0
 cube(o+Vector3.UP*1.32*s,Vector3(.29,2.7,.29)*s,"563923")
 if cypress:
  cube(o+Vector3.UP*3.2*s,Vector3(1.42,6.2,1.42)*s,"284339",Basis.IDENTITY,"tree")
  return
 for j in 7:
  var theta=j*2.4+o.x
  var r=1. if j<5 else .33
  var pos=Vector3(cos(theta)*r,2.6+j*.29,sin(theta)*r)
  cube(o+pos*s,Vector3(2.05,2.5,2.18)*s,["344f34","486035","5c743b","758640"][j/2],Basis.IDENTITY,"tree")

func redraw():
 hide_preview()
 for node in blocks.get_children():node.free()
 layout=preload("res://layout.gd").new(self)
 terraces=layout.terrace_count
 silhouette.clear()
 stairs.clear()
 for patch in layout.decks:deck(patch)
 for p in layout.courtyard:
  if cell(p).kind=="":court(origin(p),true)
 for wing in layout.wings:roof_wing(wing[0],wing[1])
 var rng=RandomNumberGenerator.new()
 rng.seed=hash(Vector2(data.x,data.y))
 for x in range(-HALF,HALF+1):
  for z in range(-HALF,HALF+1):
   var p=Vector2i(x,z)
   var r=rng.randf()
   var s=rng.randf_range(.72,1.54)
   var o=origin(p)+Vector3(rng.randf_range(-1,1),0,rng.randf_range(-1,1))
   if cells.has(str(p)) or layout.courtyard.has(p) or stairs.has(p) or p.length()<3.6:continue
   if r<(.11 if dry else .32):tree(o,s)
   elif r<.67:
    cube(o,Vector3(1.3,1.1,1.6)*s,"596838",Basis.IDENTITY,"tree")
    cube(o+Vector3(.8,0,.27),Vector3(1.2,1.4,1.3)*s,"718242",Basis.IDENTITY,"tree")
 for key in cells:
  var xy=key.trim_prefix("(").trim_suffix(")").split(",")
  var p=Vector2i(int(xy[0]),int(xy[1]))
  var v=cells[key]
  var o=origin(p)
  if v.kind=="Jardin":
   cube(o+Vector3.UP*.08,Vector3(4.85,.16,4.85),"765338")
   for j in 4:
    cube(o+Vector3(j-1.5,.3,0),Vector3(.58,.44,4.35),"537436" if j%2 else "879644")
    for k in 6:
     cube(o+Vector3(j-1.5,.55,k*.68-1.8),Vector3(.47,.37,.47),"b45431" if j%2 else "899e33",Basis.IDENTITY,"tree")
   for i in 4:
    if cell(p+dirs[i]).kind in ["Jardin","Chemin"]:continue
    var a=Basis(Vector3.UP,(1-i)*PI/2)
    for j in 6:cube(o+a.x*(j*.92-2.3)+a.z*2.36+Vector3.UP*.63,Vector3(.14,1.26,.15),WOOD,a)
    for y in [.48,1.]:cube(o+a.z*2.36+Vector3.UP*y,Vector3(4.9,.12,.13),WOOD,a)
   tree(o+Vector3(-1.7,0,-1.6),.72)
  elif v.kind=="Chemin":cube(o+Vector3.UP*.03,Vector3(5,.07,5),"bca77f")
  elif v.kind=="Mur":
   cube(o+Vector3.UP,Vector3(.94,2,.94),"9f927d")
   for d in dirs:
    if cell(p+d).kind=="Mur":cube(o+Vector3(d.x*1.25,.87,d.y*1.25),Vector3(2.5 if d.x else .74,1.76,2.5 if d.y else .74),"988472")
  else:building(p,o,v)
 bake(blocks)

func example():
 if not cells.is_empty():
  game.tip.text="Le plan d’exemple nécessite un atelier vide."
  return
 history.append(["plan",{}])
 for x in range(-1,2):
  for z in range(-1,2):cells[str(Vector2i(x,z))]={"kind":"Bibliothèque","n":1}
 for p in [Vector2i(-1,-2),Vector2i(0,-2),Vector2i(1,-2)]:
  cells[str(p)]={"kind":"Bibliothèque","n":2}
 for i in range(-5,6):
  cells[str(Vector2i(i,2))]={"kind":"Chemin","n":0}
 for p in [Vector2i(3,-1),Vector2i(3,-2),Vector2i(-4,-2),Vector2i(1,3),Vector2i(2,3)]:
  cells[str(p)]={"kind":"Jardin","n":0}
 for p in [Vector2i(-4,0),Vector2i(-4,1),Vector2i(4,1),Vector2i(4,0),Vector2i(4,-3),Vector2i(-3,-4)]:
  cells[str(p)]={"kind":"Maison","n":2 if p.x<0 else 1}
 cells[str(Vector2i(-3,3))]={"kind":"École","n":1}
 cells[str(Vector2i(-4,3))]={"kind":"École","n":1}
 redraw()
 game.save()

const SAND="d9c39b"
const WOOD="65402a"
const STONE="9d947e"
const GLASS="243f46"

func base_of(p):
 var o=origin(p)
 o.y=layout.bases[p]
 return o

func finish(kind):
 return {"Maison":"dfc49b","Bibliothèque":"dfd0b2","École":"edcf93","Papeterie":"b58159","Marché":"cc9d71","Université":"c5b598"}[kind]

func court(top,plant):
 cube(top,Vector3(5,.24,5),"d0b693")
 for j in 4:
  var t=j*1.25-2.48
  cube(top+Vector3(t,.125,0),Vector3(.024,.01,5),"927455")
  cube(top+Vector3(0,.125,t),Vector3(5,.01,.024),"927455")
 if plant:
  cube(top+Vector3.UP*.32,Vector3(2.75,.46,2.75),STONE,Basis.IDENTITY,"column")
  cube(top+Vector3.UP*.56,Vector3(2.4,.05,2.4),"628c87",Basis.IDENTITY,"column")
  cube(top+Vector3.UP*.9,Vector3(.42,1.12,.42),SAND,Basis.IDENTITY,"column")
  cube(top+Vector3.UP*1.4,Vector3(1.3,.16,1.3),SAND,Basis.IDENTITY,"column")
  cube(top+Vector3.UP*1.49,Vector3(1.17,.04,1.17),"448a96",Basis.IDENTITY,"column")
  for i in 4:
   var a=Basis(Vector3.UP,i*PI/2)
   planter(top+a.z*1.86+Vector3.UP*.34,a)

func deck(patch):
 var middle=Vector2.ZERO
 for p in patch:middle+=Vector2(p)
 middle/=patch.size()
 var access=[]
 var center=patch[0]
 for p in patch:
  if Vector2(p).distance_squared_to(middle)<Vector2(center).distance_squared_to(middle):center=p
  if cell(p).n!=1:continue
  for d in dirs:
   var q=p+d
   if cell(q).kind=="" and not stairs.has(q) and layout.level(q)==0 and not layout.courtyard.has(q):
    access.append([q,d,Vector2(q).distance_squared_to(middle)])
 if not access.is_empty():
  access.sort_custom(func(a,b):return a[2]<b[2])
  var q=access[0][0]
  var d=access[0][1]
  var rise=base_of(q-d).y+3.52-origin(q).y
  if rise>.2:
   stairs[q]=true
   var a=Basis(Vector3.UP,atan2(d.x,d.y))
   for j in 18:
    var h=rise*(18-j)/18.
    var o=origin(q)+a.z*((j+.5)*5/18-2.5)
    cube(o+Vector3.UP*h*.5,Vector3(2.7,h,.29),SAND,a)
    for side in [-1,1]:
     cube(o+a.x*side*1.43+Vector3.UP*(h+.55)*.5,Vector3(.24,h+.55,.29),STONE,a)
 for p in patch:
  var top=base_of(p)+Vector3.UP*height(p)
  silhouette[p]=top.y-origin(p).y+.13
  court(top,p==center and layout.patio.has(p))
  for i in 4:
   var d=dirs[i]
   if layout.level(p+d)>=level_at(p) or stairs.has(p+d):continue
   var a=Basis(Vector3.UP,(1-i)*PI/2)
   var b=top+a.z*2.36
   cube(b+Vector3.UP*.97,Vector3(5,.16,.32),SAND,a)
   for j in 10:
    cube(b+a.x*(j*.5-2.25)+Vector3.UP*.53,Vector3(.18,.85,.19),STONE,a)
   if i==2 or i==3:
    cube(b-a.z*.76+Vector3.UP*.44,Vector3(2.7,.6,.8),WOOD,a)
    for j in 5:
     cube(b-a.z*.76+a.x*(j*.52-1.04)+Vector3.UP*.94,Vector3(.83,.82,.82),"58703e",a,"tree")
  if layout.patio.has(p) and p!=center:
   var diagonal=p-center
   if abs(diagonal.x)==abs(diagonal.y):
    cube(top+Vector3.UP*.39,Vector3(2.6,.5,2.6),SAND,Basis.IDENTITY,"column")
    cube(top+Vector3.UP*.66,Vector3(2.23,.1,2.23),"515e2d",Basis.IDENTITY,"column")
    tree(top+Vector3.UP*.7,.79)
   else:
    var a=Basis(Vector3.UP,atan2(diagonal.x,diagonal.y))
    cube(top+Vector3.UP*.44,Vector3(2.73,.54,.72),WOOD,a)
    planter(top+Vector3.UP*.44+a.z*1.21,a)
  if p==center and not layout.patio.has(p):
   for i in [-1,1]:
    cube(top+Vector3(0,.57,i*1.34),Vector3(2.4,.25,.55),WOOD)
    for j in [-1,1]:cube(top+Vector3(j*.89,.34,i*1.34),Vector3(.17,.5,.48),STONE)
   cube(top+Vector3.UP*.56,Vector3(.38,.9,.38),STONE)
   cube(top+Vector3.UP*1.04,Vector3(2.8,.15,1.28),WOOD)

func level_at(p):
 return layout.level(p)

func roof_wing(p,size):
 var kind=cell(p).kind
 var sideways=size.x>=size.y
 var w=min(size.x,size.y)*5.
 var length=max(size.x,size.y)*5.
 var a=Basis(Vector3.UP,PI*.5 if sideways else 0.)
 var at=base_of(p)+Vector3((size.x-1)*2.5,height(p),(size.y-1)*2.5)
 var h=min(3.4,w*.34)
 var tile="9c452e" if data.side==0 else "445066"
 if kind=="Bibliothèque":tile="436465"
 if kind=="Université":tile="476673"
 if kind=="Marché":tile="a96537"
 if kind=="Papeterie":tile="665244"
 var tower=kind=="Université" or (kind=="École" and length>=10)
 for x in size.x:
  for z in size.y:
   var q=p+Vector2i(x,z)
   silhouette[q]=at.y-origin(q).y+h*.55
 if dry and kind=="Maison":
  cube(at,Vector3(w+.24,.32,length+.24),SAND,a)
  for side in [-1,1]:
   cube(at+a.x*side*(w*.5-.14)+Vector3.UP*.4,Vector3(.26,.8,length),SAND,a)
  return
 cube(at+Vector3.UP*h*.5,Vector3(w,h,length),finish(kind),a,"gable")
 var slope=atan2(h,w*.5)
 var width=Vector2(w*.5,h).length()+.43
 for side in [-1,1]:
  var rot=a*Basis(Vector3.BACK,-side*slope)
  var mid=at+Vector3.UP*h*.5+a.x*side*w*.25
  cube(mid,Vector3(width,.24,length+.64),tile,rot,"roof")
  for j in int(width/.42):
   cube(mid+rot.x*(j*.42-width*.5+.18)+rot.y*.132,Vector3(.06,.065,length+.65),"753c2b" if tile=="9c452e" else "423d38",rot)
  cube(at+a.x*side*(w*.5+.21)-Vector3.UP*.22,Vector3(.22,.32,length+.7),WOOD,a)
 cube(at+Vector3.UP*(h+.1),Vector3(.29,.31,length+.8),tile,a)
 if tower:
  var b=at+Vector3.UP*h
  cube(b,Vector3(2.38,3.2,2.38),SAND)
  for i in 4:
   var r=Basis(Vector3.UP,i*PI/2)
   cube(b+r.z*1.2+Vector3.UP*.83,Vector3(1.15,1.32,.12),GLASS,r)
  cube(b+Vector3.UP*1.58,Vector3(2.9,.22,2.9),WOOD)
  cube(b+Vector3.UP*3.24,Vector3(4.12,3.2,4.12),tile,Basis.IDENTITY,"spire")
  cube(b+Vector3.UP*4.98,Vector3(.35,.47,.35),"d2a044",Basis.IDENTITY,"tree")
 elif kind in ["Maison","Papeterie"]:
  var b=at+a.x*1.15+a.z*(length*.5-1.25)+Vector3.UP*h
  cube(b-Vector3.UP*.55,Vector3(.75,3.1,.76),"996449",a)
  cube(b+Vector3.UP*1.05,Vector3(.93,.2,.95),SAND,a)

func opening(b,a,w,arched,door):
 # b is the foot of the opening. The surround follows the curved transom.
 var h=2.48 if door else 1.97
 var r=min(.86,w*.5) if arched else 0.
 var mid=b+Vector3.UP*(h-r)*.5
 cube(mid,Vector3(w,h-r,.14),"503626" if door else GLASS,a)
 for s in [-1,1]:
  cube(mid+a.x*s*(w*.5+.072)+a.z*.055,Vector3(.16,h-r,.23),SAND,a)
 if arched:
  for k in 12:
   var t=(k+.5)*PI/12.
   var o=b+Vector3.UP*(h-r)
   var x=w*.5*cos(t)
   var y=r*sin(t)
   cube(o+a.x*x+Vector3.UP*y*.47,Vector3(w*.137*sin(t)+.025,y+.06,.13),WOOD if door else GLASS,a)
   cube(o+a.x*x+Vector3.UP*y+a.z*.09,Vector3(.03+PI/12.*Vector2(w*.5*sin(t),r*cos(t)).length(),.18,.24),SAND,a*Basis(Vector3.BACK,atan2(-r*cos(t),w*.5*sin(t))))
 else:cube(b+Vector3.UP*h+a.z*.1,Vector3(w+.41,.19,.31),SAND,a)
 if door:
  for j in [-1,1]:
   cube(b+a.z*.13+a.x*j*.16+Vector3.UP,Vector3(.056,.41,.09),"d4a556",a)
  cube(b+a.z*.27,Vector3(w+.35,.17,.65),STONE,a)
 else:
  for j in range(1,5 if w>1.8 else 3):
   var x=float(j)/(5 if w>1.8 else 3)-.5
   var hh=h-r+r*sqrt(1.-4*x*x)
   cube(b+a.x*x*w+Vector3.UP*hh*.5+a.z*.1,Vector3(.059,hh,.08),"b49462",a)
  cube(b+Vector3.UP*(h-.83)+a.z*.1,Vector3(w,.075,.08),SAND,a)
  cube(b+a.z*.05,Vector3(w+.48,.14,.46),SAND,a)

func building(p,o,v):
 var kind=v.kind
 var h=height(p)
 var base=base_of(p)
 var wall=finish(kind)
 var large=layout.spans[p]>=4
 var foot=min(o.y-.68,base.y-.28)
 cube(Vector3(o.x,(base.y+h+foot)*.5,o.z),Vector3(5,base.y+h-foot,5),wall)
 cube(Vector3(o.x,(base.y+.38+foot)*.5,o.z),Vector3(5.07,base.y+.38-foot,5.07),STONE)
 for i in 4:
  var d=dirs[i]
  var a=Basis(Vector3.UP,(1-i)*PI/2)
  var along=Vector2i(d.y,-d.x)
  var left=0
  var right=0
  while cell(p-along*(left+1)).kind==kind:left+=1
  while cell(p+along*(right+1)).kind==kind:right+=1
  for j in int(v.n):
   if cell(p+d).n>j:continue
   var b=base+Vector3.UP*(3.4*j)+a.z*2.524
   var main=left==int((left+right)*.5)
   var door=main and ((j==0 and i in [0,1]) or (j>0 and cell(p+d).n==j and layout.flat.has(p+d)))
   var public_hall=kind in ["Bibliothèque","Université"]
   var beam=WOOD if kind in ["Maison","Papeterie","Marché"] else SAND
   cube(b+Vector3.UP*3.23,Vector3(5,.27,.32),beam,a)
   for side in [-1,1]:
    var post=b+a.x*side*2.36
    if public_hall or large or kind=="Papeterie":
     cube(post+Vector3.UP*1.64,Vector3(.26,3.28,.39),beam,a)
     for y in [.32,2.96]:cube(post+Vector3.UP*y,Vector3(.4,.28,.51),SAND,a)
   if j==0 and i in [0,1] and (p.x+2*p.y+i)%3==0 and kind!="Marché":
    ivy(b-a.x*2.32,a)
   if kind=="Marché" and j==0:
    cube(b+Vector3.UP*1.25,Vector3(4.27,2.5,.14),WOOD,a)
    cube(b+Vector3.UP*.56+a.z*.59,Vector3(4.3,1.,1.),"935934",a)
    for k in 9:
     var off=b+a.x*(k-4)*.52
     cube(off+Vector3.UP*2.61+a.z*.86,Vector3(.52,.09,1.96),"ac4d32" if k%2 else "f2dba4",a*Basis(Vector3.RIGHT,.27))
     cube(off+Vector3.UP*2.23+a.z*1.77,Vector3(.52,.25,.1),"ac4d32" if k%2 else "f2dba4",a)
     cube(off+Vector3.UP*1.17+a.z*.82,Vector3(.44,.42,.51),["bc6632","7d9c36","ce9f39"][k%3],a,"tree")
    continue
   if large or public_hall:
    opening(b+Vector3.UP*(.12 if door else .66),a,2.45 if door else (3.67 if large else 2.7),public_hall or door,door)
    if j>0 and not door and kind=="Maison":
     cube(b+a.z*.57+Vector3.UP*.12,Vector3(4.4,.21,1.31),SAND,a)
     cube(b+a.z*1.17+Vector3.UP*1.08,Vector3(4.4,.12,.1),WOOD,a)
     planter(b+a.z*1.19+Vector3.UP*1.1,a)
     for k in 11:cube(b+a.z*1.17+a.x*(k-5)*.42+Vector3.UP*.58,Vector3(.08,.94,.08),WOOD,a)
   else:
    for side in [-1,1]:
     var foot_pos=b+a.x*side*1.14
     var entry=door and side<0
     opening(foot_pos+Vector3.UP*(.12 if entry else .72),a,1.47 if entry or kind=="École" else 1.11,kind=="École",entry)
     if kind=="Maison" and not entry:
      for k in [-1,1]:cube(foot_pos+Vector3.UP*1.67+a.x*.87*k,Vector3(.4,1.98,.23),"34594f",a)
      cube(foot_pos+Vector3.UP*.65+a.z*.29,Vector3(1.57,.33,.38),"895433",a)
      for k in 4:cube(foot_pos+Vector3.UP*.92+a.z*.3+a.x*(k-1.5)*.36,Vector3(.46,.35,.38),"72803c" if k%2 else "a64958",a,"tree")
   if kind=="Papeterie":
    cube(b+Vector3.UP*1.6,Vector3(.21,3.2,.32),WOOD,a)
    if j==0 and i==1:
     cube(b+Vector3.UP*2.34+a.z*1.06,Vector3(4.3,.08,.08),WOOD,a)
     for k in 4:cube(b+Vector3.UP*1.81+a.z*1.06+a.x*(k-1.5),Vector3(.87,1.04,.045),"e9e1c9",a)

func planter(b,a):
 cube(b,Vector3(1.45,.36,.41),"995437",a)
 for k in 6:
  var at=b+a.x*(k-2.5)*.22+Vector3.UP*.23
  cube(at,Vector3(.42,.34,.48),"4c6936",a,"tree")
  cube(at+Vector3.UP*.12+a.z*.12,Vector3(.23,.21,.24),"cf7766" if k%2 else "eee2a6",a,"tree")

func ivy(b,a):
 for k in 12:
  var t=float(k)*.26
  var o=b+Vector3.UP*t+a.x*(.13*sin(t*3.))+a.z*.29
  cube(o,Vector3(.56,.58,.38),"465d2a" if k%2 else "688236",a,"tree")
  if k>6:
   cube(o+a.z*.15,Vector3(.22,.26,.18),"bf83a1",a,"tree")
 for k in 8:
  var o=b+Vector3.UP*3.05+a.x*(k*.26)+a.z*.31
  cube(o,Vector3(.51,.39,.33),"64772c",a,"tree")
  cube(o-Vector3.UP*.19+a.z*.06,Vector3(.23,.37+.25*sin(k*4.),.18),"ae769b",a,"tree")
