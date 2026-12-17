import {chromium} from 'playwright'
import {build} from 'vite'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
const assets=await build({configFile:false,build:{write:false,lib:{entry:'src/space.js',name:'Tour',formats:['iife']}}})
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
const page=await b.newPage({viewport:{width:486,height:864}})
await page.setContent('<style>*{margin:0}div{width:486px;height:864px}</style><div></div>')
await page.addScriptTag({content:assets[0].output[0].code})
const report=[]
try{
for(const [city,world] of JSON.parse((await import('node:fs')).readFileSync('src/routes.json')).entries()){
 await page.evaluate(world=>{
   window.c={order:[],t:0,seconds:6}
   window.stopTour=Tour.courtyard(document.querySelector('div'),world,c,[],()=>{})
 },world)
 for(const [i,track] of world.tracks.entries()){
  const path='public/video/'+world.id+'-'+i+'.mp4'
  const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-','-c:v','libx264','-preset','fast','-crf','22','-pix_fmt','yuv420p','-movflags','+faststart',path],{stdio:['pipe','inherit','inherit']})
  const done=once(ff,'exit')
  await page.evaluate(order=>c.order=order,track.steps.map(s=>s.i))
  const samples=[]
  for(let j=0;j<144;j++){
   const {jpg,eye}=await page.evaluate(async frame=>{
    c.t=frame/24;c.seek=1
    await new Promise(requestAnimationFrame)
    const cv=document.querySelector('canvas')
    return {jpg:cv.toDataURL('image/jpeg',.95).split(',')[1],eye:cv.dataset.eye}
   },j)
   if(j%24===0)samples.push(eye)
   if(!ff.stdin.write(Buffer.from(jpg,'base64')))await once(ff.stdin,'drain')
  }
  ff.stdin.end();if((await done)[0])throw Error('encoder')
  report.push({path,track:track.key,samples})
  console.log(path,samples)
 }
 await page.evaluate(()=>stopTour())
}
writeFileSync('evidence/render.json',JSON.stringify(report,null,2))
}finally{await b.close()}
