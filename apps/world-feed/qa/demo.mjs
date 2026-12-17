import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 p.setDefaultTimeout(15000)
 await p.goto(process.env.URL||'http://localhost:5341/')
 const click=ar=>p.locator('[aria-label="'+ar+'"]:visible').first().click()
 const wait=ms=>p.waitForTimeout(ms)
 await p.waitForSelector('.deck video[src]');await wait(750)
 await p.screenshot({path:'evidence/start.jpg'})
 for(let i=0;i<9;i++){
  const deck=p.locator('.deck')
  assert.equal(+await deck.getAttribute('data-index'),i)
  const first=+await deck.getAttribute('data-angle')
  await p.keyboard.press('ArrowRight');await wait(470)
  assert.equal(+await deck.getAttribute('data-angle'),(first+1)%3)
  await click('生成新视角')
  await p.waitForSelector('.renderHost canvas[data-ready=yes]')
  await wait(500)
  await p.screenshot({path:'evidence/lens'+i+'.jpg'})
  if(i===0){
   await p.waitForSelector('.lensTools a',{timeout:45000})
   const download=p.waitForEvent('download')
   await p.click('.lensTools a');const file=await download
   await file.saveAs('evidence/'+file.suggestedFilename())
   await p.click('.lensTools button:nth-of-type(2)')
   await p.waitForSelector('.renderHost canvas[data-ready=yes]')
  }
  await p.click('.lensTools button:first-of-type')
  await click('进入 3D');await p.waitForSelector('.view3 canvas[data-ready=yes]')
  await click('返回'); await wait(320)
  console.log('world',i,'PASS')
  await p.keyboard.press('ArrowDown');await wait(520)
 }
 await click('搜索攻略');await wait(400);await p.screenshot({path:'evidence/guide.jpg'})
 assert.deepEqual(errors,[])
}finally{await b.close()}
