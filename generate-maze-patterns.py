from PIL import Image, ImageDraw
from pathlib import Path
import math, json
# Original, small-format kawaii tile illustrations. Supersample for clean edges.
S=3; T=64; atlas=Image.new('RGB',(8*T,9*T),'#d7c8e8')
patterns=[]
INK='#403447'; WHITE='#fff8ed'; PINK='#f493ab'
def start(bg):
 global im,d
 im=Image.new('RGB',(T*S,T*S),bg); d=ImageDraw.Draw(im)
def box(b):return tuple(round(x*S) for x in b)
def ell(b,fill,outline=None,w=1):d.ellipse(box(b),fill,outline,width=round(w*S))
def rect(b,fill,outline=None,w=1):d.rectangle(box(b),fill,outline,width=round(w*S))
def rr(b,r,fill,outline=None,w=1):d.rounded_rectangle(box(b),round(r*S),fill,outline,width=round(w*S))
def poly(p,fill,outline=None,w=1):
 pts=[(round(x*S),round(y*S)) for x,y in p]; d.polygon(pts,fill)
 if outline:d.line(pts+[pts[0]],outline,width=round(w*S),joint='curve')
def ln(p,c,w=2):d.line([(round(x*S),round(y*S)) for x,y in p],c,width=round(w*S),joint='curve')
def arc(b,a,z,c,w=2):d.arc(box(b),a,z,c,width=round(w*S))
def face(x=32,y=35,closed=False):
 if closed:
  arc((x-11,y-3,x-4,y+3),0,180,INK,1.8);arc((x+4,y-3,x+11,y+3),0,180,INK,1.8)
 else:
  ell((x-9,y-3,x-5,y+1),INK);ell((x+5,y-3,x+9,y+1),INK)
 arc((x-4,y-1,x+4,y+5),0,180,INK,1.4);ell((x-15,y+2,x-10,y+5),PINK);ell((x+10,y+2,x+15,y+5),PINK)
def star(x,y,r,fill,outline=None,n=5):
 pts=[]
 for i in range(2*n):
  a=-math.pi/2+i*math.pi/n; q=r if i%2==0 else r*.46;pts.append((x+q*math.cos(a),y+q*math.sin(a)))
 poly(pts,fill,outline,1.6)
def heart(x,y,r,fill):
 ell((x-r,y-r*.63,x,y+r*.25),fill);ell((x,y-r*.63,x+r,y+r*.25),fill);poly([(x-r,y),(x+r,y),(x,y+r)],fill)
def bow(x,y,r,c):
 poly([(x,y),(x-r,y-r*.65),(x-r,y+r*.65)],c,INK,1);poly([(x,y),(x+r,y-r*.65),(x+r,y+r*.65)],c,INK,1);ell((x-3,y-3,x+3,y+3),c,INK)
def leaf(x,y,rx,ry,c):
 ell((x-rx,y-ry,x+rx,y+ry),c,INK,1.2);ln([(x,y-ry+3),(x,y+ry-3)],'#d9f5b0',1.2)
def add(id,name,cat):
 i=len(patterns);atlas.paste(im.resize((T,T),Image.Resampling.LANCZOS),((i%8)*T,(i//8)*T))
 patterns.append([id,name,cat])
food='food';animal='animals';nature='nature';texture='textures'
# Food
start('#e9b5d5');ell((7,7,57,57),'#bb733e',INK,2);ell((9,9,55,49),'#f56eaa',INK,1.5);ell((23,23,41,41),'#e9b5d5',INK,1.5)
for x,y,c in [(17,19,'#fff2a1'),(37,13,'#fff'),(46,27,'#88f1dd'),(17,39,'#b4f1ff'),(38,45,'#fef5c0'),(26,12,'#b995fa')]:ln([(x,y),(x+3,y-2)],c,2.4)
add('donut','Gogoși',food)
start('#b9edb7');poly([(6,15),(58,15),(32,57)],'#4bb36f',INK,2);poly([(11,15),(53,15),(32,49)],'#fa687d');poly([(11,15),(53,15),(32,43)],'#f9506a')
for x,y in [(22,22),(35,22),(42,23),(29,32),(35,38)]:ell((x-1.6,y-2,x+1.6,y+2),INK)
add('watermelon','Pepene',food)
start('#fee2a4');rr((28,42,36,59),3,'#c38b50',INK);rr((16,6,48,48),13,'#ec92b5',INK,2);rr((19,10,45,24),6,'#ffe0e8');face(32,34);add('popsicle','Înghețată pe băț',food)
start('#f6c6d6');poly([(17,30),(47,30),(32,58)],'#d6a05d',INK,2);ln([(23,37),(37,49)],'#986a43',1.8);ln([(40,37),(29,49)],'#986a43',1.8);ell((12,8,52,39),'#fbf2ad',INK,2);face(32,25);add('icecream','Cornet',food)
start('#bae5d2');ell((8,27,56,55),'#91d5ab',INK,2);ell((13,12,51,50),'#fff3ea',INK,2);face(32,33);ell((23,17,30,22),'#fff');add('mochi','Mochi',food)
start('#c9e8cf');rr((11,16,53,54),10,'#293c3d',INK,2);ell((11,9,53,39),'#f9f5df',INK,2);ell((22,16,42,32),'#ec8e84');ell((29,17,37,29),'#82bf7e');face(32,43);add('maki','Sushi / Maki',food)
start('#d9c6eb');poly([(32,7),(9,45),(12,54),(52,54),(55,45)],WHITE,INK,2);rr((24,36,40,54),3,'#374f4b');face(32,28);add('onigiri','Onigiri',food)
start('#ffcfdd');poly([(11,22),(15,12),(32,10),(49,12),(53,22),(47,41),(32,57),(17,41)],'#ef5b70',INK,2);poly([(32,17),(14,7),(25,9),(31,3),(37,10),(50,7)],'#4caa69',INK,1.5)
for x,y in [(20,24),(36,23),(44,31),(23,38),(32,49)]:ell((x-1,y-2,x+1,y+2),'#fff2ba')
add('strawberry','Căpșuni',food)
start('#f4d0b1');ln([(18,31),(31,8),(45,32)],'#477846',3);leaf(40,11,11,5,'#8bd478');ell((9,26,34,52),'#cc4562',INK,2);ell((32,28,57,54),'#ec5d78',INK,2);ell((13,30,21,35),'#ffc9ca');add('cherries','Cireșe',food)
start('#d9e7a5');poly([(32,4),(24,9),(11,33),(10,46),(17,56),(47,56),(54,46),(53,33),(40,9)],'#528a52',INK,2);ell((17,20,47,51),'#b6d976');ell((21,32,43,53),'#8f5a3d',INK,2);face(32,26);add('avocado','Avocado',food)
start('#c2e9cc');ell((7,7,57,57),'#f3bf42',INK,2);ell((12,12,52,52),'#ffed93','#fff7cc',2)
for a in range(0,360,60):ln([(32,32),(32+18*math.cos(a),32+18*math.sin(a))],'#fff9d8',2)
ell((29,29,35,35),'#fff9d8');add('lemon','Lămâie',food)
start('#f4c996');ell((9,43,55,56),'#fff4d8',INK);ell((42,24,58,43),'#fff4d8',INK,2);ell((46,28,54,39),'#f4c996');rr((9,21,48,49),10,'#faf0ce',INK,2);ell((10,16,48,30),'#bb7652',INK,1.5);arc((20,4,30,20),90,270,'#fff6df',2);arc((33,2,43,17),90,270,'#fff6df',2);face(29,38);add('tea','Ceai',food)
start('#c7d7fa');ln([(38,26),(45,5),(54,5)],'#e98f9f',5);poly([(13,17),(51,17),(46,58),(18,58)],'#e9bc8f',INK,2);rr((10,13,54,23),4,'#fff0d9',INK,2)
for x,y in [(23,46),(34,48),(42,40),(29,55),(43,53)]:ell((x-3,y-3,x+3,y+3),'#684837')
face(32,32);add('boba','Boba tea',food)
start('#e4c5ab');rr((12,17,51,55),8,'#f4f0e2',INK,2);ell((43,25,60,44),'#f4f0e2',INK,2);ell((47,29,55,39),'#e4c5ab');ell((12,10,51,32),'#9d6349',INK,2);heart(32,19,11,'#fff3d4');face(31,40);add('coffee','Cafea cu spumă',food)
start('#c8b7f4');poly([(13,31),(51,31),(45,56),(19,56)],'#b77a48',INK,2);ln([(25,37),(28,54)],'#f5cf93',2);ln([(39,37),(36,54)],'#f5cf93',2);ell((9,17,55,41),'#ffa8cb',INK,2);ell((16,7,48,32),'#f8bad6',INK,2);ell((26,3,38,15),'#e26f82',INK);face(32,26);add('cupcake','Brioșe',food)
start('#f7d8a1');ell((6,6,58,58),'#d09954',INK,2);ell((10,9,53,53),'#f4bf74')
for x,y in [(18,19),(37,15),(43,33),(25,42),(14,36),(38,49),(28,26)]:rr((x-3,y-3,x+3,y+3),2,'#79503e')
add('cookie','Fursecuri',food)
# Original animals and mascots
start('#efd2ad');rr((10,18,53,55),14,'#b98158',INK,2);ell((12,14,24,26),'#a46b46',INK,1.4);ell((40,14,52,26),'#a46b46',INK,1.4);rr((12,23,52,53),12,'#c69669');rr((20,36,44,51),9,'#e0b48d');face(32,33);ell((25,3,39,17),'#f4a43d',INK,1.4);leaf(36,4,5,2,'#75ae63');add('capybara','Capibara cu portocală',animal)
start('#c8e3dd');rr((19,8,28,30),4,WHITE,INK,2);rr((36,8,45,30),4,WHITE,INK,2);ell((11,20,53,58),WHITE,INK,2)
for x,y in [(15,25),(24,20),(35,20),(45,25)]:ell((x-6,y-5,x+6,y+7),WHITE,INK,1.2)
rr((17,29,47,52),12,'#edc9a7');face(32,38);add('alpaca','Alpaca',animal)
start('#c1dfb3');ell((8,21,56,56),'#80bd70',INK,2);ell((11,15,28,33),'#80bd70',INK,2);ell((36,15,53,33),'#80bd70',INK,2);ell((17,22,22,27),INK);ell((42,22,47,27),INK);face(32,41);rr((28,12,36,23),3,'#ffe6c0',INK);poly([(17,14),(20,6),(32,2),(44,6),(47,14)],'#df5f6e',INK,1.5);ell((24,6,29,10),WHITE);ell((35,7,40,11),WHITE);add('frog','Broscuță cu ciupercă',animal)
start('#c5dbf3');ell((10,6,54,57),'#40536c',INK,2);ell((18,20,46,54),WHITE);ell((16,15,31,34),WHITE);ell((33,15,48,34),WHITE);ell((23,22,27,27),INK);ell((37,22,41,27),INK);poly([(27,30),(37,30),(32,37)],'#ecae5f',INK);ell((15,50,30,58),'#ecae5f',INK);ell((34,50,49,58),'#ecae5f',INK);add('penguin','Pinguini',animal)
start('#d9edbd');ell((8,7,27,26),'#303741',INK);ell((37,7,56,26),'#303741',INK);ell((8,15,56,56),WHITE,INK,2);ell((16,27,29,40),'#303741');ell((35,27,48,40),'#303741');ell((21,29,25,33),WHITE);ell((39,29,43,33),WHITE);ell((28,39,36,43),INK);arc((27,40,37,49),0,180,INK);add('panda','Urși panda',animal)
start('#f4d7a8');poly([(11,6),(26,21),(11,38)],'#c28049',INK,2);poly([(53,6),(38,21),(53,38)],'#c28049',INK,2);ell((9,17,55,56),'#e5a56a',INK,2);poly([(32,20),(24,34),(15,47),(32,54),(49,47),(40,34)],WHITE);face(32,35);add('corgi','Căței corgi',animal)
start('#e2c6e7');ell((7,26,57,55),'#bba2c6',INK,2);poly([(10,13),(23,24),(9,33)],'#bba2c6',INK,2);poly([(35,13),(42,33),(24,25)],'#bba2c6',INK,2);ell((7,21,42,49),'#cbb6d7',INK,2);face(24,35,True);arc((35,29,53,49),-70,235,INK,2);add('sleepycat','Pisici dormind',animal)
start('#fae3aa');ell((10,12,30,32),'#e8f4fa',INK,1.5);ell((34,12,54,32),'#e8f4fa',INK,1.5);ell((11,22,53,52),'#f7cd4c',INK,2);rect((25,24,31,50),'#655044');rect((35,25,41,49),'#655044');ell((12,25,26,49),'#f7cd4c');ell((15,33,19,37),INK);ell((22,33,26,37),INK);ln([(15,24),(9,15)],INK,2);add('bee','Albinuțe',animal)
start('#c5e0b2');ell((10,14,54,57),'#e15e6e',INK,2);ell((21,5,43,25),'#463e44',INK,1.5);ln([(32,23),(32,55)],INK,2)
for x,y in [(21,31),(43,31),(20,45),(44,45)]:ell((x-4,y-4,x+4,y+4),'#463e44')
ell((25,12,28,15),WHITE);ell((36,12,39,15),WHITE);add('ladybug','Buburuze',animal)
start('#f5c2dc');rr((18,5,29,29),5,'#ffe9df',INK,2);rr((36,5,47,29),5,'#ffe9df',INK,2);ell((9,20,55,56),'#fff0e7',INK,2);face(32,37);bow(44,23,9,'#d58ac4');add('bowbunny','Iepuraș cu fundiță',animal)
start('#d7cbed');poly([(8,9),(24,22),(12,39)],'#9478be',INK,2);poly([(56,9),(40,22),(52,39)],'#9478be',INK,2);ell((11,20,53,55),'#aa8acb',INK,2);poly([(13,34),(32,51),(51,34),(42,54),(22,54)],'#efe0f4');face(32,36);star(32,23,5,'#fdde85');add('moonfox','Vulpiță lunară',animal)
start('#cbebf0');ell((4,26,22,47),'#a6c5e8',INK,2);ell((42,26,60,47),'#a6c5e8',INK,2);ell((11,14,53,56),'#fff0df',INK,2);face(32,34);ell((24,7,40,20),'#cde8ed',INK,1.2);add('cloudpup','Cățeluș nor',animal)
start('#e2d4f1');ell((11,17,53,58),'#85d5c9',INK,2);poly([(30,5),(21,23),(35,19),(30,35),(47,12),(33,16)],'#ffda78',INK,1.6);face(32,42);add('sparkpet','Creatură electrică',animal)
start('#f3c7d9');ell((9,22,55,56),'#ff93b9',INK,2);ell((24,8,40,30),'#ff93b9',INK,2);heart(32,18,7,'#fff2f8');face(32,36);add('bubblepet','Biluță roz',animal)
start('#d4d7ed');ell((8,13,25,30),'#ad8d68',INK,2);ell((39,13,56,30),'#ad8d68',INK,2);ell((9,22,55,55),'#bca17d',INK,2);rr((20,33,44,49),8,'#f4d7ab');face(32,37,True);add('sleepybear','Urs somnoros',animal)
start('#e4c9f3');poly([(10,48),(12,28),(24,32),(32,12),(42,29),(53,25),(57,48),(48,55),(16,55)],'#aa82e2',INK,2);face(32,38);ell((20,28,26,33),'#e1c4ff');add('jelly','Jeleu zâmbitor',animal)
start('#b9dcf1');poly([(32,5),(19,22),(9,39),(10,48),(17,55),(32,59),(47,55),(54,48),(55,39),(45,22)],'#6fbbe7',INK,2);face(32,41);ell((17,28,24,38),'#d5f6ff');add('droplet','Stropi',animal)
start('#d4c6ec');poly([(9,52),(9,31),(13,19),(22,11),(32,8),(42,11),(51,19),(55,31),(55,52),(47,47),(39,55),(32,49),(25,55),(17,47)],WHITE,INK,2);face(32,34);add('ghost','Fantome',animal)
# Nature
start('#b9dbe9');ell((7,29,57,51),WHITE,INK,2);ell((13,20,35,47),WHITE,INK,2);ell((26,12,48,47),WHITE,INK,2);rr((12,29,52,49),9,WHITE);face(32,37);add('cloud','Norișori',nature)
start('#cfd9ec')
for off,c in [(0,'#e98da5'),(5,'#f9c38b'),(10,'#fbe39a'),(15,'#8bd9b2'),(20,'#a2b9ec')]:arc((5+off,6+off,59-off,60-off),180,360,c,5)
ell((3,33,23,45),WHITE);ell((41,33,61,45),WHITE);add('rainbow','Curcubeu pastel',nature)
start('#d7ebbb');rr((23,25,41,57),6,'#fff0cc',INK,2);poly([(6,29),(10,16),(22,6),(42,6),(54,16),(58,29)],'#e76169',INK,2);ell((15,18,23,26),WHITE);ell((29,9,36,16),WHITE);ell((41,20,50,27),WHITE);add('mushroom','Ciupercuțe',nature)
start('#aeb6e6');star(32,32,25,'#ffde81',INK);face(32,34);add('star','Stele',nature)
start('#9ba8dc');ell((9,7,55,55),'#ffde91',INK,2);ell((25,2,61,42),'#9ba8dc');star(48,15,7,'#fff5cd');star(20,25,3,'#fff5cd');add('moon','Semiluni',nature)
start('#a9a9dc');ell((12,11,52,51),'#d694d8',INK,2);arc((4,21,60,44),0,180,'#f9d79c',5);arc((4,21,60,44),180,360,'#a675b8',3);arc((20,15,47,37),0,180,'#f4c1e4',2);add('planet','Planete cu inele',nature)
def flower(petal,center,bg,n=8):
 start(bg)
 for i in range(n):
  a=i*math.tau/n;x=32+16*math.cos(a);y=32+16*math.sin(a);ell((x-9,y-9,x+9,y+9),petal,INK,1.2)
 ell((22,22,42,42),center,INK,1.5)
flower(WHITE,'#edbf53','#badeb4');add('daisy','Margarete',nature)
start('#b9dcb6');ln([(32,28),(32,58)],'#4a9860',4);poly([(32,48),(10,36),(15,54),(32,58)],'#6ab776',INK,1.1);poly([(32,48),(54,36),(49,53),(32,58)],'#6ab776',INK,1.1);poly([(12,9),(24,18),(32,6),(41,18),(52,9),(49,28),(41,38),(23,38),(15,27)],'#ee82aa',INK,2);add('tulip','Lalele',nature)
flower('#fcaac7','#ffe3aa','#f1c1d9',5);add('sakura','Sakura',nature)
start('#c6e3ba');poly([(32,6),(15,10),(6,26),(10,45),(27,58),(44,54),(57,38),(53,16)],'#4a9b70',INK,2);ln([(32,7),(32,57)],'#d1f1b1',2)
for y in [20,32,43]:ln([(32,y+4),(11,y-6)],'#c6e3ba',3);ln([(32,y+4),(53,y-6)],'#c6e3ba',3)
add('monstera','Monstera',nature)
start('#edc99f');rr((25,5,40,43),7,'#73bc83',INK,2);rr((10,19,25,35),6,'#73bc83',INK,2);rr((39,14,54,32),6,'#73bc83',INK,2);poly([(14,38),(50,38),(45,58),(19,58)],'#d68a74',INK,2);rr((12,36,52,45),3,'#e5a08a',INK);face(32,49);add('cactus','Cactuși',nature)
start('#c7d9c4');poly([(13,38),(51,38),(46,57),(18,57)],'#d4a2b9',INK,2)
for x,y in [(20,27),(29,15),(38,17),(45,28),(32,29)]:ell((x-9,y-10,x+9,y+10),'#87c39b',INK,1.3)
add('succulent','Suculente',nature)
start('#f1d3f0');ell((5,11,31,36),'#e88dc2',INK,2);ell((33,11,59,36),'#e88dc2',INK,2);ell((9,31,30,53),'#b399e0',INK,2);ell((34,31,55,53),'#b399e0',INK,2);rr((28,17,36,50),4,'#58456b');ln([(29,20),(23,10)],INK,2);ln([(35,20),(41,10)],INK,2);add('butterfly','Fluturi',nature)
start('#bde3e5');poly([(32,56),(6,31),(8,17),(20,8),(32,11),(44,8),(56,17),(58,31)],'#f5b5ba',INK,2)
for x in [9,20,32,44,55]:ln([(32,53),(x,18 if x in (9,55) else 12)],'#c77c91',2)
add('shell','Scoici',nature)
start('#a9d8e5');star(32,32,26,'#eca76f',INK);face(32,33);ell((30,13,33,16),'#ffdfb1');ell((44,26,47,29),'#ffdfb1');add('starfish','Stele de mare',nature)
# Textures
start('#fff1ea')
for x in range(0,64,16):rect((x,0,x+7,64),'#eda6b4')
for y in range(0,64,16):
 rect((0,y,64,y+7),'#eda6b4')
 for x in range(0,64,16):rect((x,y,x+7,y+7),'#bd5e79')
add('gingham','Carouri picnic',texture)
start('#bd7d88')
for x in [6,33,53]:rect((x,0,x+7,64),'#655464');rect((x+3,0,x+4,64),'#e4baaa')
for y in [6,33,53]:rect((0,y,64,y+7),'#655464');rect((0,y+3,64,y+4),'#e4baaa')
add('tartan','Tartan',texture)
start('#fbf3e7')
for p in [[(-4,8),(13,1),(24,11),(17,24),(4,27),(-4,18)],[(36,0),(60,0),(64,19),(49,28),(33,19)],[(12,46),(21,35),(34,38),(41,52),(31,64),(15,64)],[(50,39),(65,36),(65,64),(52,56)]]:poly(p,'#413943')
add('cow','Pete de vacă',texture)
start('#e5b678')
for x,y,r in [(8,8,7),(35,11,8),(55,29,7),(18,32,7),(38,48,8),(5,57,6),(61,60,8)]:
 ell((x-r,y-r,x+r,y+r),'#9a603f',INK,2.5);ell((x-r*.45,y-r*.4,x+r*.45,y+r*.4),'#d88b56')
add('leopard','Leopard',texture)
start('#f4edf1')
for i in [-14,3,20,37,54,71]:poly([(i,0),(i+8,0),(i+18,18),(i+4,40),(i+13,64),(i+3,64),(i-7,40),(i+9,17)],'#4b3b50')
add('zebra','Zebră',texture)
start('#c6b7ef')
for j,c in [(6,'#d475bb'),(25,'#fce4c3'),(44,'#83d4d9'),(63,'#d475bb')]:
 ln([(x,j+5*math.sin(x*math.tau/32)) for x in range(-2,67)],c,8)
add('wavy','Dungi unduite',texture)
start('#88b5d9')
for y in [7,27,47,67]:
 for x in [-12,8,28,48,68]:
  arc((x-15,y-15,x+15,y+15),180,360,'#f4f0dc',2.2);arc((x-10,y-10,x+10,y+10),180,360,'#d4e4ee',2)
add('waves','Valuri japoneze',texture)
start('#f5bfd5')
for x,y in [(16,15),(48,15),(32,39),(0,39),(64,39),(16,63),(48,63)]:heart(x,y,9,'#b95d8e')
add('hearts','Inimioare',texture)
start('#f1c8dc')
for x,y in [(16,15),(48,15),(32,45)]:bow(x,y,12,'#d689aa')
add('bows','Fundițe',texture)
start('#b8b0e1')
for x,y,r in [(16,16,10),(43,15,6),(40,42,12),(12,49,5),(58,59,6)]:star(x,y,r,'#fff1c4',None,4)
add('sparkles','Sclipici',texture)
start('#e6c1a8')
for y in range(0,64,16):
 for x in range(-16 if (y//16)%2 else 0,64,32):rr((x+1,y+1,x+30,y+14),2,'#b87577')
add('brick','Cărămizi',texture)
start('#a8d7ce')
for row,y in enumerate(range(0,80,16)):
 for x in range(-16 if row%2 else 0,80,24):
  arc((x-12,y-17,x+12,y+7),0,180,'#4d9f9e',3);arc((x-8,y-13,x+8,y+3),0,180,'#e9f4d4',2)
add('scales','Solzi',texture)
start('#e0d0b3');poly([(5,13),(30,19),(32,52),(5,44)],'#fff4dc',INK,2);poly([(59,13),(34,19),(32,52),(59,44)],'#fff4dc',INK,2);ln([(32,20),(32,52)],'#a17c6c',2)
for y in [25,31,37]:ln([(10,y-2),(25,y+2)],'#b49785',1.5);ln([(39,y+2),(54,y-2)],'#b49785',1.5)
add('books','Cărți deschise',texture)
start('#c8b7e0')
for x,y,c in [(15,30,'#675596'),(41,49,'#9b5d9c')]:ell((x-7,y-4,x+4,y+5),c);ln([(x+3,y),(x+3,y-20),(x+14,y-14)],c,4)
add('music','Note muzicale',texture)
start('#e6c2d5');rr((7,8,57,57),4,'#9f86b4',INK,2);rect((19,9,47,28),'#e6ddeb',INK);rect((35,11,43,24),'#8f83a0');rr((17,34,47,55),2,'#fff0e7',INK);ln([(23,41),(41,41)],'#c0a3b8',2);add('disk','Dischete retro',texture)
start('#c6d7eb');rr((5,13,59,51),6,'#bc8cba',INK,2);rr((13,20,51,38),4,'#f8eaca',INK);ell((17,23,29,35),'#6b6179');ell((35,23,47,35),'#6b6179');ell((21,27,25,31),WHITE);ell((39,27,43,31),WHITE);poly([(15,49),(20,41),(44,41),(49,49)],'#7e688b',INK);add('cassette','Casete retro',texture)
assert len(patterns)<=72
atlas.save('assets/maze-patterns.png',optimize=True)
p=Path('src/maze-styles.js')
js="""// Original offline tile atlas. Everything is bundled locally.
export const MAZE_CATEGORIES=[['colors','Culori'],['food','Dulciuri'],['animals','Animale'],['nature','Natură'],['textures','Texturi']];
export const MAZE_PATTERNS="""+json.dumps(patterns,ensure_ascii=False,separators=(',',':'))+""".map(([id,name,category],index)=>({id,name,category,index}));
export const MAZE_SWATCHES=['#b9a2ff','#ff8eb2','#ffbb77','#ffe37f','#9ce6b6','#76dce2','#81a9ff','#ffffff','#7856d4','#eb5f77','#34aa91','#345184'];
export const DEFAULT_MAZE_APPEARANCE={mode:'rainbow',color:'#b9a2ff',pattern:'donut'};
export const patternById=id=>MAZE_PATTERNS.find(p=>p.id===id);
export const validColor=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
export function normalizeMazeAppearance(value){
 const color=validColor(value?.color)?value.color.toLowerCase():DEFAULT_MAZE_APPEARANCE.color;
 const pattern=patternById(value?.pattern)?.id||DEFAULT_MAZE_APPEARANCE.pattern;
 const mode=['rainbow','solid','pattern'].includes(value?.mode)?value.mode:DEFAULT_MAZE_APPEARANCE.mode;
 return {mode,color,pattern};
}
export function patternPosition(id){
 const i=patternById(id)?.index??0;
 return `${(i%8)*100/7}% ${Math.floor(i/8)*100/8}%`;
}
export function appearanceStyle(appearance){
 const a=normalizeMazeAppearance(appearance);
 return `--maze-solid:${a.color};--maze-pattern-pos:${patternPosition(a.pattern)}`;
}
export const appearanceName=a=>a.mode==='pattern'?patternById(a.pattern).name:a.mode==='solid'?a.color.toUpperCase():'Multicolor';
export function hexToRgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
export function rgbToHex(values){
 if(values.length!==3||values.some(v=>String(v).trim()===''||!Number.isInteger(Number(v))||Number(v)<0||Number(v)>255))return null;
 return '#'+values.map(v=>Number(v).toString(16).padStart(2,'0')).join('');
}
"""
# JavaScript template literals need literal interpolation markers.
p.write_text(js,encoding='utf-8')
print(len(patterns), 'patterns',Path('assets/maze-patterns.png').stat().st_size,'bytes')
