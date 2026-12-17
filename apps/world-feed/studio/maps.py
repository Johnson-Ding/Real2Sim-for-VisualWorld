"""Create tileable architectural materials and original shop artwork."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import random, math, numpy as np
D=Path('studio/maps');D.mkdir(exist_ok=True)
random.seed(583); np.random.seed(43)
R=random.uniform; pick=random.choice; pi=math.pi
def save(im,name,grain=0):
    if grain:
        w,h=im.size
        a=np.asarray(im).astype(float)
        for s,t,g in [(w,h,grain),(w//4,h//4,grain*.58),(w//42,h//42,grain*.52),(12,12,grain*.48)]:
            a+=np.asarray(Image.fromarray(np.random.randn(t,s).astype('f')).resize((w,h)))[:,:,None]*g
        im=Image.fromarray(a.clip(0,255).astype('uint8'))
    im.save(D/(name+'.png' if im.mode=='RGBA' else name+'.jpg'),quality=94,subsampling=0)
def vary(col,v):
    return tuple(int(i+v) for i in col)
for name,n,m,col in [('pave',5,10,(181,174,158)),('brick',8,24,(154,81,53)),('stone',5,13,(207,188,157)),('setts',9,16,(117,110,102))]:
    im=Image.new('RGB',(1024,1024),(157,137,113) if name=='brick' else (91,84,75));dr=ImageDraw.Draw(im)
    for row in range(m):
        for i in range(-1,n):
            x=(i+row%2*.5)*1024/n;y=row*1024/m
            c=vary(col,R(-20,18) if name in ['brick','setts'] else R(-7,7))
            dr.rounded_rectangle((x,y,x+1024/n-2,y+1024/m-2),4,vary(c,-23))
            dr.rounded_rectangle((x+2,y+2,x+1024/n-3,y+1024/m-3),3,c,outline=vary(c,15),width=2)
    save(im,name,8)
im=Image.new('RGB',(1024,512),(174,110,62));dr=ImageDraw.Draw(im)
for i in range(820):
    y=R(0,512);x=R(-300,800)
    dr.line([(x+j*11,y+math.cos((x+j*11)/107+y*.015)*2+R(0,.7)) for j in range(int(R(6,60)))],vary((174,110,62),R(-35,28)),width=1)
save(im,'oak',5)
def text(dr,x,y,txt,f,size,color,w):
    while True:
        font=ImageFont.truetype('/System/Library/Fonts/Supplemental/'+f+'.ttf',size)
        if font.getlength(txt)<w: break
        size-=2
    dr.text((x,y),txt,font=font,anchor='mm',fill=color)
for name,title,sub,bg in [
('borough','BOROUGH MARKET','L O N D O N     •     S E 1','#103b32'),('orchard','THE ORCHARD','S E A S O N A L   F R U I T','#28543a'),
('bakery','BREAD & BUTTER','S O U R D O U G H   •   P A S T R Y','#80332a'),
('books','RIVER BOOKS','P R I N T S    &    P A P E R','#234252'),('atelier','STUDIO   07','O B J E C T S    F O R    L I V I N G','#693228'),
('florist','BLOOM','F L O W E R   M A R K E T','#4e4832'),('coffee','CAFÉ   03','C O F F E E    /    R O A S T E R S','#243737'),
('gallery','RIVER GALLERY','E X H I B I T I O N S','#273943'),('art','Oō    ART BOOKS','T I A N M U L I     /     0 1','#26312d'),
('produce','GREENGROCERS','L O C A L    •    F R E S H','#2f4134')]:
    im=Image.new('RGB',(1536,384),bg);dr=ImageDraw.Draw(im)
    for j in (10,22):dr.rectangle((j,j,1536-j,384-j),outline='#dfbd79',width=4 if j==10 else 2)
    text(dr,768,150,title,'Georgia Bold',182,'#ffefc9',1400)
    text(dr,768,289,sub,'Arial Bold',56,'#efc47d',1370)
    for j in [51,1485]:
        for k in [51,333]:dr.ellipse((j-8,k-8,j+8,k+8),'#ecd097')
    save(im,name)
im=Image.new('RGB',(768,1024),'#192925');dr=ImageDraw.Draw(im)
dr.rectangle((18,18,750,1006),outline='#d9ba83',width=5)
text(dr,384,151,'Coffee','Georgia Italic',157,'#edcd96',710)
text(dr,384,311,'S I N G L E    O R I G I N','Arial Bold',39,'#ecead9',689)
for i,s in enumerate(['Espresso       3.00','Flat white     4.00','Cold brew    4.50','Mocha          5.00']):
    text(dr,384,476+i*112,s,'Georgia',68,'#fff6e7',670)
save(im,'menu',4)
# Compound, translucent leaf sprays with divided blades and midribs.
im=Image.new('RGBA',(512,512),(94,129,46,0));dr=ImageDraw.Draw(im)
def vec(a,s):return np.array([math.cos(a),math.sin(a)])*s
for i in range(11):
    a=-pi/2+R(-1.25,1.25); center=np.array([256,325])+vec(a,R(94,234))
    dr.line([(256,508),(256,325),tuple(center)],(100,90,49),3)
    for j in range(21):
        angle=R(0,2*pi);p=center+vec(angle,R(0,90))
        d=vec(angle,R(27,75));b=vec(angle+pi/2,R(8,19))
        c=pick([(102,133,42),(168,181,55),(77,104,45),(117,156,49),(139,161,49),(61,90,42)])
        dr.line([tuple(center),tuple(p)],(106,107,49),2)
        for side in [-1,1]:dr.polygon([tuple(v) for v in (p,p+.25*d+side*b*.8,p+.49*d+side*b,p+d)],vary(c,side*8))
        dr.line([tuple(p),tuple(p+.8*d)],vary(c,24),1)
save(im,'spray')
for i,t in enumerate(['£2.50','£1.80','£2.00','£3.50']):
    im=Image.new('RGB',(384,256),'#1d2420');dr=ImageDraw.Draw(im)
    dr.rectangle((8,8,376,248),outline='#e4c182',width=4)
    text(dr,192,100,t,'Georgia Italic',123,'#fff3dc',354)
    text(dr,192,198,'P E R    K G','Arial Bold',39,'#e8cea6',343)
    save(im,'price'+str(i))
