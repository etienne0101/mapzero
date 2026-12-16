extends RefCounted
const NAMES=["Weavers’ Street","Gallery house","Village school","Grand library","Hanging garden","Arts courtyard","Covered market","Paper mill","Four-wing university","Walled vineyard","Market square","Stepped house","U-shaped college","Archive tower","Orchard hamlet"]
var cells={}
func rect(x,z,w,d,kind,h=1):
 for i in w:
  for j in d:
   cells[str(Vector2i(x+i,z+j))]={"kind":kind,"n":h}
func ring(n,kind,h):
 var k=int(n/2)
 rect(-k,-k,n,1,kind,h)
 rect(-k,k,n,1,kind,h)
 rect(-k,-k,1,n,kind,h)
 rect(k,-k,1,n,kind,h)
func generate(index):
 cells={}
 match index:
  0:
   rect(-4,1,9,1,"Path",0)
   rect(-3,-1,2,2,"House",2)
   rect(0,0,2,1,"Market")
   rect(2,-2,1,3,"Paper mill")
   rect(1,-2,1,2,"Garden",0)
   rect(-2,2,2,1,"School")
  1:rect(-2,0,4,1,"House",2)
  2:
   rect(-1,-1,3,2,"School",2)
   rect(-1,1,3,1,"Path",0)
   rect(2,-1,1,3,"Garden",0)
  3:
   rect(-1,-1,3,3,"Library")
   rect(-1,-2,3,1,"Library",2)
  4:
   rect(-1,-1,3,3,"Library")
   ring(3,"Library",2)
  5:ring(3,"School",1)
  6:rect(-2,-1,4,2,"Market")
  7:
   rect(-2,0,3,1,"Paper mill",2)
   rect(1,0,1,1,"Paper mill")
   rect(-2,-1,4,1,"Garden",0)
  8:
   rect(-1,-1,3,3,"University")
   ring(5,"University",2)
  9:
   rect(-1,-1,3,3,"Garden",0)
   rect(-2,-2,4,1,"House",2)
   rect(-2,-1,1,3,"House")
   rect(2,-1,1,3,"Wall",0)
  10:
   rect(-2,-2,5,5,"Path",0)
   rect(-2,-2,5,1,"Market")
   rect(-2,-1,1,3,"Market")
   rect(2,-1,1,3,"Market")
   rect(0,0,1,1,"Garden",0)
  11:
   rect(-1,-1,3,3,"House")
   rect(-1,-1,3,1,"House",2)
   rect(-1,-1,1,1,"House",3)
  12:
   rect(-2,-2,5,1,"School",2)
   rect(-2,-1,1,3,"School")
   rect(2,-1,1,3,"School")
  13:
   rect(-1,0,3,1,"Library",2)
   rect(0,0,1,1,"University",4)
  14:
   rect(-3,0,7,1,"Path",0)
   rect(-2,-2,2,2,"House")
   rect(1,-1,1,1,"House",2)
   rect(2,-2,2,2,"Garden",0)
   rect(-1,1,3,1,"Garden",0)
 return cells
