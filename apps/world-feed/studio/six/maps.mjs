import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage()
const maps=await page.evaluate(()=>{
let seed=367;const r=()=> (seed=seed*16807%2147483647)/2147483647
let c=document.createElement('canvas'),g=c.getContext('2d'),out={}
function bg(fill,h=1024){c.width=1024;c.height=h;g.fillStyle=fill;g.fillRect(0,0,1024,h)}
function band(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
function label(t,y,size,color){g.textAlign='center';g.fillStyle=color;g.font='italic 1000 '+size+'px Arial Black, sans-serif';g.fillText(t,512,y,940)}
function save(key,amt=17){let img=g.getImageData(0,0,1024,c.height),d=img.data;for(let i=0;i<d.length;i+=4){let a=(r()-.5)*amt;for(let j=0;j<3;j++)d[i+j]+=a}g.putImageData(img,0,0);out[key]=c.toDataURL('image/jpeg',.92).split(',')[1]}
for(const [key,col,am] of [['dune','#eac28c',24],['sienna','#b55336',24],['slab','#827c75',31],['rope','#deaa62',24],['cedar','#793f29',25],['cliff','#995033',20],['granite','#74706b',30]]){
bg(col)
for(let i=0;i<2500;i++){
let y=r()*1024,x=r()*1024;g.strokeStyle=r()<.55?'#ffe7b01c':'#210e102e';g.lineWidth=r()*2
if(['cedar','rope','cliff'].includes(key)){g.beginPath();g.moveTo(0,y);g.bezierCurveTo(340,y+17,600,y-19,1024,y);g.stroke()}
else {g.beginPath();g.arc(x,y,r()*2,.1,6.2);g.stroke()}
}
save(key,am)
}
bg('#002d42',400)
for(let i=0;i<34;i++){
const x=r()*1024,y=r()*400;g.fillStyle=['#01c2bc','#fecb28','#ff3955','#122240','#fff2c0'][i%5]
g.beginPath();g.moveTo(x,y);g.lineTo(x+410,y-217);g.lineTo(x+53,y+20);g.fill()
}
label('J U A',302,284,'#132343');label('J U A',282,280,'#fff0b9');save('jua')
for(let [key,t,col,b] of [['garage','RIFT   //   COACHWORKS','#12223d','#ffd236'],['route','33   •   NAIROBI','#16162e','#ffffdc'],['posto','IPANEMA   10','#008972','#fff'],['surport','SUR   •   ٠٣','#174345','#efe0aa']]){
bg(col,196);band(10,9,1004,6,b);band(10,181,1004,6,b);label(t,146,128,b);save(key)
}
bg('#9e2721')
for(let i=0;i<18;i++){let y=i*58;band(0,y,1024,10,'#341831');band(0,y+14,1024,6,'#f4d6a4');for(let j=0;j<16;j++){g.save();g.translate(j*64+25,y+38);g.rotate(.7854);band(-13,-13,26,26,i%2?'#edb461':'#371939');band(-6,-6,12,12,'#f6daa9');g.restore()}}
save('rug')
bg('#ffba47')
g.translate(512,512)
for(let i=0;i<32;i++){
 g.rotate(Math.PI/16)
 g.fillStyle=i%2?'#ffffdd17':'#ff742314';g.beginPath();g.moveTo(0,0);g.lineTo(520,0);g.lineTo(510,102);g.fill()
 for(let j=0;j<2;j++){g.beginPath();g.arc(0,0,493-j*11,0,.202);g.lineWidth=j?3:10;g.strokeStyle='#93201d';g.stroke()}
}
for(let i=0;i<5;i++){
 g.rotate(Math.PI*.4);g.save();g.translate(315,0)
 g.strokeStyle='#532a0c';g.lineWidth=5;g.beginPath();g.moveTo(75,-177);g.bezierCurveTo(-75,-50,57,70,-158,133);g.stroke()
 function petal(len,w,col,sh){g.fillStyle=col;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-w,len*.58,-w,len,sh,len);g.bezierCurveTo(w,len*.87,w,len*.74,0,0);g.fill()}
 for(let j=0;j<14;j++){g.save();g.translate(r()*61-38,r()*260-130);g.rotate((r()-.56)*5);petal(62*r()+36,r()*16+7,j%2?'#235d3f':'#527e32',r()*21-9);petal(64,2,'#f6dc8b',1);g.restore()}
 function flower(x,y,S){
 g.save();g.translate(x,y);g.scale(S,S)
 for(let j=0;j<12;j++){
  g.rotate(.5236);let len=r()*19+59
  petal(len,28,j%2?'#ae1a29':'#d92523',r()*15-7);petal(len*.82,16,'#fa4834',6);petal(len*.65,4,'#ff8664',2)
 }
 for(let j=0;j<36;j++){g.rotate(.73);band(0,r()*23,3,4,j%3?'#ffd866':'#6b2b12')}
 g.restore()
 }
 flower(-63,79,.57);flower(60,-88,.43);flower(0,0,1)
 g.restore()
}
save('paper',28)
return out
})
for(let [k,v] of Object.entries(maps))fs.writeFileSync('studio/maps/'+k+'.jpg',Buffer.from(v,'base64'))
await browser.close()
