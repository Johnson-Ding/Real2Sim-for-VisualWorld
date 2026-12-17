import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const b=await chromium.launch({channel:'chrome',args:['--window-size=390,844','--force-device-scale-factor=1','--enable-gpu','--use-angle=metal','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
const mode=process.argv[2]||'flow',width=+process.argv[3]||390,height=width===320?640:width===390?844:950,desktop=width>500
const url=process.env.WORLD_URL || 'http://127.0.0.1:5292/'
const log={mode,chrome:b.version(),width,height,errors:[],external:[],cases:[]}
const record=!desktop&&width===390&&['flow','desk','shop'].includes(mode)
const size={width,height},ctx=await b.newContext({isMobile:!record&&!desktop,hasTouch:!desktop,viewport:size,deviceScaleFactor:1,...record?{recordVideo:{dir:'evidence',size}}:{}})
const p=await ctx.newPage()
const cdp=await ctx.newCDPSession(p)
p.on('pageerror',e=>log.errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')log.errors.push(m.text())})
p.on('request',r=>{if(![url,'data:','blob:','file:'].some(x=>r.url().startsWith(x)))log.external.push(r.url().slice(0,90))})
p.setDefaultTimeout(5000)
const wait=n=>p.waitForTimeout(n),loc=s=>p.locator(s),btn=name=>p.getByRole('button',{name,exact:true})
const click=async s=>{await (typeof s==='string'?loc(s):s)[desktop?'click':'tap']();await wait(record?650:340)}
const press=name=>click(btn(name)),shot=name=>p.screenshot({path:'evidence/'+width+'-'+name+'.png'})
const touch=async(dx,dy,x=dx<0?width*.8:dx?width*.19:width*.48,y=dy<0?height*.61:dy?height*.28:height*.41)=>{
 const send=(type,a,b)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:a==null?[]:[{x:a,y:b,id:1}]})
 await send('touchStart',x,y)
 for(let i=1;i<=15;i++){await send('touchMove',x+dx*i/15,y+dy*i/15);await wait(17)}
 await send('touchEnd')
}
const read=()=>loc('.deck').evaluate(el=>{
 const i=+el.dataset.index,j=+el.dataset.angle,v=el.querySelectorAll('video')[i*3+j]
 return {i,j,src:v.dataset.file,time:v.currentTime,ready:v.readyState,paused:v.paused,muted:v.muted,frames:v.getVideoPlaybackQuality().totalVideoFrames}
})
const observe=async(i,j,label)=>{
 const start=await read();await wait(record?1140:480);const end=await read()
 console.log(label,start,end);log.cases.push({label,start,end})
 assert.equal(start.i,i);assert.equal(start.j,j);assert.equal(start.paused,false);assert(start.muted);assert(start.ready>=2);assert(end.frames>start.frames);assert.notEqual(end.time,start.time)
}
try{
 if(record)await p.addInitScript(()=>{
  addEventListener('pointerdown',e=>{
   const el=document.createElement('div')
   el.style.cssText='position:fixed;pointer-events:none;z-index:9999;transform:translate(-50%,-50%);width:39px;height:39px;border-radius:50%;border:2px solid white;background:#ffac49aa;box-shadow:0 2px 10px #0005'
   document.body.append(el)
   const move=e=>{el.style.left=e.clientX+'px';el.style.top=e.clientY+'px'}
   move(e);addEventListener('pointermove',move)
   const up=()=>{removeEventListener('pointermove',move);el.style.transition='opacity .33s';el.style.opacity=0;setTimeout(()=>el.remove(),350)}
   addEventListener('pointerup',up,{once:true})
  })
 })
 await p.goto(mode==='offline'?new URL('../Worlds.html',import.meta.url).href:url)
 await wait(510)
 const box=await loc('.phone').boundingBox()
 assert(Math.abs(box.x+box.width/2-width/2)<1)
 if(mode==='flow'||mode==='offline'){
 await observe(0,0,'cold');await shot('world')
 for(const [dx,dy,i,j,label] of [[-202,0,0,1,'left'],[0,-221,1,1,'up'],[200,0,1,0,'right'],[0,220,0,0,'down'],[-19,0,0,0,'short'],[0,140,0,0,'boundary']]){
  if(desktop){await p.mouse.move(width/2,height/2);await p.mouse.wheel(-dx,-dy)}
  else await touch(dx,dy)
  const before=await read()
  await wait(420)
  if(dx&&Math.abs(dx)>32){const from=Number(await loc('.deck').getAttribute('data-sync'));const delta=((await read()).time-from+6)%6;log.cases.push({from,delta});assert(delta<.8)}
  await observe(i,j,label)
 }
 await click('.deck article:not([inert]) .full-photo');const paused=await read();assert(paused.paused)
 await press('列表');await shot('list')
 await press('视频');assert.equal((await read()).time,paused.time)
 await click('.deck article:not([inert]) .full-photo');await observe(0,0,'resume')
 await press('进入 3D');await loc('.view3 canvas').waitFor()
 const frozen=await read();assert(frozen.paused)
 assert(Math.abs(frozen.time-Number(await loc('.movie input').inputValue()))<.12)
 await shot('viewer');await press('返回');await observe(0,0,'3D return')
 }
 if(mode==='desk'){
  const cv=loc('.view3 canvas'),eye=()=>cv.getAttribute('data-eye'),dir=()=>cv.getAttribute('data-direction')
  await press('列表');await press('视频');await press('进入 3D')
  const origin=await eye(),direction=await dir()
  await click('.sit');await wait(630)
  const seated=await eye()
  assert.notEqual(seated,origin)
  await loc('.desk textarea').pressSequentially('水镜庭院 · 整理下周的展览手记',{delay:90})
  await wait(370);await shot('desk');await press('保存到记忆')
  await press('自习');await press('开始专注');await wait(1400)
  await press('暂停专注');await shot('study')
  const timer=await loc('.desk time').textContent();assert.notEqual(timer,'00:00')
  await press('办公');await press('起身');await wait(640)
  assert.equal(await eye(),origin);assert.equal(await dir(),direction)
  await press('返回');await touch(0,-200);await wait(780)
  await press('进入 3D');assert.equal(await loc('.travel').getAttribute('data-world'),'market')
  await press('返回');await press('记忆');await shot('muse')
  await press('上次在天目里坐哪儿');await shot('search')
  await click('.trace button:first-child');await wait(600)
  assert.equal(await eye(),seated);assert.equal(await loc('.desk textarea').inputValue(),'水镜庭院 · 整理下周的展览手记')
  await shot('restored');await press('自习');assert.equal(await loc('.desk time').textContent(),timer)
  await press('返回');await p.reload();await press('记忆');await press('上次在天目里坐哪儿')
  await click('.trace button:first-child')
  assert.equal(await loc('.desk time').textContent(),timer)
  log.cases.push({origin,direction,seated,timer,restored:true})
 }
 if(mode==='shop'){
  await press('评论');const paused=await read()
  await loc('.comments').evaluate(el=>el.scrollTop=el.scrollHeight)
  await loc('.drawer input').fill('想在水边坐一会儿。')
  await press('添加评论');await shot('comments');assert.equal(await read().then(r=>r.time),paused.time)
  await press('关闭');await press('商品列表');await shot('products');await click(loc('.goods').first())
  await press('大号 · 32 cm');await press('加入购物车');await press('放到我家');await click('.lab .sample')
  await shot('try');await click('.labhead button:last-child');await press('关闭')
  await touch(0,-180);await wait(640);await press('评论');assert(!await loc('.comments').innerText().then(s=>s.includes('坐一会儿')))
  await press('关闭');await press('商品列表');await click(loc('.goods').first());await press('加入购物车')
  await click('.labhead button:last-child');await press('关闭')
  await p.reload();await press('我的');await press('购物车');assert.equal(await loc('.cartline').count(),2)
  await click(btn('加一').last());await shot('cart');await press('模拟结算');await press('确认模拟结算')
  await shot('orders');assert.match(await loc('main').innerText(),/497/)
  await press('记忆');await press('拍照建景');await press('拍下照片');await shot('confirm');await press('取消')
  await press('拍照建景');await press('拍下照片');await press('生成世界');await press('添加热点')
  await loc('.lab .tgroup input').fill('第一站');await click('.projection canvas');await press('保存到我的世界')
  await press('我的');await click('.resumeTrip');await loc('.pdot').waitFor();await shot('created')
  log.cases.push({comments:true,cart:true,checkout:497,fakeCamera:true,reopen:true})
 }

 assert.deepEqual(log.errors,[]);assert.deepEqual(log.external,[]);log.passed=true
}catch(e){console.error(e);console.log(log.errors);await shot(mode+'-failure');process.exitCode=1}
finally{
 fs.writeFileSync('evidence/'+width+'-'+mode+'.json',JSON.stringify(log,null,2));await ctx.close()
 if(record){
 const path=await p.video().path()
 execFileSync('ffmpeg',['-y','-loglevel','error','-i',path,'-pix_fmt','yuv420p','-c:v','libx264','-crf','18','-movflags','+faststart','evidence/'+mode+'.mp4'])
 fs.unlinkSync(path)
 }
 await b.close()
}
