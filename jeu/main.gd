extends Node
const CENTER=Vector2(855,407)
const SAVE="user://mapzero-1.json"
const GOLD=Color("e4c286")
const IVORY=Color("f6efda")
const FADE=Color("a0b8bc")
const INK=Color("10232cec")
const SITES=[Vector2(10.32,45.12),Vector2(-73.57,45.52),Vector2(31.25,30.05)]
var ui=CanvasLayer.new()
var globe=ColorRect.new()
var info=Control.new()
var shader=ShaderMaterial.new()
var marker=Label.new()
var details=Label.new()
var action
var mask:Image
var heights:PackedByteArray
var point=SITES[0]
var aim=Vector2(16,36)
var radius=379.0
var pressed=false
var motion=0.0
var games=[]
var flags=[]
var save_path=SAVE
var colony=0
var active=-1
var town
var book={}
var mode="Maison"
var brush=0
var brush_buttons=[]
var tip
var panel
var modes=[]
var testing=false
var river=true
var mist=true
var preview=false
var plans_button


func _ready():
 testing="--test" in OS.get_cmdline_user_args()
 get_window().title="Plop Town · Atelier des quinze plans"
 Engine.max_fps=60
 add_child(ui)
 ui.add_child(globe)
 globe.size=Vector2(1360,820)
 globe.mouse_filter=Control.MOUSE_FILTER_IGNORE
 shader.shader=load("res://earth.gdshader")
 globe.material=shader
 for key in ["land","earth","relief","rivers"]:
  var im=Image.load_from_file("res://atlas/"+key+(".jpg" if key=="earth" else ".png"))
  if key=="land":mask=im
  if key!="rivers":im.generate_mipmaps()
  shader.set_shader_parameter("atlas" if key=="earth" else key,ImageTexture.create_from_image(im))
 heights=FileAccess.get_file_as_bytes("res://atlas/metres.bin")
 shader.set_shader_parameter("center",CENTER)
 shader.set_shader_parameter("sun",.63)
 var cloud=Image.load_from_file("res://atlas/nuages.png")
 cloud.generate_mipmaps()
 shader.set_shader_parameter("weather",ImageTexture.create_from_image(cloud))
 shader.set_shader_parameter("sky",true)
 shader.set_shader_parameter("hydro",true)
 if testing:save_path="/private/tmp/mzdata/test-%d.json"%OS.get_process_id()
 if not testing and FileAccess.file_exists(SAVE):
  var saved=JSON.parse_string(FileAccess.get_file_as_string(SAVE))
  if saved is Array:games=saved
 ui.add_child(info)
 label(info,"M A P Z E R O",46,36,28,IVORY,true)
 label(info,"A N   1 0  0 0 0     /     T E R R E",48,88,12,GOLD)
 label(info,"La fondation",46,159,42,IVORY,true)
 label(info,"Choisis une colonie et son territoire.",48,221,17,FADE)
 for i in 2:
  var b=button(info,["Les Rives","Les Cimes"][i],48+i*161,269,151,func(): colony=i; refresh())
  modes.append(b)
 label(info,"S I T E   D U   C A M P",48,356,12,GOLD)
 info.add_child(details)
 style(details,48,387,18,IVORY)
 action=button(info,"Fonder le village",48,482,312,enter)
 for i in 3:
  button(info,["Pô","St-Laurent","Nil"][i],48+i*107,550,98,func(): focus_site(SITES[i]))
 label(info,"Glisser   ·   Tourner la Terre\nDéfiler   ·   Zoomer vers le pointeur\nCliquer   ·   Sélectionner un lieu",48,655,15,FADE)
 label(info,"Natural Earth   /   Mapzen Terrain   ·   Crédits dans atlas/CREDITS.md",48,780,12,FADE)
 if games.size()>0:button(info,"Nouvelle partie",920,34,169,new_game)
 button(info,"Brume   ✓",1173,102,139,func():
  mist=not mist
  shader.set_shader_parameter("sky",mist)
  refresh())
 button(info,"Rivières   ✓",1173,44,139,func():
  river=not river
  shader.set_shader_parameter("hydro",river)
  refresh())
 button(info,"−",1184,696,50,func(): zoom(1/1.45,CENTER))
 button(info,"+",1242,696,50,func(): zoom(1.45,CENTER))
 info.add_child(marker)
 style(marker,0,0,24,GOLD)
 marker.text="◉"
 for i in games.size():
  flag(i)
 refresh()
 if testing: test.call_deferred()

func flag(i):
 var g=games[i]
 var go=func():
  colony=int(g.side)
  focus_site(Vector2(g.x,g.y))
 flags.append(button(info,"◆  "+g.name,0,0,141,go))
 button(info,g.name,546+i*192,733,180,go)

func style(l,x,y,s,c,serif=false):
 l.position=Vector2(x,y)
 l.mouse_filter=Control.MOUSE_FILTER_IGNORE
 l.add_theme_font_size_override("font_size",s)
 l.add_theme_color_override("font_color",c)
 l.add_theme_color_override("font_shadow_color",Color("000000ac"))
 if serif:
  var font=SystemFont.new()
  font.font_names=PackedStringArray(["Georgia","Times New Roman"])
  l.add_theme_font_override("font",font)

func label(parent,t,x,y,s,c,serif=false):
 var l=Label.new()
 parent.add_child(l)
 style(l,x,y,s,c,serif)
 l.text=t
 return l

func box(on):
 var b=StyleBoxFlat.new()
 b.bg_color=Color("dabe87") if on else INK
 b.set_border_width_all(1)
 b.border_color=GOLD if on else Color("506164")
 b.set_corner_radius_all(7)
 return b

func mark(b,on):
 b.add_theme_stylebox_override("normal",box(on))
 b.add_theme_color_override("font_color",INK if on else IVORY)

func button(parent,t,x,y,w,callback):
 var b=Button.new()
 parent.add_child(b)
 b.position=Vector2(x,y)
 b.size=Vector2(w,45)
 b.text=t
 b.focus_mode=Control.FOCUS_NONE
 b.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
 mark(b,false)
 for k in ["hover","pressed"]:
  b.add_theme_stylebox_override(k,box(true))
  b.add_theme_color_override("font_"+k+"_color",INK)
 b.pressed.connect(callback)
 return b

func focus_site(p):
 point=p
 aim=p
 radius=2040.
 refresh()

func wrap_geo(p):
 return Vector2(wrapf(p.x,-180,180),clamp(p.y,-89.99,89.99))

func locate(pos):
 var q=(pos-CENTER)/radius
 if q.length()>1:return null
 var a=deg_to_rad(aim.y)
 var z=sqrt(max(0,1-q.length_squared()))
 return wrap_geo(Vector2(aim.x+rad_to_deg(atan2(q.x,z*cos(a)+q.y*sin(a))),rad_to_deg(asin(clamp(z*sin(a)-q.y*cos(a),-1,1)))))

func pixel(p):
 return Vector2i(clampi(int((p.x+180)*8192/360),0,8191),clampi(int((90-p.y)*4096/180),0,4095))

func altitude(p):
 var v=pixel(p)/2
 return heights.decode_s16(2*(v.x+4096*v.y))

func land(p):
 var v=pixel(p)
 return mask.get_pixelv(v).r>.5 and abs(p.y)<85

func refresh():
 shader.set_shader_parameter("aim",aim*PI/180.)
 shader.set_shader_parameter("radius",radius)
 var a=deg_to_rad(aim.y)
 for i in flags.size():
  var g=games[i]
  var lat=deg_to_rad(g.y)
  var lon=deg_to_rad(g.x-aim.x)
  var at=CENTER+radius*Vector2(cos(lat)*sin(lon),sin(a)*cos(lat)*cos(lon)-cos(a)*sin(lat))
  flags[i].position=at-Vector2(70,65)
  flags[i].visible=Rect2(465,100,818,594).has_point(at) and sin(a)*sin(lat)+cos(a)*cos(lat)*cos(lon)>0
 var b=deg_to_rad(point.y)
 var d=deg_to_rad(point.x-aim.x)
 var pos=CENTER+radius*Vector2(cos(b)*sin(d),sin(a)*cos(b)*cos(d)-cos(a)*sin(b))
 marker.position=pos-Vector2(11,17)
 marker.visible=sin(a)*sin(b)+cos(a)*cos(b)*cos(d)>0 and pos.x>390
 for i in 2:mark(modes[i],i==colony)
 for child in info.get_children():
  if child is Button and child.text.begins_with("Brume"): child.text="Brume   "+("✓" if mist else "–")
  if child is Button and child.text.begins_with("Rivières"): child.text="Rivières   "+("✓" if river else "–")
 var valid=land(point)
 details.text="%.3f° %s    %.3f° %s\n%s"%[abs(point.y),"N" if point.y>=0 else "S",abs(point.x),"E" if point.x>=0 else "O",("Altitude régionale ≈ %d m"%altitude(point)) if valid else "Eau ou zone polaire non couverte"]
 active=-1
 for i in games.size():
  if point.distance_to(Vector2(games[i].x,games[i].y))<.001:active=i
 action.disabled=not valid or (games.size()>=2 and active<0)
 action.text="Ouvrir "+games[active].name if active>=0 else ("Fonder le village" if games.size()<2 else "Deux camps établis")
 mark(action,not action.disabled)

func zoom(f,pos):
 var before=locate(pos)
 radius=clampf(radius*f,295,7500)
 var after=locate(pos)
 if before!=null and after!=null:aim=wrap_geo(aim+before-after)
 refresh()

func _unhandled_input(e):
 if town:
  town.handle(e)
  return
 if e is InputEventMagnifyGesture:zoom(e.factor,e.position)
 if e is InputEventPanGesture:zoom(exp(-e.delta.y*.06),e.position)
 if e is InputEventMouseButton:
  if e.button_index==1:
   if not e.pressed and pressed and motion<5:
    var p=locate(e.position)
    if p!=null:point=p; refresh()
   pressed=e.pressed
   motion=0
  if e.pressed and e.button_index in [4,5]:zoom(1.22 if e.button_index==4 else 1/1.22,e.position)
 if e is InputEventMouseMotion and pressed and e.button_mask&1:
  motion+=e.relative.length()
  aim=wrap_geo(aim+Vector2(-e.relative.x/max(.22,cos(deg_to_rad(aim.y))),e.relative.y)*57.296/radius)
  refresh()

func new_game():
 if games.is_empty():return
 var popup=ConfirmationDialog.new()
 info.add_child(popup)
 popup.title="Nouvelle partie"
 popup.dialog_text="Archiver les camps actuels et choisir de nouveaux sites ?"
 popup.confirmed.connect(func():
  var archive="user://archive-%d.json"%int(Time.get_unix_time_from_system())
  if DirAccess.rename_absolute(ProjectSettings.globalize_path(save_path),ProjectSettings.globalize_path(archive))==OK:
   get_tree().reload_current_scene()
  else:details.text="Archivage impossible. Partie conservée.")
 popup.canceled.connect(popup.queue_free)
 popup.popup_centered()

func enter():
 if active<0:
  if not land(point) or games.size()>=2:return
  active=games.size()
  games.append({"x":point.x,"y":point.y,"name":["Riveclaire","Hautbois"][colony]+(" II" if active==1 and games[0].side==colony else ""),"side":colony,"cells":{},"choice":""})
  flag(active)
  if games.size()==1:button(info,"Nouvelle partie",920,34,169,new_game)
 book=games[active]
 pressed=false
 globe.hide()
 info.hide()
 panel=Control.new()
 ui.add_child(panel)
 town=preload("res://town.gd").new()
 add_child(town)
 town.start(self,book)
 for rect in [Rect2(0,0,520,111),Rect2(0,662,1360,158)]:
  var back=ColorRect.new()
  back.position=rect.position
  back.size=rect.size
  back.color=Color("0a1b23ce")
  back.mouse_filter=Control.MOUSE_FILTER_IGNORE
  panel.add_child(back)
 plans_button=button(panel,"Plans   /   15",994,30,182,gallery)
 button(panel,"←   Terre",30,30,117,leave)
 label(panel,book.name,172,27,33,IVORY,true)
 label(panel,"100 habitants    /    "+["Les Rives","Les Cimes"][book.side]+"    /    An 10 000",174,76,15,IVORY)
 button(panel,"Conseil",1196,30,132,council)
 tip=label(panel,"",24,676,15,IVORY)
 brush_buttons=[]
 for i in 5:
  var title=["1 case","4 en ligne","2 × 2","3 × 3","Anneau"][i]
  brush_buttons.append(button(panel,title,790+111*i,667,105,func():set_brush(i)))
 set_brush(0)
 for i in 11:
  var k=["Maison","École","Bibliothèque","Papeterie","Marché","Université","Jardin","Chemin","Mur","Retirer","Annuler"][i]
  button(panel,k,18+i*121,719,116,func(): choose(k))
 label(panel,"Clic pour bâtir ou surélever    ·    Clic droit pour retirer    ·    Glisser pour déplacer    ·    Q / E pour pivoter    ·    Molette pour zoomer    ·    V pour incliner    ·    R pour tourner la ligne",31,779,15,FADE)
 choose("Maison")
 save()

func set_brush(i):
 brush=i
 for j in brush_buttons.size():mark(brush_buttons[j],j==brush)
 town.hide_preview()

func choose(k):
 if k=="Annuler":
  town.undo()
  return
 mode=k
 for child in panel.get_children():
  if child is Button and not child in brush_buttons:mark(child,child.text==mode)
 tip.text="Atelier libre    /    "+town.source+"    ·    "+mode

func council():
 if preview:
  tip.text="Reviens au village pour réunir le conseil."
  return
 var d=AcceptDialog.new()
 panel.add_child(d)
 d.title="Conseil de "+book.name
 var types=[]
 for v in book.cells.values():types.append(v.kind)
 if not types.has("École"):d.dialog_text="Les enfants se réunissent dehors. Construisons une école."
 elif not types.has("Papeterie"):d.dialog_text="Les élèves manquent de supports. Construisons une papeterie."
 elif not types.has("Bibliothèque"):d.dialog_text="Nos premiers écrits ont besoin d’un abri. Fondons une bibliothèque."
 elif book.choice!="":d.dialog_text="Décision inscrite dans les archives du village\n"+book.choice
 else:
  d.dialog_text="Notre premier lot de papier est prêt. À quoi le consacrer ?"
  for k in ["Manuels scolaires","Charte des eaux"]:
   d.add_button(k,true,k)
  d.custom_action.connect(func(k):book.choice=k;save();d.hide())
 d.confirmed.connect(d.queue_free)
 d.canceled.connect(d.queue_free)
 d.popup_centered()

func save():
 if preview:return
 var f=FileAccess.open(save_path,FileAccess.WRITE)
 if f:f.store_string(JSON.stringify(games))
 else:tip.text="Impossible de sauvegarder."

func leave():
 if preview:exit_plan(false)
 save()
 panel.queue_free()
 town.queue_free()
 town=null
 globe.show()
 info.show()
 refresh()

func test():

 await get_tree().process_frame
 for p in SITES:
  assert(land(p))
 assert(not land(Vector2.ZERO))
 var lines=Image.load_from_file("res://atlas/rivers.png")
 for p in [SITES[0],SITES[2],Vector2(2.35,48.85),Vector2(-60,-3.14)]:
  var found=false
  for dx in range(-2,3):
   for dy in range(-2,3):
    if lines.get_pixelv(pixel(p)+Vector2i(dx,dy)).r>.35:found=true
  assert(found)
 assert(mask.get_pixel(2422,1013).r<.55)
 focus_site(SITES[1])
 await snap("laurent")
 aim=Vector2(16,36)
 point=SITES[0]
 radius=379.
 refresh()
 assert(altitude(Vector2(86.92,27.98))>5000)
 assert(locate(CENTER).distance_to(aim)<.001)
 await snap("globe")
 focus_site(SITES[0])
 await snap("po")
 enter()
 for x in 3:
  for z in 3:town.edit(Vector2i(x,z),"Bibliothèque")
 assert(town.terraces==1)
 town.edit(Vector2i(1,1),"Retirer")
 assert(town.terraces==0)
 town.undo()
 assert(town.terraces==1)
 town.cells.clear()
 town.redraw()
 set_brush(3)
 town.paint(Vector2i.ZERO,"Maison")
 assert(town.terraces==1 and town.cells.size()==9)
 set_brush(4)
 town.paint(Vector2i.ZERO,"Maison")
 assert(town.layout.patio.size()==1)
 town.undo()
 assert(town.layout.patio.is_empty() and town.terraces==1)
 town.undo()
 assert(town.cells.is_empty())
 set_brush(0)
 town.example()
 await snap("village")
 gallery()
 town.paint(Vector2i.ZERO,"Mur")
 exit_plan(false)
 assert(town.cells==book.cells and town.terraces==1)
 gallery()
 for i in Plans.NAMES.size():
  if i:show_plan(1)
  await snap("plan%d"%i)
  if i==1:assert(town.layout.wings.size()==1 and town.layout.spans[Vector2i.ZERO]==4)
  if i==4:assert(town.layout.patio.size()==1)
  if i==5:assert(town.layout.courtyard.size()==1)
  if i==8:assert(town.layout.patio.size()==9)
 assert(town.cells!=book.cells)
 exit_plan(true)
 town.undo()
 assert(town.terraces==1)
 town.undo()
 assert(book.cells.is_empty())
 town.example()
 leave()
 await get_tree().process_frame
 games=JSON.parse_string(FileAccess.get_file_as_string(save_path))
 enter()
 assert(town.terraces==1)
 leave()
 await get_tree().process_frame
 focus_site(SITES[1])
 colony=1
 enter()
 assert(town.source.contains("Mapzen"))
 town.edit(Vector2i.ZERO,"Maison")
 town.edit(Vector2i.ZERO,"Maison")
 assert(town.height(Vector2i.ZERO)>6.)
 town.edit(Vector2i.ZERO,"Retirer")
 assert(town.height(Vector2i.ZERO)<4.)
 leave()
 assert(games.size()==2)
 DirAccess.remove_absolute(ProjectSettings.globalize_path(save_path))
 print("MAPZERO TEST OK")
 get_tree().quit()

func snap(id):
 if DisplayServer.get_name()=="headless":return
 await get_tree().process_frame
 await get_tree().process_frame
 await RenderingServer.frame_post_draw
 get_viewport().get_texture().get_image().save_png("/private/tmp/mzdata/"+id+".png")

const Plans=preload("res://plans.gd")
var plan_index=0
var plan_nav
var original
var plan_title
var pose
func gallery():
 if not preview:
  original=[town.cells,town.history]
  pose=[town.pivot,town.angle,town.cam.size,town.overview]
  preview=true
  plan_nav=Control.new()
  panel.add_child(plan_nav)
  var bg=ColorRect.new()
  bg.position=Vector2(531,12)
  bg.size=Vector2(443,92)
  bg.color=Color("0b1b24ed")
  plan_nav.add_child(bg)
  button(plan_nav,"‹",542,51,46,func():show_plan(-1))
  button(plan_nav,"›",594,51,46,func():show_plan(1))
  button(plan_nav,"Adopter le plan",654,51,173,func():exit_plan(true))
  button(plan_nav,"Retour",835,51,125,func():exit_plan(false))
  plan_title=label(plan_nav,"",550,17,20,GOLD,true)
  plans_button.text="Quitter l’essai"
  show_plan(0)
 else:exit_plan(false)

func show_plan(step):
 plan_index=wrapi(plan_index+step,0,Plans.NAMES.size())
 plan_title.text="%02d / %02d    %s"%[plan_index+1,Plans.NAMES.size(),Plans.NAMES[plan_index]]
 town.history=[]
 town.cells=Plans.new().generate(plan_index)
 town.angle=.61
 town.overview=plan_index in [4,5]
 town.pivot=Vector3(0,2,0)
 town.cam.size=[43,29,32,35,32,32,31,29,47,34,36,30,40,31,35][plan_index]
 town.place_camera()
 town.redraw()
 town.hide_preview()
 tip.text="Essai    ·    Adopter remplace le village (annulable). Retour conserve le village."

func exit_plan(apply):
 if apply and not testing and not original[0].is_empty():
  var backup="user://avant-plan-%d.json"%int(Time.get_unix_time_from_system()*1000.)
  var result=DirAccess.copy_absolute(ProjectSettings.globalize_path(save_path),ProjectSettings.globalize_path(backup))
  if result!=OK:
   tip.text="La copie du village a échoué. Ton plan initial est conservé."
   return
 preview=false
 plan_nav.queue_free()
 plans_button.text="Plans   /   15"
 town.history=original[1]
 if apply:
  town.history.append(["restore",original[0]])
  book.cells=town.cells
  save()
 else:
  town.cells=original[0]
  town.pivot=pose[0]
  town.angle=pose[1]
  town.cam.size=pose[2]
  town.overview=pose[3]
  town.place_camera()
 town.redraw()
 choose(mode)
