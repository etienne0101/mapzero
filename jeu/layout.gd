extends RefCounted
# Connected flat decks, enclosed depressions and maximal rectangular roof wings.
const DIR=[Vector2i.RIGHT,Vector2i.DOWN,Vector2i.LEFT,Vector2i.UP]
var lots={}
var decks=[]
var flat={}
var patio={}
var courtyard={}
var wings=[]
var bases={}
var spans={}
var terrace_count=0

func _init(town):
 var points=[]
 for x in range(-town.HALF,town.HALF+1):
  for z in range(-town.HALF,town.HALF+1):
   var p=Vector2i(x,z)
   var v=town.cell(p)
   lots[p]=v
   points.append(p)
 var visited={}
 var linked={}
 var pending={}
 for p in points:
  var n=level(p)
  if n>0 and not linked.has(p):
   var cluster=flood(p,linked,true)
   var y=0.
   for q in cluster:y+=town.origin(q).y
   for q in cluster:bases[q]=y/cluster.size()
  if visited.has(p):continue
  var region=flood(p,visited,false)
  var enclosed=true
  var square=false
  for q in region:
   for d in DIR:
    if not lots.has(q+d) or level(q+d)<n:enclosed=false
   if n>0 and not square:
    square=true
    for dx in range(-1,2):
     for dz in range(-1,2):
      if level(q+Vector2i(dx,dz))<n:square=false
  if n==0:
   if enclosed:
    for q in region:courtyard[q]=true
   continue
  if square or enclosed:
   decks.append(region)
   terrace_count+=1
   for q in region:
    flat[q]=true
    if enclosed:patio[q]=true
  else:
   for q in region:pending[q]=true
 for p in points:
  if level(p)>0:
   var width=1
   var depth=1
   for i in 4:
    var q=p+DIR[i]
    while level(q)>0 and lots[q].kind==lots[p].kind:
     if i%2==0:width+=1
     else:depth+=1
     q+=DIR[i]
   spans[p]=max(width,depth)
  if not pending.has(p):continue
  var best=Vector2i.ONE
  var width=99
  var depth=0
  while width>0:
   var row=0
   var q=p+Vector2i(0,depth)
   while row<width and pending.has(q) and lots[q].kind==lots[p].kind and level(q)==level(p):
    row+=1
    q+=Vector2i.RIGHT
   width=row
   depth+=1
   if row*depth>best.x*best.y:best=Vector2i(row,depth)
  wings.append([p,best])
  for x in best.x:
   for z in best.y:pending.erase(p+Vector2i(x,z))

func level(p):
 return int(lots[p].n) if lots.has(p) else -1

func flood(p,seen,all_floors):
 var queue=[p]
 seen[p]=true
 var i=0
 while i<queue.size():
  var a=queue[i]
  i+=1
  for d in DIR:
   var b=a+d
   if seen.has(b) or not lots.has(b):continue
   if (level(b)>0 if all_floors else level(b)==level(p)):
    seen[b]=true
    queue.append(b)
 return queue
