import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome',timeout:20000,args:['--enable-gpu','--use-angle=metal','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
const p=await b.newPage({isMobile:true,viewport:{width:320,height:640},hasTouch:true})
const errors=[]
p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
const loc=s=>p.locator(s),tap=s=>loc(s).tap(),wait=n=>p.waitForTimeout(n),press=name=>p.getByRole('button',{name,exact:true}).tap()
p.setDefaultTimeout(5000)
try{
 await p.goto('http://127.0.0.1:5292/')
 await tap('[data-card=garden] .cover');await tap('.actions .on')
 await wait(600)
 const eye=()=>loc('.view3 canvas').getAttribute('data-eye')
 const before=await eye()
 await tap('.spot:has-text("水镜庭院")');await press('到这一站');await wait(850)
 const after=await eye()
 assert.notEqual(before,after)
 const shot=()=>loc('.view3 canvas').evaluate(c=>c.toDataURL().slice(500,1500))
 const a=await shot()
 await p.mouse.move(124,355);await p.mouse.down();await p.mouse.move(224,375,{steps:12});await p.mouse.up();await wait(240);assert.notEqual(await shot(),a)
 await press('编辑路线');await p.screenshot({path:'evidence/small-edit.png'})
 await press('保存路线');await wait(200);await press('另存一条');await press('收起路线')
 await press('问问 Buddy');await loc('.buddy-input input').fill('30分钟去喝咖啡');await press('发送');await tap('.proposal .primary')
 assert.equal(await loc('.travel').getAttribute('data-track'),'garden-01/coffee')
 await press('收起路线');await press('拍照建世界');await press('拍照');await press('拍下照片')
 await loc('.projection canvas').waitFor()
 await press('删除照片');await tap('.labhead button:first-child');await tap('.tbar button:first-child')
 await p.reload();await tap('nav button:nth-child(2)');assert.equal(await loc('.tmemory .record').count(),2)
 assert.deepEqual(errors,[])
 fs.writeFileSync('evidence/additional.json',JSON.stringify({before,after,drag:true,buddyText:true,multiple:2,fakeCamera:true,errors},null,2))
}finally{await b.close()}
