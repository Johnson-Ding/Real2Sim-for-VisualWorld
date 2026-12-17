import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
for(const width of [390,1366]){
 const p=await browser.newPage({viewport:{width,height:844},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await p.goto(process.env.SITE||'http://127.0.0.1:5342/',{waitUntil:'domcontentloaded',timeout:90000})
 await p.waitForTimeout(1100)
 await p.screenshot({path:'evidence/home'+width+'.jpg'})
 await p.click('header .demo')
 await p.waitForSelector('.deck video[src]',{timeout:90000})
 await p.waitForTimeout(800)
 const before=await p.locator('.deck').getAttribute('data-angle')
 const swipe=async(dx,dy)=>{
  const t=await p.context().newCDPSession(p)
  const touch=(type,x,y)=>t.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
  await touch('touchStart',width/2,400)
  for(let i=1;i<=6;i++)await touch('touchMove',width/2+dx*i/6,400+dy*i/6)
  await touch('touchEnd');await p.waitForTimeout(520);await t.detach()
 }
 await swipe(-120,0)
 assert.notEqual(before,await p.locator('.deck').getAttribute('data-angle'))
 await swipe(0,-160)
 assert.equal(await p.locator('.deck').getAttribute('data-index'),'1')
 await swipe(0,160)
 await swipe(120,0)
 assert.equal(await p.locator('.deck').getAttribute('data-index'),'0')
 await p.click('[aria-label="搜索攻略"]')
 await p.waitForTimeout(450)
 assert.deepEqual(errors,[])
 console.log(width,'PASS')
 await p.close()
}
}finally{await browser.close()}
