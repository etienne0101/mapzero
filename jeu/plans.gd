extends RefCounted
const NAMES=["Rue des Tisserands","Maison à galerie","École du bourg","Grande bibliothèque","Jardin suspendu","Cour des Arts","Marché couvert","Atelier du papier","Université des quatre ailes","Clos des vignes","Place du marché","Maison en gradins","Collège en U","Tour des archives","Hameau du verger"]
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
   rect(-4,1,9,1,"Chemin",0)
   rect(-3,-1,2,2,"Maison",2)
   rect(0,0,2,1,"Marché")
   rect(2,-2,1,3,"Papeterie")
   rect(1,-2,1,2,"Jardin",0)
   rect(-2,2,2,1,"École")
  1:rect(-2,0,4,1,"Maison",2)
  2:
   rect(-1,-1,3,2,"École",2)
   rect(-1,1,3,1,"Chemin",0)
   rect(2,-1,1,3,"Jardin",0)
  3:
   rect(-1,-1,3,3,"Bibliothèque")
   rect(-1,-2,3,1,"Bibliothèque",2)
  4:
   rect(-1,-1,3,3,"Bibliothèque")
   ring(3,"Bibliothèque",2)
  5:ring(3,"École",1)
  6:rect(-2,-1,4,2,"Marché")
  7:
   rect(-2,0,3,1,"Papeterie",2)
   rect(1,0,1,1,"Papeterie")
   rect(-2,-1,4,1,"Jardin",0)
  8:
   rect(-1,-1,3,3,"Université")
   ring(5,"Université",2)
  9:
   rect(-1,-1,3,3,"Jardin",0)
   rect(-2,-2,4,1,"Maison",2)
   rect(-2,-1,1,3,"Maison")
   rect(2,-1,1,3,"Mur",0)
  10:
   rect(-2,-2,5,5,"Chemin",0)
   rect(-2,-2,5,1,"Marché")
   rect(-2,-1,1,3,"Marché")
   rect(2,-1,1,3,"Marché")
   rect(0,0,1,1,"Jardin",0)
  11:
   rect(-1,-1,3,3,"Maison")
   rect(-1,-1,3,1,"Maison",2)
   rect(-1,-1,1,1,"Maison",3)
  12:
   rect(-2,-2,5,1,"École",2)
   rect(-2,-1,1,3,"École")
   rect(2,-1,1,3,"École")
  13:
   rect(-1,0,3,1,"Bibliothèque",2)
   rect(0,0,1,1,"Université",4)
  14:
   rect(-3,0,7,1,"Chemin",0)
   rect(-2,-2,2,2,"Maison")
   rect(1,-1,1,1,"Maison",2)
   rect(2,-2,2,2,"Jardin",0)
   rect(-1,1,3,1,"Jardin",0)
 return cells
