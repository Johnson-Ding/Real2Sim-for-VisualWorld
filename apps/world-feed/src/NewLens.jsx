import {useEffect,useRef,useState} from 'react'
import {courtyard} from './openScene'

// New trajectories stay near authored camera paths so the same landmarks remain visible.
export function NewLens({world,angle,close}) {
 const host=useRef(null),[take,again]=useState(1),[state,status]=useState(''),[file,save]=useState(null)
 useEffect(()=>{
  let stop,rec,url,disposed=false,started=false
  const chunks=[],start=world.tracks[(angle+take-1)%3].steps[0].i
  const c={t:0,order:[start],seconds:6,play:false,lens:{side:(Math.random()*.35+.22)*(Math.random()<.5?-1:1),rise:Math.random()*.35,phase:Math.random()*Math.PI*2}}
  save(null);status('正在构建镜头…')
  try {
   stop=courtyard(host.current,world,c,[],(time)=>{
    if(disposed)return
    if(!started){
     started=true
     c.play=true
     const canvas=host.current.querySelector('canvas')
     try{
      const type=['video/mp4','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x))
      if(type&&canvas.captureStream){
       rec=new MediaRecorder(canvas.captureStream(24),{mimeType:type,videoBitsPerSecond:4500000})
       rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
       rec.onstop=()=>{
        rec.stream.getTracks().forEach(t=>t.stop())
        if(disposed||!chunks.length)return
        url=URL.createObjectURL(new Blob(chunks,{type}))
        save({url,ext:type.includes('mp4')?'mp4':'webm'})
       }
       rec.start()
      }
     }catch{rec=null}
     status('三维实时生成中')
    }
    if(time>=6){
     if(rec?.state==='recording')rec.stop()
     status('新视角已生成 · 可拖动环视')
    }
   })
  }catch{status('此设备无法启动 3D，请返回视频流')}
  return ()=>{disposed=true;if(rec?.state==='recording')rec.stop();stop?.();if(url)URL.revokeObjectURL(url)}
 },[take,world,angle])
 return <div className="newLens" onPointerDown={e=>e.stopPropagation()}>
  <div ref={host} className="renderHost"/>
  <div className="lensTools"><p>{world.name}　/　{state}</p>
  <button onClick={close}>返回</button>
  <button onClick={()=>again(n=>n+1)}>再生成一次</button>
  {file&&<a href={file.url} download={world.id+'-'+Date.now()+'.'+file.ext}>保存视频</a>}</div>
 </div>
}
